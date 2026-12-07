
import os
import json
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

from dotenv import load_dotenv

load_dotenv()


def send_password_reset_email(
    recipient_email: str,
    reset_token: str
) -> None:

    brevo_api_key = os.getenv("BREVO_API_KEY")
    frontend_url = os.getenv("FRONTEND_URL")

    if not brevo_api_key or not frontend_url:
        raise RuntimeError("Email configuration is missing")

    query = urlencode({"token": reset_token})

    reset_link = (
        f"{frontend_url.rstrip('/')}/reset-password?{query}"
    )

    payload = {
        "sender": {
            "name": "SmartQueue",
            "email": "darshan165432@gmail.com"
        },
        "to": [
            {
                "email": recipient_email
            }
        ],
        "subject": "SmartQueue - Reset Your Password",
        "textContent": f"""Hello,

We received a request to reset your SmartQueue password.

Click the link below to create your new password:

{reset_link}

This link expires in 15 minutes.

If you did not request this, you can ignore this email.

SmartQueue Team
"""
    }

    request = Request(
        "https://api.brevo.com/v3/smtp/email",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "accept": "application/json",
            "api-key": brevo_api_key,
            "content-type": "application/json"
        },
        method="POST"
    )

    try:
        with urlopen(request, timeout=30) as response:
            if response.status not in (200, 201, 202):
                raise RuntimeError(
                    f"Brevo email failed: HTTP {response.status}"
                )

    except HTTPError as error:
        error_details = error.read().decode(
            "utf-8", errors="replace"
        )
        raise RuntimeError(
            f"Brevo email failed: HTTP {error.code}: "
            f"{error_details}"
        ) from error

    except URLError as error:
        raise RuntimeError(
            f"Could not connect to Brevo: {error.reason}"
        ) from error
