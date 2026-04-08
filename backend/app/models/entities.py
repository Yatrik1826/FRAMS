from datetime import datetime, timezone
from typing import Annotated
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserInDB(BaseModel):
    id: str | None = Field(default=None, alias="_id")
    name: str
    email: EmailStr
    password: str
    role: str
    branch: str | None = None
    linked_student_id: Annotated[str | None, Field(alias="linkedStudentId")] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), alias="createdAt")

    model_config = ConfigDict(populate_by_name=True)


class StudentInDB(BaseModel):
    id: str | None = Field(default=None, alias="_id")
    name: str
    roll_number: str = Field(alias="rollNumber")
    department: str
    year: int
    assigned_faculty_id: Annotated[str | None, Field(alias="assignedFacultyId")] = None
    face_encoding: list[float] | None = Field(default=None, alias="faceEncoding")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), alias="createdAt")

    model_config = ConfigDict(populate_by_name=True)


class AttendanceInDB(BaseModel):
    id: str | None = Field(default=None, alias="_id")
    student_id: str = Field(alias="studentId")
    date: str
    time: str
    status: str
    confidence_score: float | None = Field(default=None, alias="confidenceScore")

    model_config = ConfigDict(populate_by_name=True)


class LogInDB(BaseModel):
    id: str | None = Field(default=None, alias="_id")
    action: str
    actor_id: Annotated[str | None, Field(alias="actorId")] = None
    actor_role: Annotated[str | None, Field(alias="actorRole")] = None
    subject_type: Annotated[str | None, Field(alias="subjectType")] = None
    subject_id: Annotated[str | None, Field(alias="subjectId")] = None
    meta: dict | None = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = ConfigDict(populate_by_name=True)
