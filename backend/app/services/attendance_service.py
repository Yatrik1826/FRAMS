from datetime import datetime, time
from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ReturnDocument

from app.config import get_settings

settings = get_settings()


class AttendanceService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.attendance = db["attendance"]
        self.students = db["students"]

    async def auto_mark_attendance(self, student_id: str, confidence_score: float) -> dict:
        now = datetime.utcnow()
        date_key = now.strftime("%Y-%m-%d")

        student = await self.students.find_one({"_id": ObjectId(student_id)})
        if not student:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

        existing = await self.attendance.find_one({"studentId": student_id, "date": date_key})
        if existing:
            existing["_id"] = str(existing["_id"])
            return existing

        office_time = time(hour=settings.office_start_hour, minute=settings.office_start_minute)
        status_value = "late" if now.time() > office_time else "present"

        doc = {
            "studentId": student_id,
            "date": date_key,
            "time": now.strftime("%H:%M:%S"),
            "status": status_value,
            "confidenceScore": round(confidence_score, 4),
        }
        result = await self.attendance.insert_one(doc)
        doc["_id"] = str(result.inserted_id)
        return doc

    async def manual_override(self, attendance_id: str, status_value: str) -> dict:
        if status_value not in {"present", "late", "absent"}:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")

        updated = await self.attendance.find_one_and_update(
            {"_id": ObjectId(attendance_id)},
            {"$set": {"status": status_value}},
            return_document=ReturnDocument.AFTER,
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attendance entry not found")

        updated["_id"] = str(updated["_id"])
        return updated

    async def get_daily_attendance(self, date_key: str) -> list[dict]:
        rows = await self.attendance.find({"date": date_key}).to_list(length=10000)
        student_ids = [row["studentId"] for row in rows]
        object_ids = []
        for student_id in student_ids:
            try:
                object_ids.append(ObjectId(student_id))
            except Exception:
                continue

        students = await self.students.find({"_id": {"$in": object_ids}}).to_list(length=10000)
        student_map = {str(item["_id"]): item for item in students}

        result = []
        for row in rows:
            student = student_map.get(row["studentId"], {})
            student_name = student.get("name", "Unknown")
            roll_number = student.get("rollNumber", "N/A")

            result.append(
                {
                    "id": str(row["_id"]),
                    "studentId": row["studentId"],
                    "studentName": student_name,
                    "rollNumber": roll_number,
                    "date": row["date"],
                    "time": row["time"],
                    "status": row["status"],
                    "confidenceScore": row.get("confidenceScore"),
                }
            )
        return result

    async def dashboard_summary(self) -> dict:
        total_students = await self.students.count_documents({})
        today_key = datetime.utcnow().strftime("%Y-%m-%d")
        today_rows = await self.attendance.find({"date": today_key}).to_list(length=10000)
        present_today = len([row for row in today_rows if row.get("status") in {"present", "late"}])
        absent_today = max(total_students - present_today, 0)
        attendance_percentage = round((present_today / total_students) * 100, 2) if total_students else 0.0

        return {
            "totalStudents": total_students,
            "presentToday": present_today,
            "absentToday": absent_today,
            "attendancePercentage": attendance_percentage,
        }

    async def monthly_attendance(self, year: int, month: int) -> list[dict]:
        prefix = f"{year:04d}-{month:02d}-"
        rows = await self.attendance.find({"date": {"$regex": f"^{prefix}"}}).to_list(length=100000)
        bucket: dict[str, int] = {}
        for row in rows:
            day = row["date"]
            bucket[day] = bucket.get(day, 0) + 1

        return [{"date": key, "count": value} for key, value in sorted(bucket.items())]
