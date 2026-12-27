import os
import re
from datetime import datetime, timedelta, timezone

import jwt
from bson import ObjectId
from bson.errors import InvalidId
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError
from pwdlib import PasswordHash
from dotenv import load_dotenv

from fastapi import (
    FastAPI,
    HTTPException,
    Depends,
    BackgroundTasks,
    Query
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from pydantic import BaseModel, EmailStr, Field

from followup_api import router as followup_router
from password_reset import create_password_reset_router


# ---------------- ENVIRONMENT ----------------

load_dotenv()

MONGO_URI = (
    os.getenv("MONGO_URI")
    or os.getenv("MONGODB_URI")
    or "mongodb://localhost:27017/"
)

JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGORITHM = "HS256"
TOKEN_EXPIRE_HOURS = 24

DB_NAME = os.getenv("MONGODB_DB_NAME", "SmartResearchAI")


# ---------------- DATABASE ----------------

client = MongoClient(
    MONGO_URI,
    serverSelectionTimeoutMS=5000,
    # वेळ timezone सह मिळते, त्यामुळे UI वर 5:30 तासांचा फरक पडत नाही
    tz_aware=True
)

db = client[DB_NAME]

users_collection = db["users"]
researches_collection = db["researches"]

users_collection.create_index("email", unique=True)

researches_collection.create_index(
    [("user_id", 1), ("created_at", -1)]
)

# Server बंद / reload झाल्यामुळे अर्धवट राहिलेले research "failed" करा
researches_collection.update_many(
    {"status": {"$in": ["queued", "running"]}},
    {
        "$set": {
            "status": "failed",
            "stage": "Failed",
            "message": "Server restarted. Please run the research again."
        }
    }
)


# ---------------- SECURITY ----------------

password_hash = PasswordHash.recommended()
security = HTTPBearer(auto_error=False)


def create_access_token(user_id):

    if not JWT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="JWT_SECRET is missing in .env"
        )

    payload = {
        "sub": str(user_id),
        "exp": datetime.now(timezone.utc)
        + timedelta(hours=TOKEN_EXPIRE_HOURS)
    }

    return jwt.encode(
        payload,
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    if not JWT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="JWT_SECRET is missing"
        )

    try:

        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = payload.get("sub")

        if not user_id or not ObjectId.is_valid(user_id):
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token"
            )

        user = users_collection.find_one(
            {"_id": ObjectId(user_id)}
        )

        if not user:
            raise HTTPException(
                status_code=401,
                detail="User not found"
            )

        return user

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail="Token expired. Please login again."
        )

    except jwt.PyJWTError:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )


# ---------------- FASTAPI ----------------

app = FastAPI(
    title="SmartResearch AI API",
    description="AI Powered Research Automation System",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Follow-up API फक्त login केलेल्या user साठी
app.include_router(
    followup_router,
    dependencies=[Depends(get_current_user)]
)


# Forgot / reset password (login न करता वापरायची API)
app.include_router(
    create_password_reset_router(users_collection, password_hash)
)


# ---------------- MODELS ----------------

class UserRegister(BaseModel):

    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):

    email: EmailStr
    password: str


class ProfileUpdate(BaseModel):

    name: str = Field(min_length=1, max_length=100)


class ResearchRequest(BaseModel):

    topic: str = Field(default="", max_length=500)
    title: str = Field(default="", max_length=500)
    settings: dict = Field(default_factory=dict)


class ResearchRename(BaseModel):

    title: str = Field(min_length=1, max_length=200)


class FavouriteUpdate(BaseModel):

    favourite: bool


# ---------------- HELPERS ----------------

def get_research_object_id(research_id):

    try:
        return ObjectId(research_id)

    except (InvalidId, TypeError):
        raise HTTPException(
            status_code=400,
            detail="Invalid research ID"
        )


def get_user_research(research_id, user_id):

    object_id = get_research_object_id(research_id)

    research = researches_collection.find_one({
        "_id": object_id,
        "user_id": str(user_id)
    })

    if not research:
        raise HTTPException(
            status_code=404,
            detail="Research not found"
        )

    return research


def serialize_history(item):

    return {
        "id": str(item["_id"]),
        "title": item.get("title", ""),
        "topic": item.get("topic", ""),
        "status": item.get("status", "queued"),
        "progress": item.get("progress", 0),
        "stage": item.get("stage", ""),
        "message": item.get("message", ""),
        "createdAt": item["created_at"].isoformat(),
        "favourite": item.get("favourite", False)
    }


