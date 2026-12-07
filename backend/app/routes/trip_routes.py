from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.ai_service import generate_itinerary_with_ai
from app.auth import get_current_user
from app.database import get_db
from app.models import (
    Expense,
    Trip,
    TripMember,
    User,
)


router = APIRouter(prefix="/api/trips", tags=["Trips & AI Itinerary"])


def _has_trip_access(db: Session, trip: Trip, user: User) -> bool:
    if trip.owner_id == user.id:
        return True
    members = db.query(TripMember).filter(TripMember.trip_id == trip.id).all()
    u_email = (user.email or "").strip().lower()
    u_name = (user.full_name or "").strip().lower()
    for m in members:
        m_email = (m.email or "").strip().lower()
        m_name = (m.name or "").strip().lower()
        if u_email and m_email and u_email == m_email:
            return True
        if u_name and m_name and (u_name == m_name or (u_name == "rohan" and m_name == "you")):
            return True
    return False


def _get_member_role(db: Session, trip_id: int, user_id: int) -> str:
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if trip and trip.owner_id == user_id:
        return "admin"
    return "member"


def _build_trip_response(db: Session, trip: Trip) -> dict:
    total_spent = sum(float(exp.amount or 0) for exp in (trip.expenses or []))
    member_rows: List[dict] = []
    for tm in (trip.members or []):
        member_rows.append(
            dict(
                id=tm.id,
                name=tm.name,
                full_name=tm.name,
                email=tm.email,
            )
        )

    return dict(
        id=trip.id,
        title=trip.title,
        destination=trip.destination,
        start_date=trip.start_date,
        end_date=trip.end_date,
        currency=getattr(trip, "currency", "INR") or "INR",
        budget=trip.budget,
        ai_itinerary=trip.ai_itinerary,
        owner_id=trip.owner_id,
        creator_id=trip.owner_id,
        total_spent=round(total_spent, 2),
        members=member_rows,
        expenses=[
            dict(
                id=e.id,
                title=e.title,
                amount=float(e.amount or 0),
                category=getattr(e, "category", "Other") or "Other",
                paid_by=getattr(e, "paid_by", "") or "",
                split_between=(
                    getattr(e, "split_between", None)
                    if isinstance(getattr(e, "split_between", None), list)
                    else []
                ),
            )
            for e in (trip.expenses or [])
        ],
    )



def _resolve_member_label(trip: Trip, val) -> str:
    if val is None:
        return ""
    s = str(val).strip()
    if not s:
        return ""
    for m in (trip.members or []):
        if str(m.id) == s or (m.name or "").strip().lower() == s.lower():
            return m.name
    return s


def _val(payload, key, default=None):
    if isinstance(payload, dict):
        return payload.get(key, default)
    return getattr(payload, key, default)


