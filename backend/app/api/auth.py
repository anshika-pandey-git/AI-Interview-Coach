
from fastapi import APIRouter, HTTPException, Depends
from app.database.database import users_collection
from app.schemas.user import UserCreate, UserLogin
from app.core.security import get_current_user
from passlib.context import CryptContext
import jwt
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from pathlib import Path
import os


# Load environment variables explicitly
BASE_DIR = Path(__file__).resolve().parents[2]

load_dotenv(BASE_DIR / ".env")


# JWT Configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY")

if not SECRET_KEY or not SECRET_KEY.strip():
    raise RuntimeError(
        "JWT_SECRET_KEY is missing from the .env file"
    )

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60


# Router Configuration
router = APIRouter(
    prefix="/auth",
    tags=["Auth"]
)


# Password Hashing
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)


# Register User
@router.post("/register")
def register_user(user: UserCreate):

    existing_user = users_collection.find_one({
        "email": user.email
    })

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    hashed_password = pwd_context.hash(user.password)

    users_collection.insert_one({
        "name": user.name,
        "email": user.email,
        "password": hashed_password
    })

    return {
        "message": "User registered successfully"
    }


# Login User
@router.post("/login")
def login_user(user_data: UserLogin):

    user = users_collection.find_one({
        "email": user_data.email
    })

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    password_is_correct = pwd_context.verify(
        user_data.password,
        user["password"]
    )

    if not password_is_correct:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    expiration = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    token = jwt.encode(
        {
            "user_id": str(user["_id"]),
            "email": user["email"],
            "exp": expiration
        },
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer"
    }


# Get Current User Profile
@router.get("/me")
def get_me(current_user=Depends(get_current_user)):

    return {
        "name": current_user["name"],
        "email": current_user["email"]
    }
