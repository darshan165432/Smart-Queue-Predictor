
from getpass import getpass

from app.database.connection import SessionLocal, engine
from app.models.user import User
from app.core.security import hash_password

# Safety check: never reset passwords in the test database.
if engine.url.database == "smart_queue_test_db":
    raise RuntimeError("Refusing to modify the test database")

print("Connected database:", engine.url.database)

email = input("Enter your existing admin email: ").strip()

password = getpass("Enter your new admin password: ")
confirm_password = getpass("Confirm your new password: ")

if len(password) < 8:
    raise ValueError("Password must contain at least 8 characters")

if password != confirm_password:
    raise ValueError("Passwords do not match")

db = SessionLocal()

try:
    admin = db.query(User).filter(
        User.email == email,
        User.role == "admin"
    ).first()

    if admin is None:
        raise ValueError("Existing admin account not found")

    admin.hashed_password = hash_password(password)
    db.commit()

    print("Admin password reset successfully!")
    print("Existing admin account preserved.")

except Exception:
    db.rollback()
    raise

finally:
    db.close()