# ---------------- BASIC ROUTES ----------------

@app.get("/")
def home():

    return {
        "status": "success",
        "message": "SmartResearch AI Backend is running"
    }


@app.get("/health")
def health():

    try:

        client.admin.command("ping")

        return {
            "status": "success",
            "message": "Backend and MongoDB connected!",
            "database": DB_NAME
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="MongoDB connection failed"
        )


# ---------------- REGISTER ----------------

@app.post("/api/register")
def register(user: UserRegister):

    name = user.name.strip()
    email = str(user.email).lower().strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Name is required"
        )

    new_user = {
        "name": name,
        "email": email,
        "password": password_hash.hash(user.password),
        "created_at": datetime.now(timezone.utc)
    }

    try:

        result = users_collection.insert_one(new_user)

    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="Email already registered. Please login."
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not register user"
        )

    return {
        "status": "success",
        "message": "Registration successful",
        "user": {
            "id": str(result.inserted_id),
            "name": name,
            "email": email
        }
    }


# ---------------- LOGIN ----------------

@app.post("/api/login")
def login(user: UserLogin):

    email = str(user.email).lower().strip()

    existing_user = users_collection.find_one({
        "email": email
    })

    if not existing_user:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    try:

        valid_password = password_hash.verify(
            user.password,
            existing_user["password"]
        )

    except Exception:
        valid_password = False

    if not valid_password:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(existing_user["_id"])

    return {
        "status": "success",
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(existing_user["_id"]),
            "name": existing_user["name"],
            "email": existing_user["email"]
        }
    }


# ---------------- CURRENT USER ----------------

@app.get("/api/me")
def get_me(current_user=Depends(get_current_user)):

    return {
        "status": "success",
        "user": {
            "id": str(current_user["_id"]),
            "name": current_user["name"],
            "email": current_user["email"]
        }
    }


# ---------------- UPDATE PROFILE ----------------

@app.put("/api/profile")
def update_profile(
    request: ProfileUpdate,
    current_user=Depends(get_current_user)
):

    name = request.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Name is required"
        )

    users_collection.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"name": name}}
    )

    return {
        "status": "success",
        "message": "Profile updated successfully",
        "user": {
            "id": str(current_user["_id"]),
            "name": name,
            "email": current_user["email"]
        }
    }


# ---------------- LOGOUT ----------------

@app.post("/api/logout")
def logout(current_user=Depends(get_current_user)):

    return {
        "status": "success",
        "message": "Logout successful. Clear the token on frontend."
    }


# ---------------- BACKGROUND RESEARCH ----------------

