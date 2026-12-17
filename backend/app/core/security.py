import os

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer
import jwt
from jwt.exceptions import InvalidTokenError
from dotenv import load_dotenv
from bson import ObjectId

from app.database.database import users_collection

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET_KEY")

oauth2_scheme = HTTPBearer()


def get_current_user(credentials=Depends(oauth2_scheme)):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=["HS256"]
        )

        user_id = payload.get("user_id")

        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid token"
            )

        user = users_collection.find_one({
            "_id": ObjectId(user_id)
        })

        if not user:
            raise HTTPException(
                status_code=401,
                detail="User not found"
            )

        return user

    except InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Could not validate credentials"
        )