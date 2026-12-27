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
DAILY_RESEARCH_LIMIT = 5

DB_NAME = os.getenv("MONGODB_DB_NAME", "SmartResearchAI")


# ---------------- DATABASE ----------------

client = MongoClient(
    MONGO_URI,
    serverSelectionTimeoutMS=5000,
    tz_aware=True
)

db = client[DB_NAME]

users_collection = db["users"]
researches_collection = db["researches"]

users_collection.create_index("email", unique=True)

researches_collection.create_index(
    [("user_id", 1), ("created_at", -1)]
)

# Server restart झाल्यावर अर्धवट research failed करा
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


# ---------------- ADMIN ACCOUNT ----------------

def create_first_admin():

    admin_email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "")

    if not admin_email or not admin_password:
        print("Admin setup skipped: ADMIN_EMAIL or ADMIN_PASSWORD missing.")
        return

    if len(admin_password) < 12:
        print("Admin setup skipped: Admin password must be at least 12 characters.")
        return

    # Account nasel tar banel, asel tar password .env pramane update hoil
    users_collection.update_one(
        {"email": admin_email},
        {
            "$set": {
                "password": password_hash.hash(admin_password),
                "role": "admin",
                "is_active": True
            },
            "$setOnInsert": {
                "name": "System Administrator",
                "created_at": datetime.now(timezone.utc)
            }
        },
        upsert=True
    )

    print("Admin account ready:", admin_email)


create_first_admin()


# ---------------- JWT TOKEN ----------------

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

    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