@router.get("", response_model=List[dict])
@router.get("/", response_model=List[dict])
@router.get("/get-trips", response_model=List[dict])
def get_trips(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    owned = db.query(Trip).filter(Trip.owner_id == current_user.id).all()
    member_trips = (
        db.query(Trip)
        .join(TripMember, Trip.id == TripMember.trip_id)
        .filter(
            (TripMember.email == current_user.email)
            | (TripMember.name.ilike(current_user.full_name or ""))
        )
        .all()
    )
    by_id = {t.id: t for t in owned}
    for t in member_trips:
        by_id[t.id] = t
    trips = sorted(by_id.values(), key=lambda t: t.id, reverse=True)
    return [_build_trip_response(db, t) for t in trips]


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=dict, status_code=status.HTTP_201_CREATED)
@router.post("/create-trip", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_trip(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    title = (_val(payload, "title") or "").strip()
    destination = (_val(payload, "destination") or "").strip()
    if not title or not destination:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trip title and destination are required",
        )

    raw_budget = _val(payload, "budget", 0)
    try:
        budget_val = float(raw_budget) if raw_budget not in (None, "") else 0.0
    except (ValueError, TypeError):
        budget_val = 0.0

    trip = Trip(
        title=title,
        destination=destination,
        start_date=_val(payload, "start_date"),
        end_date=_val(payload, "end_date"),
        currency=_val(payload, "currency", "INR") or "INR",
        budget=budget_val,
        owner_id=current_user.id,
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)

    raw_members = _val(payload, "members") or _val(payload, "group_members") or []
    if isinstance(raw_members, str):
        member_names = [m.strip() for m in raw_members.split(",") if m.strip()]
    elif isinstance(raw_members, list):
        member_names = [str(m).strip() for m in raw_members if str(m).strip()]
    else:
        member_names = []

    added_names = set()
    for name in member_names:
        clean_name = "Rohan" if name.lower() == "you" else name
        key = clean_name.lower()
        if key not in added_names:
            added_names.add(key)
            db.add(
                TripMember(
                    trip_id=trip.id,
                    name=clean_name,
                    email=current_user.email if key == (current_user.full_name or "").lower() else None,
                )
            )

    if (current_user.full_name or "").strip().lower() not in added_names:
        db.add(
            TripMember(
                trip_id=trip.id,
                name=current_user.full_name or "Rohan",
                email=current_user.email,
            )
        )

    db.commit()
    db.refresh(trip)
    return _build_trip_response(db, trip)


@router.get("/{trip_id}", response_model=dict)
def get_single_trip(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You are not a member of this trip")

    return _build_trip_response(db, trip)


@router.put("/{trip_id}", response_model=dict)
def update_trip(
    trip_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="Only group members can edit trip details")

    if _val(payload, "title") is not None:
        trip.title = str(_val(payload, "title")).strip()
    if _val(payload, "destination") is not None:
        trip.destination = str(_val(payload, "destination")).strip()
    if _val(payload, "start_date") is not None:
        trip.start_date = _val(payload, "start_date")
    if _val(payload, "end_date") is not None:
        trip.end_date = _val(payload, "end_date")
    if _val(payload, "currency") is not None and hasattr(trip, "currency"):
        trip.currency = _val(payload, "currency")
    if _val(payload, "budget") is not None and _val(payload, "budget") != "":
        trip.budget = float(_val(payload, "budget"))

    db.commit()
    db.refresh(trip)
    return _build_trip_response(db, trip)


@router.post("/generate-ai-plan", response_model=List[dict])
def generate_ai_plan(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip_id = _val(payload, "trip_id")
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    dest = _val(payload, "destination") or trip.destination
    days = _val(payload, "days", 3)
    budget = _val(payload, "budget", trip.budget)
    prefs = _val(payload, "preferences", "")

    generated = generate_itinerary_with_ai(
        destination=dest,
        days=days,
        budget=budget,
        preferences=prefs,
    )

    if hasattr(trip, "ai_itinerary"):
        import json
        trip.ai_itinerary = json.dumps(generated)
        db.commit()

    return generated if isinstance(generated, list) else [generated]


@router.get("/{trip_id}/itinerary", response_model=List[dict])
def get_trip_itinerary(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    raw_itin = getattr(trip, "ai_itinerary", None)
    if not raw_itin:
        return []
    try:
        import json
        parsed = json.loads(raw_itin)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


@router.get("/{trip_id}/summary", response_model=dict)
def get_trip_summary(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    expenses = getattr(trip, "expenses", None) or []
    members = getattr(trip, "members", None) or []
    total_expense = round(sum(float(getattr(e, "amount", 0) or 0) for e in expenses), 2)

    member_names = [m.name for m in members if getattr(m, "name", None)]
    if not member_names:
        member_names = [current_user.full_name or "Rohan"]

    paid_map = {name: 0.0 for name in member_names}
    share_map = {name: 0.0 for name in member_names}

    for exp in expenses:
        amt = float(getattr(exp, "amount", 0) or 0)
        raw_payer = (
            getattr(exp, "paid_by_name", None)
            or getattr(exp, "paid_by", None)
            or member_names[0]
        )
        payer = _resolve_member_label(trip, raw_payer) or member_names[0]
        if payer not in paid_map:
            paid_map[payer] = 0.0
            share_map[payer] = 0.0
        paid_map[payer] += amt

        raw_split = getattr(exp, "split_between", None)
        split_list = []
        if isinstance(raw_split, list) and raw_split:
            split_list = [str(x).strip() for x in raw_split if str(x).strip()]
        elif isinstance(raw_split, str) and raw_split.strip():
            split_list = [x.strip() for x in raw_split.split(",") if x.strip()]
        split_list = [_resolve_member_label(trip, x) for x in split_list if _resolve_member_label(trip, x)]
        if not split_list:
            split_list = list(paid_map.keys())

        per_head = amt / len(split_list)
        for person in split_list:
            if person not in share_map:
                share_map[person] = 0.0
                paid_map.setdefault(person, 0.0)
            share_map[person] += per_head

    balances = []
    net_map = {}
    for person in paid_map:
        net = round(paid_map.get(person, 0.0) - share_map.get(person, 0.0), 2)
        net_map[person] = net
        balances.append({
            "member": person,
            "name": person,
            "paid": round(paid_map.get(person, 0.0), 2),
            "share": round(share_map.get(person, 0.0), 2),
            "balance": net,
            "net": net,
        })

    debtors = [[k, -v] for k, v in net_map.items() if v < -0.01]
    creditors = [[k, v] for k, v in net_map.items() if v > 0.01]
    settlements = []
    i = j = 0
    while i < len(debtors) and j < len(creditors):
        d_name, d_amt = debtors[i]
        c_name, c_amt = creditors[j]
        pay = round(min(d_amt, c_amt), 2)
        if pay > 0:
            settlements.append({"from": d_name, "to": c_name, "amount": pay})
        debtors[i][1] = round(d_amt - pay, 2)
        creditors[j][1] = round(c_amt - pay, 2)
        if debtors[i][1] <= 0.01:
            i += 1
        if creditors[j][1] <= 0.01:
            j += 1

    return {
        "total_expense": total_expense,
        "total_spent": total_expense,
        "budget": float(trip.budget or 0),
        "remaining_budget": round(float(trip.budget or 0) - total_expense, 2),
        "balances": balances,
        "settlements": settlements,
    }


@router.post("/{trip_id}/expenses", response_model=dict, status_code=status.HTTP_201_CREATED)
def add_trip_expense(
    trip_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    title = (_val(payload, "title") or _val(payload, "description") or "Expense").strip()
    if not title:
        raise HTTPException(status_code=400, detail="Expense title is required")

    amount_raw = _val(payload, "amount", 0)
    try:
        amount = float(amount_raw)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid expense amount")
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be greater than 0")

    category = (_val(payload, "category") or "Other").strip() or "Other"
    raw_pb = (
        _val(payload, "paid_by")
        or _val(payload, "paid_by_name")
        or current_user.full_name
        or "Rohan"
    )
    paid_by = _resolve_member_label(trip, raw_pb) or (current_user.full_name or "Rohan")

    raw_split = _val(payload, "split_between")
    if isinstance(raw_split, list):
        split_list = [str(x).strip() for x in raw_split if str(x).strip()]
    elif isinstance(raw_split, str) and raw_split.strip():
        try:
            parsed = json.loads(raw_split)
            if isinstance(parsed, list):
                split_list = [str(x).strip() for x in parsed if str(x).strip()]
            else:
                split_list = [x.strip() for x in raw_split.split(",") if x.strip()]
        except Exception:
            split_list = [x.strip() for x in raw_split.split(",") if x.strip()]
    else:
        split_list = []

    split_list = [_resolve_member_label(trip, x) for x in split_list if _resolve_member_label(trip, x)]
    if not split_list:
        split_list = [m.name for m in (trip.members or []) if getattr(m, "name", None)] or [paid_by]

    exp = Expense(
        trip_id=trip.id,
        title=title,
        amount=amount,
        category=category,
        paid_by=paid_by,
        split_between=split_list,
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return {
        "id": exp.id,
        "title": exp.title,
        "amount": float(exp.amount),
        "category": exp.category,
        "paid_by": exp.paid_by,
        "split_between": exp.split_between,
    }

@router.delete("/{trip_id}", response_model=dict)
def delete_trip(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    if trip.owner_id != current_user.id and not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    db.delete(trip)
    db.commit()
    return {"deleted": True, "id": trip_id}

@router.delete("/{trip_id}/expenses/{expense_id}", response_model=dict)
def delete_trip_expense(
    trip_id: int,
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    exp = db.query(Expense).filter(Expense.id == expense_id, Expense.trip_id == trip.id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Expense not found")
    db.delete(exp)
    db.commit()
    return {"deleted": True, "id": expense_id}


@router.post("/{trip_id}/members", response_model=dict, status_code=status.HTTP_201_CREATED)
def add_trip_member(
    trip_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    name = (_val(payload, "name") or _val(payload, "full_name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Member name is required")
    email = (_val(payload, "email") or "").strip() or None

    member = TripMember(trip_id=trip.id, name=name, email=email)
    db.add(member)
    db.commit()
    db.refresh(member)
    return {"id": member.id, "name": member.name, "full_name": member.name, "email": member.email}


@router.post("/{trip_id}/itinerary", response_model=dict)
def save_or_generate_trip_itinerary(
    trip_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    if not _has_trip_access(db, trip, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this trip")

    days = _val(payload, "days", 3)
    prefs = _val(payload, "preferences", "")
    try:
        generated = generate_itinerary_with_ai(
            destination=trip.destination,
            days=days,
            budget=trip.budget,
            preferences=prefs,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gemini AI error: {exc}")
    import json
    text_val = generated if isinstance(generated, str) else json.dumps(generated, indent=2)
    if hasattr(trip, "ai_itinerary"):
        trip.ai_itinerary = text_val
        db.commit()
        db.refresh(trip)
    return {"ai_itinerary": text_val, "itinerary": generated}
