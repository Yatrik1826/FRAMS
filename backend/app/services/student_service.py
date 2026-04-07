from datetime import datetime
from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ReturnDocument

from app.models.entities import StudentInDB
from app.schemas.dto import StudentCreate, StudentUpdate


class StudentService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["students"]

    async def create_student(self, payload: StudentCreate) -> dict:
        exists = await self.collection.find_one({"rollNumber": payload.roll_number})
        if exists:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Roll number already exists")

        document = StudentInDB(
            name=payload.name,
            rollNumber=payload.roll_number,
            department=payload.department,
            year=payload.year,
            createdAt=datetime.utcnow(),
        ).model_dump(by_alias=True, exclude={"id"})
        result = await self.collection.insert_one(document)
        document["_id"] = str(result.inserted_id)
        return document

    async def list_students(self) -> list[dict]:
        students = await self.collection.find().sort("createdAt", -1).to_list(length=5000)
        for item in students:
            item["_id"] = str(item["_id"])
        return students

    async def update_student(self, student_id: str, payload: StudentUpdate) -> dict:
        update_data = payload.model_dump(exclude_none=True, by_alias=True)
        if not update_data:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields provided")

        result = await self.collection.find_one_and_update(
            {"_id": ObjectId(student_id)},
            {"$set": update_data},
            return_document=ReturnDocument.AFTER,
        )
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

        result["_id"] = str(result["_id"])
        return result

    async def delete_student(self, student_id: str) -> None:
        result = await self.collection.delete_one({"_id": ObjectId(student_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    async def save_face_encoding(self, student_id: str, encoding: list[float]) -> dict:
        updated = await self.collection.find_one_and_update(
            {"_id": ObjectId(student_id)},
            {"$set": {"faceEncoding": encoding}},
            return_document=ReturnDocument.AFTER,
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

        updated["_id"] = str(updated["_id"])
        return updated

    async def students_with_encodings(self) -> list[dict]:
        students = await self.collection.find({"faceEncoding": {"$exists": True, "$ne": None}}).to_list(length=10000)
        for item in students:
            item["_id"] = str(item["_id"])
        return students
