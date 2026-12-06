
import pytest

from sqlalchemy import text

from app.database.connection import Base, engine, SessionLocal
from app.models import User, Department, Counter, Token, QueueEvent


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():

    if engine.url.database != "smart_queue_test_db":
        raise RuntimeError(
            "Tests must run only on smart_queue_test_db"
        )

    # Create all database tables
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        # Create a test department if it doesn't exist
        department = db.query(Department).filter(
            Department.id == 1
        ).first()

        if not department:
            department = Department(
                name="General Medicine",
                description="Test department"
            )
            db.add(department)
            db.commit()
            db.refresh(department)

        # Create a test counter if it doesn't exist
        counter = db.query(Counter).filter(
            Counter.id == 1
        ).first()

        if not counter:
            counter = Counter(
                name="Test Counter",
                counter_number=1,
                department_id=department.id
            )
            db.add(counter)
            db.commit()

    finally:
        db.close()


@pytest.fixture(autouse=True)
def clean_test_data(setup_test_database):

    def cleanup():
        with engine.begin() as connection:
            connection.execute(
                text(
                    "TRUNCATE TABLE queue_events, tokens, users "
                    "RESTART IDENTITY CASCADE"
                )
            )

    # Clean before each test
    cleanup()

    yield

    # Clean after each test
    cleanup()
