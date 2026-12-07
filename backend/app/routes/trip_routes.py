from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.ai_service import generate_itinerary_with_ai
from app.auth import get_current_user
from app.database import get_db
from app.models import Expense, ItineraryItem, Trip, TripMember, User
from app.schemas import (
    AIPlanRequest,
    ItineraryItemResponse,
    TripCreate,
    TripMemberResponse,
    TripResponse,
    TripUpdate,
)

router = APIRouter(prefix="/api/trips", tags=["Trips & AI Itinerary"])


def _get_member_role(db: Session, trip_id: int, user_id: int) -> str | None:
    membership = (
        db.query(TripMember)
        .filter(TripMember.trip_id == trip_id, TripMember.user_id == user_id)
        .first()
    )
    return membership.role if membership else None


def _build_trip_response(db: Session, trip: Trip) -> TripResponse:
    total_spent = sum(float(exp.amount) for exp in trip.expenses)
    member_rows: List[TripMemberResponse] = []

    for tm in trip.members:
        u = tm.user or db.query(User).filter(User.id == tm.user_id).first()
        if u:
            member_rows.append(
                TripMemberResponse(
                    id=tm.id,
                    user_id=u.id,
                    full_name=u.full_name,
                    email=u.email,
                    avatar_url=u.avatar_url,
                    role=tm.role,
                )
            )

    return TripResponse(
        id=trip.id,
        title=trip.title,
        destination=trip.destination,
        start_date=trip.start_date,
        end_date=trip.end_date,
        budget=trip.budget,
        cover_image=trip.cover_image,
        creator_id=trip.creator_id,
        total_spent=round(total_spent, 2),
        members=member_rows,
    )


@router.post("/create-trip", response_model=TripResponse, status_code=status.HTTP_201_CREATED)
def create_trip(
    payload: TripCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    default_cover = (
        payload.cover_image
        or "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80"
    )

    trip = Trip(
        title=payload.title.strip(),
        destination=payload.destination.strip(),
        start_date=payload.start_date,
        end_date=payload.end_date,
        budget=payload.budget,
        cover_image=default_cover,
        creator_id=current_user.id,
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)

    # Creator is always group admin
    creator_membership = TripMember(
        trip_id=trip.id,
        user_id=current_user.id,
        role="admin",
    )
    db.add(creator_membership)

    added_ids = {current_user.id}
    for uid in payload.member_ids:
        if uid not in added_ids:
            target_user = db.query(User).filter(User.id == uid).first()
            if target_user:
                db.add(TripMember(trip_id=trip.id, user_id=uid, role="member"))
                added_ids.add(uid)

    db.commit()
    db.refresh(trip)
    return _build_trip_response(db, trip)


@router.get("/get-trips", response_model=List[TripResponse])
def get_trips(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trips = (
        db.query(Trip)
        .join(TripMember, Trip.id == TripMember.trip_id)
        .filter(TripMember.user_id == current_user.id)
        .order_by(Trip.created_at.desc())
        .all()
    )
    return [_build_trip_response(db, t) for t in trips]


@router.get("/{trip_id}", response_model=TripResponse)
def get_single_trip(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    role = _get_member_role(db, trip.id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this trip")

    return _build_trip_response(db, trip)


@router.put("/{trip_id}", response_model=TripResponse)
def update_trip(
    trip_id: int,
    payload: TripUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    role = _get_member_role(db, trip.id, current_user.id)
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only group admins can edit trip details")

    if payload.title is not None:
        trip.title = payload.title.strip()
    if payload.destination is not None:
        trip.destination = payload.destination.strip()
    if payload.start_date is not None:
        trip.start_date = payload.start_date
    if payload.end_date is not None:
        trip.end_date = payload.end_date
    if payload.budget is not None:
        trip.budget = payload.budget
    if payload.cover_image is not None:
        trip.cover_image = payload.cover_image

    db.commit()
    db.refresh(trip)
    return _build_trip_response(db, trip)


@router.post("/generate-ai-plan", response_model=List[ItineraryItemResponse])
def generate_ai_plan(
    payload: AIPlanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == payload.trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    role = _get_member_role(db, trip.id, current_user.id)
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only group admins can generate/update AI itinerary")

    generated = generate_itinerary_with_ai(
        destination=payload.destination,
        days=payload.days,
        budget=payload.budget,
        preferences=payload.preferences,
    )

    # Replace old itinerary items for this trip
    db.query(ItineraryItem).filter(ItineraryItem.trip_id == trip.id).delete()

    saved_items: List[ItineraryItem] = []
    for item in generated:
        row = ItineraryItem(
            trip_id=trip.id,
            day_number=item["day_number"],
            title=item["title"],
            description=item["description"],
            estimated_cost=item["estimated_cost"],
            category=item["category"],
        )
        db.add(row)
        saved_items.append(row)

    db.commit()
    for r in saved_items:
        db.refresh(r)

    return [ItineraryItemResponse.model_validate(r) for r in saved_items]


@router.get("/{trip_id}/itinerary", response_model=List[ItineraryItemResponse])
def get_trip_itinerary(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    role = _get_member_role(db, trip.id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this trip")

    items = (
        db.query(ItineraryItem)
        .filter(ItineraryItem.trip_id == trip.id)
        .order_by(ItineraryItem.day_number.asc(), ItineraryItem.id.asc())
        .all()
    )
    return [ItineraryItemResponse.model_validate(i) for i in items]