from datetime import datetime, timezone
from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ReturnDocument

from app.models.entities import StudentInDB
from app.schemas.dto import StudentCreate, StudentUpdate


class StudentService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection = db["students"]
        self.users = db["users"]

    async def _ensure_faculty_assignment(self, assigned_faculty_id: str | None, department: str) -> tuple[str | None, str | None]:
        if not assigned_faculty_id:
            return None, None
        faculty = await self.users.find_one({"_id": ObjectId(assigned_faculty_id), "role": "teacher"})
        if not faculty:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned faculty not found")
        if faculty.get("branch") != department:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assigned faculty must belong to the same branch")
        return str(faculty["_id"]), faculty["name"]

    async def create_student(self, payload: StudentCreate) -> dict:
        exists = await self.collection.find_one({"rollNumber": payload.roll_number})
        if exists:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Roll number already exists")

        assigned_faculty_id, _ = await self._ensure_faculty_assignment(payload.assigned_faculty_id, payload.department)

        document = StudentInDB(
            name=payload.name,
            rollNumber=payload.roll_number,
            department=payload.department,
            year=payload.year,
            assignedFacultyId=assigned_faculty_id,
            createdAt=datetime.now(timezone.utc),
        ).model_dump(by_alias=True, exclude={"id"})
        result = await self.collection.insert_one(document)
        document["_id"] = str(result.inserted_id)
        return document

    async def list_students(self, faculty_user_id: str | None = None) -> list[dict]:
        query = {"assignedFacultyId": faculty_user_id} if faculty_user_id else {}
        faculty_map = await self._faculty_map()
        students = await self.collection.find(query).sort("createdAt", -1).to_list(length=5000)
        for item in students:
            item["_id"] = str(item["_id"])
            assigned_faculty_id = item.get("assignedFacultyId")
            item["assignedFacultyName"] = faculty_map.get(assigned_faculty_id)
        return students

    async def update_student(self, student_id: str, payload: StudentUpdate) -> dict:
        update_data = payload.model_dump(exclude_none=True, by_alias=True)
        if not update_data:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields provided")

        existing = await self.collection.find_one({"_id": ObjectId(student_id)})
        if not existing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

        department = update_data.get("department", existing.get("department"))
        if "assignedFacultyId" in update_data and update_data["assignedFacultyId"]:
            assigned_faculty_id, _ = await self._ensure_faculty_assignment(update_data["assignedFacultyId"], department)
            update_data["assignedFacultyId"] = assigned_faculty_id

        result = await self.collection.find_one_and_update(
            {"_id": ObjectId(student_id)},
            {"$set": update_data},
            return_document=ReturnDocument.AFTER,
        )
        result["_id"] = str(result["_id"])
        faculty_map = await self._faculty_map()
        result["assignedFacultyName"] = faculty_map.get(result.get("assignedFacultyId"))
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

    async def students_with_encodings(self, faculty_user_id: str | None = None) -> list[dict]:
        query: dict = {"faceEncoding": {"$exists": True, "$ne": None}}
        if faculty_user_id:
            query["assignedFacultyId"] = faculty_user_id
        students = await self.collection.find(query).to_list(length=10000)
        for item in students:
            item["_id"] = str(item["_id"])
        return students

    async def _faculty_map(self) -> dict[str, str]:
        faculties = await self.users.find({"role": "teacher"}).to_list(length=1000)
        return {str(faculty["_id"]): faculty["name"] for faculty in faculties}
