
import uuid

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def create_customer():
    email = f"pytest_{uuid.uuid4().hex}@example.com"

    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Pytest Customer",
            "email": email,
            "password": "TestPass@123"
        }
    )

    assert response.status_code == 200

    return email


def login_customer(email):
    return client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "TestPass@123"
        }
    )


def test_customer_registration():
    email = create_customer()

    response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "TestPass@123"
        }
    )

    assert response.status_code == 200
    assert response.json()["user"]["email"] == email
    assert response.json()["user"]["role"] == "customer"


def test_duplicate_email_registration():
    email = create_customer()

    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Duplicate Customer",
            "email": email,
            "password": "TestPass@123"
        }
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"


def test_short_password_registration():
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Short Password",
            "email": f"short_{uuid.uuid4().hex}@example.com",
            "password": "123"
        }
    )

    assert response.status_code == 422


def test_customer_login():
    email = create_customer()

    response = login_customer(email)

    assert response.status_code == 200

    data = response.json()

    assert data["token_type"] == "bearer"
    assert data["access_token"]
    assert data["user"]["role"] == "customer"


def test_login_wrong_password():
    email = create_customer()

    response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Incorrect email or password"
    )


def test_authenticated_user_profile():
    email = create_customer()

    login_response = login_customer(email)

    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    profile_response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert profile_response.status_code == 200
    assert profile_response.json()["email"] == email
    assert profile_response.json()["role"] == "customer"


def test_customer_cannot_create_staff():
    email = create_customer()

    login_response = login_customer(email)

    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    response = client.post(
        "/api/auth/staff",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "full_name": "Unauthorized Staff",
            "email": f"unauthorized_{uuid.uuid4().hex}@example.com",
            "password": "StaffPass@123"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Only admins can perform this action"
    )