# ---------------- CURRENT USER SECURITY ----------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication required")

    if not JWT_SECRET:
        raise HTTPException(status_code=500, detail="JWT_SECRET is missing")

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

        user = users_collection.find_one({"_id": ObjectId(user_id)})

        if not user:
            raise HTTPException(status_code=401, detail="User not found")

        if user.get("is_active", True) is False:
            raise HTTPException(
                status_code=403,
                detail="Your account has been deactivated. Contact the administrator."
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


# ---------------- ADMIN SECURITY ----------------

def get_current_admin(current_user=Depends(get_current_user)):

    if current_user.get("role", "user") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")

    return current_user


# ---------------- FASTAPI ----------------

app = FastAPI(
    title="SmartResearch AI API",
    description="AI Powered Research Automation System",
    version="2.1.0"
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

app.include_router(
    followup_router,
    dependencies=[Depends(get_current_user)]
)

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


class AdminUserStatus(BaseModel):
    is_active: bool


# ---------------- HELPERS ----------------

def get_research_object_id(research_id):

    try:
        return ObjectId(research_id)

    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid research ID")


def get_user_research(research_id, user_id):

    object_id = get_research_object_id(research_id)

    research = researches_collection.find_one({
        "_id": object_id,
        "user_id": str(user_id)
    })

    if not research:
        raise HTTPException(status_code=404, detail="Research not found")

    return research


def serialize_history(item):

    created_at = item.get("created_at")

    return {
        "id": str(item["_id"]),
        "title": item.get("title", ""),
        "topic": item.get("topic", ""),
        "status": item.get("status", "queued"),
        "progress": item.get("progress", 0),
        "stage": item.get("stage", ""),
        "message": item.get("message", ""),
        "createdAt": created_at.isoformat() if created_at else None,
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
        raise HTTPException(status_code=503, detail="MongoDB connection failed")


# ---------------- REGISTER ----------------

@app.post("/api/register")
def register(user: UserRegister):

    name = user.name.strip()
    email = str(user.email).lower().strip()

    if not name:
        raise HTTPException(status_code=400, detail="Name is required")

    # Registration मधून कोणीही स्वतःला admin बनवू शकत नाही.
    new_user = {
        "name": name,
        "email": email,
        "password": password_hash.hash(user.password),
        "role": "user",
        "is_active": True,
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
        raise HTTPException(status_code=500, detail="Could not register user")

    return {
        "status": "success",
        "message": "Registration successful",
        "user": {
            "id": str(result.inserted_id),
            "name": name,
            "email": email,
            "role": "user"
        }
    }


# ---------------- LOGIN ----------------

@app.post("/api/login")
def login(user: UserLogin):

    email = str(user.email).lower().strip()

    existing_user = users_collection.find_one({"email": email})

    if not existing_user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if existing_user.get("is_active", True) is False:
        raise HTTPException(
            status_code=403,
            detail="Your account has been deactivated. Contact the administrator."
        )

    try:
        valid_password = password_hash.verify(
            user.password,
            existing_user["password"]
        )

    except Exception:
        valid_password = False

    if not valid_password:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(existing_user["_id"])

    return {
        "status": "success",
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(existing_user["_id"]),
            "name": existing_user.get("name", ""),
            "email": existing_user["email"],
            "role": existing_user.get("role", "user")
        }
    }


# ---------------- CURRENT USER ----------------

@app.get("/api/me")
def get_me(current_user=Depends(get_current_user)):

    return {
        "status": "success",
        "user": {
            "id": str(current_user["_id"]),
            "name": current_user.get("name", ""),
            "email": current_user["email"],
            "role": current_user.get("role", "user")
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
        raise HTTPException(status_code=400, detail="Name is required")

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
            {"_id": research_object_id, "user_id": str(user_id)},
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
            {"_id": research_object_id, "user_id": str(user_id)},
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
            {"_id": research_object_id, "user_id": str(user_id)},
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

    # Daily limit (admin sathi nahi)
    if current_user.get("role") != "admin":
        today = now.date().isoformat()
        users_collection.update_one(
            {"_id": current_user["_id"], "usage.date": {"$ne": today}},
            {"$set": {"usage": {"date": today, "count": 0}}}
        )
        allowed = users_collection.update_one(
            {
                "_id": current_user["_id"],
                "usage.count": {"$lt": DAILY_RESEARCH_LIMIT}
            },
            {"$inc": {"usage.count": 1}}
        )
        if allowed.modified_count == 0:
            raise HTTPException(
                status_code=429,
                detail=f"Daily limit of {DAILY_RESEARCH_LIMIT} researches reached"
            )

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

    query = {"user_id": str(current_user["_id"])}

    if search.strip():

        pattern = re.escape(search.strip())

        query["$or"] = [
            {"title": {"$regex": pattern, "$options": "i"}},
            {"topic": {"$regex": pattern, "$options": "i"}}
        ]

    records = researches_collection.find(
        query
    ).sort("created_at", -1).skip(skip).limit(limit)

    history = [serialize_history(item) for item in records]

    return {"status": "success", "researches": history}


# ---------------- RESEARCH DETAILS ----------------

@app.get("/api/research/{research_id}")
def get_research_details(
    research_id: str,
    current_user=Depends(get_current_user)
):

    research = get_user_research(research_id, current_user["_id"])

    report = research.get("report")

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

    research = get_user_research(research_id, current_user["_id"])

    title = request.title.strip()

    if not title:
        raise HTTPException(status_code=400, detail="Title cannot be empty")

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

    research = get_user_research(research_id, current_user["_id"])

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

    research = get_user_research(research_id, current_user["_id"])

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

    research = get_user_research(research_id, current_user["_id"])

    if research.get("status") != "completed":
        raise HTTPException(
            status_code=404,
            detail="Completed report not found"
        )

    report = research.get("report") or {}
    pdf_path = report.get("pdfPath")

    if not pdf_path or not os.path.isfile(pdf_path):
        raise HTTPException(status_code=404, detail="PDF file not found")

    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename="research_report.pdf"
    )


# ==================================================
#                  ADMIN APIs
# ==================================================


# ---------------- ADMIN DASHBOARD STATS ----------------

@app.get("/api/admin/stats")
def admin_stats(admin=Depends(get_current_admin)):

    return {
        "status": "success",

        "total_users": users_collection.count_documents({}),

        "active_users": users_collection.count_documents({
            "is_active": {"$ne": False}
        }),

        "inactive_users": users_collection.count_documents({
            "is_active": False
        }),

        "total_research": researches_collection.count_documents({}),

        "completed_research": researches_collection.count_documents({
            "status": "completed"
        }),

        "pending_research": researches_collection.count_documents({
            "status": {"$in": ["queued", "running"]}
        }),

        "failed_research": researches_collection.count_documents({
            "status": "failed"
        })
    }


# ---------------- ADMIN GET USERS ----------------

@app.get("/api/admin/users")
def admin_get_users(
    admin=Depends(get_current_admin),
    search: str = Query(default=""),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100)
):

    query = {}

    if search.strip():

        pattern = re.escape(search.strip())

        query["$or"] = [
            {"name": {"$regex": pattern, "$options": "i"}},
            {"email": {"$regex": pattern, "$options": "i"}}
        ]

    records = users_collection.find(
        query,
        {"password": 0, "reset": 0}
    ).sort("created_at", -1).skip(skip).limit(limit)

    users = []

    for user in records:

        users.append({
            "id": str(user["_id"]),
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "role": user.get("role", "user"),
            "is_active": user.get("is_active", True),
            "created_at": (
                user["created_at"].isoformat()
                if user.get("created_at")
                else None
            ),
            "total_research": researches_collection.count_documents({
                "user_id": str(user["_id"])
            })
        })

    return {
        "status": "success",
        "users": users,
        "total": users_collection.count_documents(query)
    }


# ---------------- ADMIN ACTIVATE / DEACTIVATE USER ----------------

@app.patch("/api/admin/users/{user_id}/status")
def admin_update_user_status(
    user_id: str,
    request: AdminUserStatus,
    admin=Depends(get_current_admin)
):

    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail="Invalid user ID")

    target_user = users_collection.find_one({"_id": ObjectId(user_id)})

    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    if str(target_user["_id"]) == str(admin["_id"]):
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account."
        )

    if target_user.get("role", "user") == "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin accounts cannot be deactivated from this panel."
        )

    users_collection.update_one(
        {"_id": target_user["_id"]},
        {"$set": {"is_active": request.is_active}}
    )

    return {
        "status": "success",
        "message": (
            "User activated successfully"
            if request.is_active
            else "User deactivated successfully"
        ),
        "is_active": request.is_active
    }


