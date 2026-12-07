from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Auth & User Schemas ---
class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=4, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Trip Member Schemas ---
class MemberCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: Optional[str] = None


class MemberResponse(BaseModel):
    id: int
    trip_id: int
    name: str
    email: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Expense Schemas ---
class ExpenseCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=180)
    amount: float = Field(..., gt=0)
    category: str = Field(default="Other", max_length=80)
    paid_by: str = Field(..., min_length=1, max_length=120)
    split_between: list[Any] = Field(default_factory=list)


class ExpenseResponse(BaseModel):
    id: int
    trip_id: int
    title: str
    amount: float
    category: str
    paid_by: str
    split_between: list[Any]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Trip Schemas ---
class TripCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    destination: str = Field(..., min_length=1, max_length=160)
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    currency: str = Field(default="INR", max_length=10)
    budget: Optional[float] = Field(default=None, ge=0)
    members: list[str] = Field(default_factory=list)


class TripResponse(BaseModel):
    id: int
    title: str
    destination: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    currency: str
    budget: Optional[float] = None
    ai_itinerary: Optional[str] = None
    owner_id: int
    created_at: datetime
    members: list[MemberResponse] = Field(default_factory=list)
    expenses: list[ExpenseResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


# --- Settlement & AI Schemas ---
class SettlementItem(BaseModel):
    from_name: str
    to_name: str
    amount: float


class BalanceItem(BaseModel):
    name: str
    net_balance: float


class TripSummaryResponse(BaseModel):
    total_expense: float
    balances: list[BalanceItem]
    settlements: list[SettlementItem]


class ItineraryRequest(BaseModel):
    days: int = Field(default=3, ge=1, le=30)
    preferences: Optional[str] = None


class ItineraryResponse(BaseModel):
    itinerary: str