
import hashlib
import hmac
import os
import secrets

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, Field


OTP_MINUTES = 10
MAX_ATTEMPTS = 5
MAX_CODES_PER_HOUR = 5


class ForgotRequest(BaseModel):
    email: EmailStr


class ResetRequest(BaseModel):
    email: EmailStr
    otp: str = Field(pattern=r"^\d{6}$")
    new_password: str = Field(min_length=12, max_length=128)


def hash_otp(otp):
    return hashlib.sha256(otp.encode()).hexdigest()


def send_otp(email, otp):

    sender = os.getenv("SMTP_EMAIL", "").strip()
    password = os.getenv("SMTP_PASSWORD", "").strip()

    # Local testing: OTP terminal मध्ये दाखवा
    if not sender or not password:
        print(
            f"[DEV OTP] Email: {email} | OTP: {otp}",
            flush=True
        )
        return

    import smtplib
    from email.message import EmailMessage

    message = EmailMessage()
    message["Subject"] = "SmartResearch AI - Password Reset"
    message["From"] = sender
    message["To"] = email

    message.set_content(
        f"""
Hello,

Your SmartResearch AI password reset OTP is: {otp}

This OTP is valid for {OTP_MINUTES} minutes.

If you did not request this, ignore this email.
"""
    )

    try:
        with smtplib.SMTP(
            "smtp.gmail.com", 587, timeout=30
        ) as server:

            server.ehlo()
            server.starttls()
            server.ehlo()

            server.login(sender, password)
            server.send_message(message)

        print("OTP email sent successfully.", flush=True)

    except Exception as error:
        print(
            f"OTP email failed: {type(error).__name__}",
            flush=True
        )


def create_password_reset_router(users_collection, password_hash):

    router = APIRouter()

    # STEP 1: SEND OTP
    @router.post("/api/forgot-password")
    def forgot_password(data: ForgotRequest):

        email = str(data.email).lower().strip()

        user = users_collection.find_one(
            {"email": email}
        )

        if user:

            now = datetime.now(timezone.utc)

            old = user.get("reset") or {}
            start = old.get("window_start")

            if not start or now - start > timedelta(hours=1):
                start = now
                count = 0
            else:
                count = old.get("count", 0)

            if count >= MAX_CODES_PER_HOUR:
                raise HTTPException(
                    status_code=429,
                    detail="OTP limit reached. Try again after one hour."
                )

            otp = f"{secrets.randbelow(1000000):06d}"

            # Save hashed OTP in MongoDB
            users_collection.update_one(
                {"_id": user["_id"]},
                {
                    "$set": {
                        "reset": {
                            "otp": hash_otp(otp),
                            "expires": now + timedelta(
                                minutes=OTP_MINUTES
                            ),
                            "attempts": 0,
                            "window_start": start,
                            "count": count + 1
                        }
                    }
                }
            )

            # Send OTP or print in local terminal
            send_otp(email, otp)

        return {
            "message": "If this email is registered, an OTP has been sent."
        }

    # STEP 2: VERIFY OTP AND RESET PASSWORD
    @router.post("/api/reset-password")
    def reset_password(data: ResetRequest):

        email = str(data.email).lower().strip()

        now = datetime.now(timezone.utc)

        # Find user with valid OTP
        user = users_collection.find_one_and_update(
            {
                "email": email,
                "reset.expires": {"$gt": now},
                "reset.attempts": {"$lt": MAX_ATTEMPTS}
            },
            {
                "$inc": {
                    "reset.attempts": 1
                }
            }
        )

        if not user:
            raise HTTPException(
                status_code=400,
                detail="Invalid or expired OTP"
            )

        stored_otp = user.get("reset", {}).get("otp", "")
        entered_otp = hash_otp(data.otp)

        if not hmac.compare_digest(
            stored_otp,
            entered_otp
        ):
            raise HTTPException(
                status_code=400,
                detail="Invalid or expired OTP"
            )

        # Update password and remove reset data
        users_collection.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "password": password_hash.hash(
                        data.new_password
                    )
                },
                "$unset": {
                    "reset": ""
                }
            }
        )

        return {
            "message": "Password updated successfully"
        }

    return router
