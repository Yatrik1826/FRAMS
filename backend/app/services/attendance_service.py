from datetime import datetime, time
from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ReturnDocument

from app.config import get_settings

settings = get_settings()


class AttendanceService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.attendance = db["attendance"]
        self.students = db["students"]
        self.users = db["users"]

    async def auto_mark_attendance(self, student_id: str, confidence_score: float, faculty_user_id: str | None = None) -> dict:
        now = datetime.utcnow()
        date_key = now.strftime("%Y-%m-%d")

        student = await self.students.find_one({"_id": ObjectId(student_id)})
        if not student:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
        if faculty_user_id and student.get("assignedFacultyId") != faculty_user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This student is not assigned to your faculty account")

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

    async def get_daily_attendance(self, date_key: str, student_id: str | None = None, faculty_user_id: str | None = None) -> list[dict]:
        query = {"date": date_key}
        if student_id:
            query["studentId"] = student_id

        rows = await self.attendance.find(query).to_list(length=10000)
        student_ids = [row["studentId"] for row in rows]
        object_ids = []
        for student_id in student_ids:
            try:
                object_ids.append(ObjectId(student_id))
            except Exception:
                continue

        students = await self.students.find({"_id": {"$in": object_ids}}).to_list(length=10000)
        student_map = {str(item["_id"]): item for item in students}
        faculty_ids = [ObjectId(item["assignedFacultyId"]) for item in students if item.get("assignedFacultyId")]
        faculties = await self.users.find({"_id": {"$in": faculty_ids}}).to_list(length=1000) if faculty_ids else []
        faculty_map = {str(item["_id"]): item["name"] for item in faculties}

        result = []
        for row in rows:
            student = student_map.get(row["studentId"], {})
            if faculty_user_id and student.get("assignedFacultyId") != faculty_user_id:
                continue
            student_name = student.get("name", "Unknown")
            roll_number = student.get("rollNumber", "N/A")

            result.append(
                {
                    "id": str(row["_id"]),
                    "studentId": row["studentId"],
                    "studentName": student_name,
                    "rollNumber": roll_number,
                    "department": student.get("department"),
                    "assignedFacultyName": faculty_map.get(student.get("assignedFacultyId")),
                    "date": row["date"],
                    "time": row["time"],
                    "status": row["status"],
                    "confidenceScore": row.get("confidenceScore"),
                }
            )
        return result

    async def dashboard_summary(self, student_id: str | None = None, faculty_user_id: str | None = None) -> dict:
        if student_id:
            today_key = datetime.utcnow().strftime("%Y-%m-%d")
            current_month_prefix = datetime.utcnow().strftime("%Y-%m-")
            student = await self.students.find_one({"_id": ObjectId(student_id)})
            if not student:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Linked student record not found")

            today_row = await self.attendance.find_one({"studentId": student_id, "date": today_key})
            month_rows = await self.attendance.find({"studentId": student_id, "date": {"$regex": f"^{current_month_prefix}"}}).to_list(length=1000)
            present_days = len([row for row in month_rows if row.get("status") == "present"])
            late_days = len([row for row in month_rows if row.get("status") == "late"])
            recorded_days = len(month_rows)
            month_attendance_rate = round(((present_days + late_days) / recorded_days) * 100, 2) if recorded_days else 0.0

            return {
                "roleScope": "student",
                "linkedStudentId": student_id,
                "linkedStudentName": student["name"],
                "linkedStudentRollNumber": student["rollNumber"],
                "presentToday": 1 if today_row and today_row.get("status") in {"present", "late"} else 0,
                "absentToday": 0 if today_row else 1,
                "statusToday": today_row.get("status") if today_row else "absent",
                "monthAttendanceRate": month_attendance_rate,
                "presentDaysThisMonth": present_days,
                "lateDaysThisMonth": late_days,
                "recordsThisMonth": recorded_days,
            }

        student_query = {"assignedFacultyId": faculty_user_id} if faculty_user_id else {}
        total_students = await self.students.count_documents(student_query)
        today_key = datetime.utcnow().strftime("%Y-%m-%d")
        today_rows = await self.get_daily_attendance(today_key, faculty_user_id=faculty_user_id)
        present_today = len([row for row in today_rows if row.get("status") in {"present", "late"}])
        absent_today = max(total_students - present_today, 0)
        attendance_percentage = round((present_today / total_students) * 100, 2) if total_students else 0.0

        return {
            "roleScope": "faculty" if faculty_user_id else "organization",
            "totalStudents": total_students,
            "presentToday": present_today,
            "absentToday": absent_today,
            "attendancePercentage": attendance_percentage,
            "lateToday": len([row for row in today_rows if row.get("status") == "late"]),
        }

    async def monthly_attendance(self, year: int, month: int, student_id: str | None = None, faculty_user_id: str | None = None) -> list[dict]:
        prefix = f"{year:04d}-{month:02d}-"
        query: dict = {"date": {"$regex": f"^{prefix}"}}
        if student_id:
            query["studentId"] = student_id

        rows = await self.attendance.find(query).to_list(length=100000)
        if faculty_user_id:
            student_ids = [row["studentId"] for row in rows]
            allowed_students = await self.students.find({"_id": {"$in": [ObjectId(student_id) for student_id in student_ids if ObjectId.is_valid(student_id)]}, "assignedFacultyId": faculty_user_id}).to_list(length=10000)
            allowed_ids = {str(student["_id"]) for student in allowed_students}
            rows = [row for row in rows if row["studentId"] in allowed_ids]
        bucket: dict[str, dict[str, int]] = {}
        for row in rows:
            day = row["date"]
            if day not in bucket:
                bucket[day] = {"present": 0, "late": 0, "absent": 0, "count": 0}
            status_value = row.get("status", "present")
            bucket[day][status_value] = bucket[day].get(status_value, 0) + 1
            bucket[day]["count"] += 1

        return [{"date": key, **value} for key, value in sorted(bucket.items())]
