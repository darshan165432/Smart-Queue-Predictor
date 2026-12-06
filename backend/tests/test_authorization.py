
import uuid

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def create_customer_token():
    email = f"authorization_{uuid.uuid4().hex}@example.com"

    register_response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Authorization Customer",
            "email": email,
            "password": "TestPass@123"
        }
    )

    assert register_response.status_code == 200

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "TestPass@123"
        }
    )

    assert login_response.status_code == 200

    return login_response.json()["access_token"]


def test_customer_cannot_create_department():
    token = create_customer_token()

    response = client.post(
        "/api/departments/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": f"Unauthorized Department {uuid.uuid4().hex[:8]}",
            "description": "Test department"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Only admins can perform this action"


def test_customer_cannot_create_counter():
    token = create_customer_token()

    response = client.post(
        "/api/counters/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": "Unauthorized Counter",
            "counter_number": 99,
            "department_id": 1
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Only admins can perform this action"

def create_admin_token():
    email = f"test_admin_{uuid.uuid4().hex}@example.com"

    register_response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Admin",
            "email": email,
            "password": "AdminPass@123"
        }
    )

    assert register_response.status_code == 200

    # Promote this temporary test account to admin.
    from app.database.connection import SessionLocal
    from app.models import User

    db = SessionLocal()

    try:
        user = db.query(User).filter(User.email == email).first()
        user.role = "admin"
        db.commit()
    finally:
        db.close()

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "AdminPass@123"
        }
    )

    assert login_response.status_code == 200

    return login_response.json()["access_token"]


def create_staff_token():
    admin_token = create_admin_token()

    email = f"test_staff_{uuid.uuid4().hex}@example.com"

    response = client.post(
        "/api/auth/staff",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={
            "full_name": "Test Staff",
            "email": email,
            "password": "StaffPass@123"
        }
    )

    assert response.status_code == 200

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "StaffPass@123"
        }
    )

    assert login_response.status_code == 200

    return login_response.json()["access_token"]


def test_staff_cannot_create_department():
    token = create_staff_token()

    response = client.post(
        "/api/departments/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": f"Staff Unauthorized {uuid.uuid4().hex[:8]}",
            "description": "Staff permission test"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Only admins can perform this action"


def test_staff_cannot_create_counter():
    token = create_staff_token()

    response = client.post(
        "/api/counters/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": "Staff Unauthorized Counter",
            "counter_number": 98,
            "department_id": 1
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Only admins can perform this action"
