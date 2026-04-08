from __future__ import annotations

from datetime import datetime, timedelta, timezone
import random

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.auth.security import get_password_hash
from app.config import get_settings

settings = get_settings()


class SeedService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.users = db["users"]
        self.students = db["students"]
        self.attendance = db["attendance"]
        self.logs = db["logs"]

    async def seed_demo_data(self) -> dict | None:
        if not settings.bootstrap_demo_data:
            return None
        if await self.students.count_documents({}, limit=1):
            return None

        branches = ["Computer Science", "Information Technology", "Electronics", "Mechanical"]
        faculty_specs = [
            ("Dr. Mehta", "faculty.cse@frams.edu", "Computer Science"),
            ("Prof. Shah", "faculty.it@frams.edu", "Information Technology"),
            ("Dr. Patel", "faculty.ec@frams.edu", "Electronics"),
            ("Prof. Rana", "faculty.mech@frams.edu", "Mechanical"),
        ]
        student_first_names = [
            "Aarav", "Vivaan", "Aditya", "Krish", "Yatrik", "Dev", "Riya", "Siya",
            "Kiara", "Anaya", "Dhruv", "Mihir", "Pooja", "Ishita", "Karan", "Nidhi",
        ]
        student_last_names = ["Patel", "Shah", "Joshi", "Trivedi", "Mehta", "Bhatt", "Dave", "Desai"]

        faculty_ids: dict[str, str] = {}
        for name, email, branch in faculty_specs:
            existing = await self.users.find_one({"email": email})
            if existing:
                faculty_ids[branch] = str(existing["_id"])
                continue
            result = await self.users.insert_one(
                {
                    "name": name,
                    "email": email,
                    "password": get_password_hash("faculty123"),
                    "role": "teacher",
                    "branch": branch,
                    "linkedStudentId": None,
                    "createdAt": datetime.now(timezone.utc),
                }
            )
            faculty_ids[branch] = str(result.inserted_id)

        created_students = []
        roll = 1001
        for branch in branches:
            for year in (1, 2, 3):
                for _ in range(4):
                    student_name = f"{random.choice(student_first_names)} {random.choice(student_last_names)}"
                    student_doc = {
                        "name": student_name,
                        "rollNumber": str(roll),
                        "department": branch,
                        "year": year,
                        "assignedFacultyId": faculty_ids[branch],
                        "createdAt": datetime.now(timezone.utc),
                    }
                    result = await self.students.insert_one(student_doc)
                    student_id = str(result.inserted_id)
                    created_students.append({**student_doc, "_id": student_id})
                    if year == 1:
                        await self.users.insert_one(
                            {
                                "name": student_name,
                                "email": f"student{roll}@frams.edu",
                                "password": get_password_hash("student123"),
                                "role": "student",
                                "branch": branch,
                                "linkedStudentId": student_id,
                                "createdAt": datetime.now(timezone.utc),
                            }
                        )
                    roll += 1

        today = datetime.now(timezone.utc).date()
        for offset in range(1, 16):
            day = today - timedelta(days=offset)
            if day.weekday() >= 5:
                continue
            date_key = day.strftime("%Y-%m-%d")
            for student in created_students:
                chance = random.random()
                if chance < 0.14:
                    continue
                status = "late" if chance < 0.28 else "present"
                hour = 9 if status == "present" else 10
                minute = random.randint(0, 20)
                await self.attendance.insert_one(
                    {
                        "studentId": student["_id"],
                        "date": date_key,
                        "time": f"{hour:02d}:{minute:02d}:00",
                        "status": status,
                        "confidenceScore": round(random.uniform(0.72, 0.98), 4),
                    }
                )

        await self.logs.insert_one(
            {
                "action": "demo.seeded",
                "actorId": None,
                "actorRole": None,
                "subjectType": "system",
                "subjectId": None,
                "meta": {"branches": branches, "facultyCount": len(faculty_specs), "studentCount": len(created_students)},
                "timestamp": datetime.now(timezone.utc),
            }
        )
        return {"facultyCount": len(faculty_specs), "studentCount": len(created_students)}