def run_research_background(research_id, user_id, topic, settings=None):

    research_object_id = ObjectId(research_id)

    def update_progress(percent, stage, message):

        researches_collection.update_one(
            {
                "_id": research_object_id,
                "user_id": str(user_id)
            },
            {
                "$set": {
                    "progress": percent,
                    "stage": stage,
                    "message": message,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )

    try:

        researches_collection.update_one(
            {"_id": research_object_id},
            {
                "$set": {
                    "status": "running",
                    "stage": "Starting",
                    "message": "Research started"
                }
            }
        )

        from research_service import run_research

        report = run_research(
            topic,
            progress_callback=update_progress,
            settings=settings
        )

        if not isinstance(report, dict):
            raise ValueError("Research service returned invalid report")

        researches_collection.update_one(
            {
                "_id": research_object_id,
                "user_id": str(user_id)
            },
            {
                "$set": {
                    "status": "completed",
                    "progress": 100,
                    "stage": "Completed",
                    "message": "Research completed successfully",
                    "report": report,
                    "error": None,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )

    except Exception as e:

        print("Research Error:", str(e))

        researches_collection.update_one(
            {
                "_id": research_object_id,
                "user_id": str(user_id)
            },
            {
                "$set": {
                    "status": "failed",
                    "stage": "Failed",
                    "message": "Research could not be completed",
                    "error": str(e),
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )


# ---------------- START RESEARCH ----------------

@app.post("/api/research")
def start_research(
    request: ResearchRequest,
    background_tasks: BackgroundTasks,
    current_user=Depends(get_current_user)
):

    topic = request.topic.strip() or request.title.strip()

    if len(topic) < 3:
        raise HTTPException(
            status_code=400,
            detail="Research topic must contain at least 3 characters"
        )

    now = datetime.now(timezone.utc)

    research = {
        "user_id": str(current_user["_id"]),
        "topic": topic,
        "title": topic,
        "settings": request.settings,
        "status": "queued",
        "progress": 0,
        "stage": "Queued",
        "message": "Research is waiting to start",
        "report": None,
        "error": None,
        "favourite": False,
        "created_at": now,
        "updated_at": now
    }

    result = researches_collection.insert_one(research)

    research_id = str(result.inserted_id)

    background_tasks.add_task(
        run_research_background,
        research_id,
        str(current_user["_id"]),
        topic,
        request.settings
    )

    return {
        "status": "success",
        "message": "Research started",
        "research_id": research_id,
        "research_status": "queued"
    }


# ---------------- RESEARCH HISTORY ----------------

@app.get("/api/research")
def get_research_history(
    current_user=Depends(get_current_user),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    search: str = Query(default="")
):

    query = {
        "user_id": str(current_user["_id"])
    }

    if search.strip():

        # "(" किंवा "+" सारखी अक्षरं टाकली तरी error येणार नाही
        pattern = re.escape(search.strip())

        query["$or"] = [
            {"title": {"$regex": pattern, "$options": "i"}},
            {"topic": {"$regex": pattern, "$options": "i"}}
        ]

    records = researches_collection.find(
        query
    ).sort(
        "created_at", -1
    ).skip(skip).limit(limit)

    history = [
        serialize_history(item)
        for item in records
    ]

    return {
        "status": "success",
        "researches": history
    }


# ---------------- RESEARCH DETAILS ----------------

@app.get("/api/research/{research_id}")
def get_research_details(
    research_id: str,
    current_user=Depends(get_current_user)
):

    research = get_user_research(
        research_id,
        current_user["_id"]
    )

    report = research.get("report")

    # PDF download साठी report मध्ये id लागतो
    if report:
        report["id"] = str(research["_id"])
        report["title"] = research.get("title") or report.get("title", "")

    return {
        "status": "success",
        "id": str(research["_id"]),
        "title": research.get("title", ""),
        "topic": research.get("topic", ""),
        "research_status": research.get("status", ""),
        "progress": research.get("progress", 0),
        "stage": research.get("stage", ""),
        "message": research.get("message", ""),
        "report": report,
        "error": research.get("error")
    }


# ---------------- RENAME RESEARCH ----------------

@app.patch("/api/research/{research_id}/rename")
def rename_research(
    research_id: str,
    request: ResearchRename,
    current_user=Depends(get_current_user)
):

    research = get_user_research(
        research_id,
        current_user["_id"]
    )

    title = request.title.strip()

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Title cannot be empty"
        )

    researches_collection.update_one(
        {"_id": research["_id"]},
        {
            "$set": {
                "title": title,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    return {
        "status": "success",
        "message": "Research renamed successfully",
        "title": title
    }


# ---------------- FAVOURITE RESEARCH ----------------

@app.patch("/api/research/{research_id}/favourite")
def update_favourite(
    research_id: str,
    request: FavouriteUpdate,
    current_user=Depends(get_current_user)
):

    research = get_user_research(
        research_id,
        current_user["_id"]
    )

    researches_collection.update_one(
        {"_id": research["_id"]},
        {
            "$set": {
                "favourite": request.favourite,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    return {
        "status": "success",
        "message": "Favourite updated",
        "favourite": request.favourite
    }


# ---------------- DELETE RESEARCH ----------------

@app.delete("/api/research/{research_id}")
def delete_research(
    research_id: str,
    current_user=Depends(get_current_user)
):

    research = get_user_research(
        research_id,
        current_user["_id"]
    )

    report = research.get("report") or {}
    pdf_path = report.get("pdfPath")

    researches_collection.delete_one({
        "_id": research["_id"],
        "user_id": str(current_user["_id"])
    })

    if pdf_path and os.path.isfile(pdf_path):
        try:
            os.remove(pdf_path)
        except OSError:
            pass

    return {
        "status": "success",
        "message": "Research deleted successfully"
    }


# ---------------- DOWNLOAD PDF ----------------

@app.get("/api/research/{research_id}/pdf")
def download_research_pdf(
    research_id: str,
    current_user=Depends(get_current_user)
):

    research = get_user_research(
        research_id,
        current_user["_id"]
    )

    if research.get("status") != "completed":
        raise HTTPException(
            status_code=404,
            detail="Completed report not found"
        )

    report = research.get("report") or {}
    pdf_path = report.get("pdfPath")

    if not pdf_path or not os.path.isfile(pdf_path):
        raise HTTPException(
            status_code=404,
            detail="PDF file not found"
        )

    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename="research_report.pdf"
    )