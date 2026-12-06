
import os
import smtplib
from email.message import EmailMessage
from urllib.parse import urlencode
from dotenv import load_dotenv

load_dotenv()


def send_password_reset_email(
    recipient_email: str,
    reset_token: str
) -> None:
    smtp_email = os.getenv("SMTP_EMAIL")
    smtp_password = os.getenv("SMTP_APP_PASSWORD")
    frontend_url = os.getenv("FRONTEND_URL")

    if not smtp_email or not smtp_password or not frontend_url:
        raise RuntimeError("Email configuration is missing")

    query = urlencode({"token": reset_token})
    reset_link = f"{frontend_url.rstrip('/')}/reset-password?{query}"

    message = EmailMessage()
    message["Subject"] = "SmartQueue - Reset Your Password"
    message["From"] = smtp_email
    message["To"] = recipient_email

    message.set_content(
        f"""Hello,

We received a request to reset your SmartQueue password.

Click the link below to create a new password:

{reset_link}

This link expires in 15 minutes.

If you did not request this, you can ignore this email.

SmartQueue Team
"""
    )

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(smtp_email, smtp_password.replace(" ", ""))
        server.send_message(message)
