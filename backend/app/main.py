
from fastapi import FastAPI
from sqlalchemy import text

from app.database.connection import engine, Base
from app.models import User, Department, Counter, Token

from app.api.routes.department import router as department_router
from app.api.routes.counter import router as counter_router
from app.api.routes.token import router as token_router
from app.api.routes.queue import router as queue_router
from app.api.routes.websocket import router as websocket_router
from app.api.routes.auth import router as auth_router

from fastapi.middleware.cors import CORSMiddleware

# Create registered database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Smart Queue Predictor",
    description="Intelligent Queue Management System",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "https://smart-queue-predictor-frontend.onrender.com",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(department_router)
app.include_router(counter_router)
app.include_router(token_router)
app.include_router(queue_router)
app.include_router(websocket_router)
app.include_router(auth_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to Smart Queue Predictor!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Smart Queue Predictor"
    }


@app.get("/db-check")
def database_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "PostgreSQL connected successfully!"
        }

    except Exception:
        return {
            "status": "error",
            "message": "Database connection failed"
        }
