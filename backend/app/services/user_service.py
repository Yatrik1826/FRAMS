from datetime import datetime
from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.auth.security import get_password_hash, verify_password
from app.models.entities import UserInDB
from app.schemas.dto import UserCreate


class UserService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["users"]

    async def create_user(self, payload: UserCreate) -> dict:
        existing = await self.collection.find_one({"email": payload.email})
        if existing:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")

        document = UserInDB(
            name=payload.name,
            email=payload.email,
            password=get_password_hash(payload.password),
            role=payload.role,
            createdAt=datetime.utcnow(),
        ).model_dump(by_alias=True, exclude={"id"})

        result = await self.collection.insert_one(document)
        document["_id"] = str(result.inserted_id)
        return document

    async def authenticate(self, email: str, password: str) -> dict:
        user = await self.collection.find_one({"email": email})
        if not user or not verify_password(password, user["password"]):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

        user["_id"] = str(user["_id"])
        return user

    async def get_user(self, user_id: str) -> dict:
        user = await self.collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        user["_id"] = str(user["_id"])
        return user

    async def list_users(self) -> list[dict]:
        users = await self.collection.find().to_list(length=1000)
        for item in users:
            item["_id"] = str(item["_id"])
            item.pop("password", None)
        return users
