from datetime import datetime
from typing import Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import Expense, ExpenseSplit, Trip, TripMember, User
from app.schemas import (
    ExpenseCreate,
    ExpenseResponse,
    ExpenseUpdate,
    SettleRequest,
    SimplifiedDebtItem,
)
from app.split_logic import simplify_debts

router = APIRouter(prefix="/api/expenses", tags=["Expenses & Balances"])


def _verify_membership(db: Session, trip_id: int, user_id: int) -> str:
    member = (
        db.query(TripMember)
        .filter(TripMember.trip_id == trip_id, TripMember.user_id == user_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=403, detail="You are not a member of this trip")
    return member.role


def _to_expense_response(exp: Expense) -> ExpenseResponse:
    payer_name = exp.paid_by_user.full_name if exp.paid_by_user else f"User #{exp.paid_by_id}"
    return ExpenseResponse(
        id=exp.id,
        trip_id=exp.trip_id,
        paid_by_id=exp.paid_by_id,
        paid_by_name=payer_name,
        description=exp.description,
        category=exp.category,
        amount=round(float(exp.amount), 2),
        expense_date=exp.expense_date,
        is_settled=exp.is_settled,
    )


@router.post("/add-expense", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
def add_expense(
    payload: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == payload.trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    _verify_membership(db, trip.id, current_user.id)

    payer_id = payload.paid_by_id or current_user.id
    _verify_membership(db, trip.id, payer_id)

    # Determine users sharing this expense
    trip_member_ids = [
        m.user_id for m in db.query(TripMember).filter(TripMember.trip_id == trip.id).all()
    ]
    if payload.split_with_user_ids and len(payload.split_with_user_ids) > 0:
        participant_ids = [uid for uid in payload.split_with_user_ids if uid in trip_member_ids]
    else:
        participant_ids = trip_member_ids

    if not participant_ids:
        raise HTTPException(status_code=400, detail="No valid participants found for split")

    expense = Expense(
        trip_id=trip.id,
        paid_by_id=payer_id,
        description=payload.description.strip(),
        category=payload.category.strip() or "General",
        amount=round(float(payload.amount), 2),
        expense_date=payload.expense_date,
        is_settled=False,
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    share_each = round(float(payload.amount) / len(participant_ids), 2)
    for uid in participant_ids:
        db.add(
            ExpenseSplit(
                expense_id=expense.id,
                user_id=uid,
                share_amount=share_each,
                is_settled=False,
            )
        )

    db.commit()
    db.refresh(expense)
    return _to_expense_response(expense)


@router.get("/trip/{trip_id}", response_model=List[ExpenseResponse])
def list_trip_expenses(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    _verify_membership(db, trip.id, current_user.id)

    expenses = (
        db.query(Expense)
        .filter(Expense.trip_id == trip.id)
        .order_by(Expense.id.desc())
        .all()
    )
    return [_to_expense_response(e) for e in expenses]


@router.put("/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: int,
    payload: ExpenseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")

    role = _verify_membership(db, expense.trip_id, current_user.id)
    if role != "admin" and expense.paid_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only admin or payer can edit this expense")

    if payload.description is not None:
        expense.description = payload.description.strip()
    if payload.category is not None:
        expense.category = payload.category.strip()
    if payload.expense_date is not None:
        expense.expense_date = payload.expense_date

    if payload.amount is not None and float(payload.amount) != float(expense.amount):
        new_amt = round(float(payload.amount), 2)
        expense.amount = new_amt
        splits = db.query(ExpenseSplit).filter(ExpenseSplit.expense_id == expense.id).all()
        if splits:
            share_each = round(new_amt / len(splits), 2)
            for s in splits:
                s.share_amount = share_each

    db.commit()
    db.refresh(expense)
    return _to_expense_response(expense)


@router.delete("/{expense_id}")
def delete_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")

    role = _verify_membership(db, expense.trip_id, current_user.id)
    if role != "admin" and expense.paid_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only admin or payer can delete this expense")

    db.delete(expense)
    db.commit()
    return {"message": "Expense deleted"}


@router.get("/get-balances/{trip_id}", response_model=List[SimplifiedDebtItem])
def get_balances(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    _verify_membership(db, trip.id, current_user.id)

    members = db.query(TripMember).filter(TripMember.trip_id == trip.id).all()
    net_balances: Dict[int, float] = {m.user_id: 0.0 for m in members}
    user_lookup: Dict[int, dict] = {}

    for m in members:
        u = m.user or db.query(User).filter(User.id == m.user_id).first()
        if u:
            user_lookup[u.id] = {
                "full_name": u.full_name,
                "avatar_url": u.avatar_url,
            }

    expenses = db.query(Expense).filter(Expense.trip_id == trip.id, Expense.is_settled == False).all()
    for exp in expenses:
        amt = float(exp.amount)
        net_balances[exp.paid_by_id] = net_balances.get(exp.paid_by_id, 0.0) + amt

        splits = (
            db.query(ExpenseSplit)
            .filter(ExpenseSplit.expense_id == exp.id, ExpenseSplit.is_settled == False)
            .all()
        )
        for sp in splits:
            net_balances[sp.user_id] = net_balances.get(sp.user_id, 0.0) - float(sp.share_amount)

    simplified = simplify_debts(net_balances=net_balances, user_lookup=user_lookup)
    return [SimplifiedDebtItem(**item) for item in simplified]


@router.post("/settle/{trip_id}")
def settle_debt(
    trip_id: int,
    payload: SettleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    _verify_membership(db, trip.id, current_user.id)

    # Record settlement transfer as a settling expense entry
    settlement_exp = Expense(
        trip_id=trip.id,
        paid_by_id=payload.from_user_id,
        description=f"Settlement payment (#{payload.from_user_id} -> #{payload.to_user_id})",
        category="Settlement",
        amount=round(float(payload.amount), 2),
        expense_date=datetime.utcnow().strftime("%b %d"),
        is_settled=False,
    )
    db.add(settlement_exp)
    db.commit()
    db.refresh(settlement_exp)

    db.add(
        ExpenseSplit(
            expense_id=settlement_exp.id,
            user_id=payload.to_user_id,
            share_amount=round(float(payload.amount), 2),
            is_settled=False,
        )
    )
    db.commit()

    return {"message": "Settlement recorded", "amount": round(float(payload.amount), 2)}