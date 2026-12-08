from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app import models
from app.database import Base, engine
from app.routes import expense_routes, trip_routes, user_routes

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="RoamSplit AI API",
    description="AI-Powered Travel & Expense Split Planner Backend",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://travel-split-ai.vercel.app","http://localhost:5174", "http://127.0.0.1:5174", 
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(user_routes.router)
app.include_router(trip_routes.router)
app.include_router(expense_routes.router)


@app.get("/")
def health_check():
    return {"status": "ok", "service": "RoamSplit AI Backend"}