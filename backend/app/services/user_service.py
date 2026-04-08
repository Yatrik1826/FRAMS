from datetime import datetime, timezone
from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ReturnDocument

from app.auth.security import get_password_hash, verify_password
from app.auth.dependencies import normalize_role
from app.config import get_settings
from app.models.entities import UserInDB
from app.schemas.dto import ChangePasswordRequest, ResetPasswordRequest, UserCreate, UserUpdate

settings = get_settings()


class UserService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection = db["users"]
        try:
            self.students = db["students"]
        except KeyError:
            self.students = None

    async def create_user(self, payload: UserCreate) -> dict:
        existing = await self.collection.find_one({"email": payload.email})
        if existing:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")

        role = normalize_role(payload.role)
        linked_student_id = payload.linked_student_id if role == "student" else None
        branch = payload.branch.strip() if payload.branch else None
        if role == "student" and not linked_student_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Student accounts must be linked to a student record")
        if role == "teacher" and not branch:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Faculty accounts must belong to a branch")

        if linked_student_id:
            if self.students is None:
                raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Student collection is unavailable")
            try:
                linked_object_id = ObjectId(linked_student_id)
            except Exception as exc:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid linked student id") from exc

            student = await self.students.find_one({"_id": linked_object_id})
            if not student:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Linked student not found")
            branch = student.get("department")

        document = UserInDB(
            name=payload.name,
            email=payload.email,
            password=get_password_hash(payload.password),
            role=role,
            branch=branch,
            linkedStudentId=linked_student_id,
            createdAt=datetime.now(timezone.utc),
        ).model_dump(by_alias=True, exclude={"id"})

        result = await self.collection.insert_one(document)
        document["_id"] = str(result.inserted_id)
        return document

    async def update_user(self, user_id: str, payload: UserUpdate) -> dict:
        try:
            object_id = ObjectId(user_id)
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid user id") from exc

        existing = await self.collection.find_one({"_id": object_id})
        if not existing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        update_data = payload.model_dump(exclude_unset=True, by_alias=True)
        if not update_data:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields provided")

        if "email" in update_data and update_data["email"] != existing.get("email"):
            duplicate = await self.collection.find_one({"email": update_data["email"]})
            if duplicate and duplicate["_id"] != object_id:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")

        role = normalize_role(update_data.get("role", existing.get("role")))
        linked_student_id = update_data.get("linkedStudentId", existing.get("linkedStudentId"))
        branch = update_data.get("branch", existing.get("branch"))
        if role != "student":
            linked_student_id = None

        if role == "student" and not linked_student_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Student accounts must be linked to a student record")
        if role == "teacher" and not branch:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Faculty accounts must belong to a branch")

        if linked_student_id:
            if self.students is None:
                raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Student collection is unavailable")
            try:
                linked_object_id = ObjectId(linked_student_id)
            except Exception as exc:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid linked student id") from exc

            student = await self.students.find_one({"_id": linked_object_id})
            if not student:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Linked student not found")
            branch = student.get("department")
        elif role == "principal":
            branch = None

        update_document = {
            "role": role,
            "branch": branch,
            "linkedStudentId": linked_student_id,
        }
        if "name" in update_data:
            update_document["name"] = update_data["name"]
        if "email" in update_data:
            update_document["email"] = update_data["email"]
        if "password" in update_data and update_data["password"]:
            update_document["password"] = get_password_hash(update_data["password"])

        result = await self.collection.find_one_and_update(
            {"_id": object_id},
            {"$set": update_document},
            return_document=ReturnDocument.AFTER,
        )
        result["_id"] = str(result["_id"])
        result["role"] = normalize_role(result.get("role"))
        result["branch"] = result.get("branch")
        result["linkedStudentId"] = result.get("linkedStudentId")
        result.pop("password", None)
        return result

    async def ensure_default_admin(self) -> dict | None:
        if not settings.bootstrap_default_admin:
            return None

        existing_admin = await self.collection.find_one({"email": settings.default_admin_email})
        if existing_admin:
            return None

        document = UserInDB(
            name=settings.default_admin_name,
            email=settings.default_admin_email,
            password=get_password_hash(settings.default_admin_password),
            role="principal",
            branch=None,
            createdAt=datetime.now(timezone.utc),
        ).model_dump(by_alias=True, exclude={"id"})

        result = await self.collection.insert_one(document)
        document["_id"] = str(result.inserted_id)
        return document

    async def authenticate(self, email: str, password: str) -> dict:
        user = await self.collection.find_one({"email": email})
        if not user or not verify_password(password, user["password"]):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

        user["_id"] = str(user["_id"])
        user["role"] = normalize_role(user.get("role"))
        user["branch"] = user.get("branch")
        user["linkedStudentId"] = user.get("linkedStudentId")
        return user

    async def get_user(self, user_id: str) -> dict:
        user = await self.collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        user["_id"] = str(user["_id"])
        user["role"] = normalize_role(user.get("role"))
        user["branch"] = user.get("branch")
        user["linkedStudentId"] = user.get("linkedStudentId")
        return user

    async def list_users(self) -> list[dict]:
        users = await self.collection.find().to_list(length=1000)
        if self.students is None:
            for item in users:
                item["_id"] = str(item["_id"])
                item["role"] = normalize_role(item.get("role"))
                item["branch"] = item.get("branch")
                item["linkedStudentId"] = item.get("linkedStudentId")
                item.pop("password", None)
            return users

        linked_student_ids = []
        for item in users:
            linked_student_id = item.get("linkedStudentId")
            if not linked_student_id:
                continue
            try:
                linked_student_ids.append(ObjectId(linked_student_id))
            except Exception:
                continue
        students = await self.students.find({"_id": {"$in": linked_student_ids}}).to_list(length=1000) if linked_student_ids else []
        student_map = {str(student["_id"]): student for student in students}
        for item in users:
            item["_id"] = str(item["_id"])
            item["role"] = normalize_role(item.get("role"))
            item["branch"] = item.get("branch")
            linked_student_id = item.get("linkedStudentId")
            item["linkedStudentId"] = linked_student_id
            if linked_student_id and linked_student_id in student_map:
                item["linkedStudentName"] = student_map[linked_student_id]["name"]
                item["linkedStudentRollNumber"] = student_map[linked_student_id]["rollNumber"]
            item.pop("password", None)
        return users

    async def change_password(self, user_id: str, payload: ChangePasswordRequest) -> None:
        user = await self.collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        if not verify_password(payload.current_password, user["password"]):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
        await self.collection.update_one({"_id": user["_id"]}, {"$set": {"password": get_password_hash(payload.new_password)}})

    async def reset_password(self, user_id: str, payload: ResetPasswordRequest) -> dict:
        updated = await self.collection.find_one_and_update(
            {"_id": ObjectId(user_id)},
            {"$set": {"password": get_password_hash(payload.new_password)}},
            return_document=ReturnDocument.AFTER,
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        updated["_id"] = str(updated["_id"])
        updated["role"] = normalize_role(updated.get("role"))
        updated["branch"] = updated.get("branch")
        updated["linkedStudentId"] = updated.get("linkedStudentId")
        updated.pop("password", None)
        return updated
