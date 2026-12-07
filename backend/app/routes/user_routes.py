from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import create_access_token, get_current_user, hash_password, verify_password
from app.database import get_db
from app.models import User
from app.schemas import UserLogin, UserRegister

router = APIRouter(prefix="/api/users", tags=["Users & Auth"])

def _user_dict(u: User) -> dict:
    created = getattr(u, "created_at", None)
    return {
        "id": u.id,
        "full_name": getattr(u, "full_name", "Rohan"),
        "email": u.email,
        "created_at": created.isoformat() if hasattr(created, "isoformat") else (str(created) if created else None),
    }

@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
def register_user(payload: UserRegister, db: Session = Depends(get_db)):
    clean_email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered",
        )
    new_user = User(
        full_name=payload.full_name.strip(),
        email=clean_email,
        hashed_password=hash_password(payload.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    token = create_access_token(data={"sub": str(new_user.id)})
    return {"access_token": token, "user": _user_dict(new_user)}

@router.post("/login", response_model=dict)
def login_user(payload: UserLogin, db: Session = Depends(get_db)):
    clean_email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == clean_email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = create_access_token(data={"sub": str(user.id)})
    return {"access_token": token, "user": _user_dict(user)}

@router.post("/demo-login", response_model=dict)
def demo_login(db: Session = Depends(get_db)):
    demo_email = "rohan.demo@roamsplit.ai"
    demo_pw = "DemoAccount@123"
    demo_user = db.query(User).filter(User.email == demo_email).first()
    if not demo_user:
        demo_user = User(
            full_name="Rohan",
            email=demo_email,
            hashed_password=hash_password(demo_pw),
        )
        db.add(demo_user)
        db.commit()
        db.refresh(demo_user)
    elif not verify_password(demo_pw, demo_user.hashed_password):
        demo_user.hashed_password = hash_password(demo_pw)
        db.commit()
        db.refresh(demo_user)
    token = create_access_token(data={"sub": str(demo_user.id)})
    return {"access_token": token, "user": _user_dict(demo_user)}

@router.get("/me", response_model=dict)
def read_current_user(current_user: User = Depends(get_current_user)):
    return _user_dict(current_user)
