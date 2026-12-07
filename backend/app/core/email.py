
import os
from urllib.parse import urlencode

import resend
from dotenv import load_dotenv

load_dotenv()


def send_password_reset_email(
    recipient_email: str,
    reset_token: str
) -> None:
    resend_api_key = os.getenv("RESEND_API_KEY")
    frontend_url = os.getenv("FRONTEND_URL")

    if not resend_api_key or not frontend_url:
        raise RuntimeError("Email configuration is missing")

    resend.api_key = resend_api_key

    query = urlencode({"token": reset_token})
    reset_link = f"{frontend_url.rstrip('/')}/reset-password?{query}"

    params = {
        "from": "SmartQueue <onboarding@resend.dev>",
        "to": [recipient_email],
        "subject": "SmartQueue - Reset Your Password",
        "text": f"""Hello,

We received a request to reset your SmartQueue password.

Click the link below to create your new password:

{reset_link}

This link expires in 15 minutes.

If you did not request this, you can ignore this email.

SmartQueue Team
"""
    }

    resend.Emails.send(params)
