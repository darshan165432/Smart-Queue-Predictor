
import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

# Read database configuration
DEVELOPMENT_DATABASE_URL = os.getenv("DATABASE_URL")

if not DEVELOPMENT_DATABASE_URL:
    raise ValueError("DATABASE_URL is missing from .env file")

TESTING = os.getenv("TESTING", "false").lower() == "true"

# Select the correct database
if TESTING:
    DATABASE_URL = os.getenv("TEST_DATABASE_URL")

    if not DATABASE_URL:
        raise ValueError("TEST_DATABASE_URL is missing from .env file")

    if DATABASE_URL == DEVELOPMENT_DATABASE_URL:
        raise RuntimeError(
            "Test database must be different from development database"
        )

    test_database_name = make_url(DATABASE_URL).database

    if test_database_name != "smart_queue_test_db":
        raise RuntimeError(
            "Tests must use smart_queue_test_db"
        )

else:
    DATABASE_URL = DEVELOPMENT_DATABASE_URL

# Create database engine
engine = create_engine(
    DATABASE_URL,
    echo=not TESTING,
    pool_pre_ping=True
)

# Create database sessions
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


# Database dependency for FastAPI
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