# ---------------- ADMIN GET ALL RESEARCH ----------------

@app.get("/api/admin/research")
def admin_get_all_research(
    admin=Depends(get_current_admin),
    search: str = Query(default=""),
    status: str = Query(default=""),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100)
):

    query = {}

    if search.strip():

        pattern = re.escape(search.strip())

        query["$or"] = [
            {"title": {"$regex": pattern, "$options": "i"}},
            {"topic": {"$regex": pattern, "$options": "i"}}
        ]

    allowed_statuses = ["queued", "running", "completed", "failed"]

    if status.strip() in allowed_statuses:
        query["status"] = status.strip()

    records = researches_collection.find(
        query
    ).sort("created_at", -1).skip(skip).limit(limit)

    researches = []

    for item in records:

        owner = None
        owner_id = item.get("user_id", "")

        if ObjectId.is_valid(owner_id):

            owner = users_collection.find_one(
                {"_id": ObjectId(owner_id)},
                {"name": 1, "email": 1}
            )

        created_at = item.get("created_at")

        researches.append({
            "id": str(item["_id"]),
            "title": item.get("title", ""),
            "topic": item.get("topic", ""),
            "status": item.get("status", "queued"),
            "progress": item.get("progress", 0),
            "stage": item.get("stage", ""),
            "message": item.get("message", ""),
            "createdAt": created_at.isoformat() if created_at else None,
            "user": {
                "name": owner.get("name", "") if owner else "",
                "email": owner.get("email", "") if owner else ""
            }
        })

    return {
        "status": "success",
        "researches": researches,
        "total": researches_collection.count_documents(query)
    }


# ---------------- ADMIN RESEARCH DETAILS ----------------

@app.get("/api/admin/research/{research_id}")
def admin_get_research_details(
    research_id: str,
    admin=Depends(get_current_admin)
):

    if not ObjectId.is_valid(research_id):
        raise HTTPException(status_code=400, detail="Invalid research ID")

    research = researches_collection.find_one({"_id": ObjectId(research_id)})

    if not research:
        raise HTTPException(status_code=404, detail="Research not found")

    owner = None
    owner_id = research.get("user_id", "")

    if ObjectId.is_valid(owner_id):

        owner = users_collection.find_one(
            {"_id": ObjectId(owner_id)},
            {"name": 1, "email": 1}
        )

    report = research.get("report")

    # Server वरील PDF चा local file path API मधून पाठवू नका.
    if isinstance(report, dict):
        report = dict(report)
        report.pop("pdfPath", None)

    created_at = research.get("created_at")

    return {
        "status": "success",
        "id": str(research["_id"]),
        "title": research.get("title", ""),
        "topic": research.get("topic", ""),
        "research_status": research.get("status", ""),
        "progress": research.get("progress", 0),
        "stage": research.get("stage", ""),
        "message": research.get("message", ""),
        "createdAt": created_at.isoformat() if created_at else None,
        "user": {
            "name": owner.get("name", "") if owner else "",
            "email": owner.get("email", "") if owner else ""
        },
        "report": report,
        "error": research.get("error")
    }


# ---------------- ADMIN DELETE RESEARCH ----------------

def remove_report_pdf(research):

    pdf_path = (research.get("report") or {}).get("pdfPath")

    if pdf_path and os.path.isfile(pdf_path):
        try:
            os.remove(pdf_path)
        except OSError:
            pass


@app.delete("/api/admin/research/{research_id}")
def admin_delete_research(
    research_id: str,
    admin=Depends(get_current_admin)
):

    research = researches_collection.find_one(
        {"_id": get_research_object_id(research_id)}
    )

    if not research:
        raise HTTPException(status_code=404, detail="Research not found")

    if research.get("status") in ["queued", "running"]:
        raise HTTPException(status_code=409, detail="Research is still running")

    researches_collection.delete_one({"_id": research["_id"]})
    remove_report_pdf(research)

    return {"status": "success", "message": "Research deleted"}


# ---------------- CLEAR MY RESEARCH HISTORY ----------------

@app.delete("/api/research-history")
def clear_research_history(current_user=Depends(get_current_user)):

    query = {
        "user_id": str(current_user["_id"]),
        "status": {"$nin": ["queued", "running"]}
    }

    for item in researches_collection.find(query):
        remove_report_pdf(item)

    result = researches_collection.delete_many(query)

    return {
        "status": "success",
        "message": f"{result.deleted_count} research reports deleted"
    }