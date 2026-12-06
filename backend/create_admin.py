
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
