
from getpass import getpass

from app.database.connection import SessionLocal
from app.models import User
from app.core.security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        print("\n=== SmartQueue Admin Creation ===")

        full_name = input("Enter admin full name: ").strip()
        email = input("Enter admin email: ").strip().lower()
        password = getpass("Enter admin password: ")
        confirm_password = getpass("Confirm admin password: ")

        if not full_name or not email:
            print("Name and email are required.")
            return

        if len(password) < 8:
            print("Password must contain at least 8 characters.")
            return

        if password != confirm_password:
            print("Passwords do not match.")
            return

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("This email is already registered.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(password),
            role="admin",
            is_active=True
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nAdmin account created successfully!")
        print("Admin ID:", admin.id)
        print("Admin Name:", admin.full_name)
        print("Admin Email:", admin.email)
        print("Role:", admin.role)

    except Exception:
        db.rollback()
        print("Admin creation failed. Check the backend configuration.")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()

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
