from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserInDB(BaseModel):
    id: str | None = Field(default=None, alias="_id")
    name: str
    email: EmailStr
    password: str
    role: str
    created_at: datetime = Field(default_factory=datetime.utcnow, alias="createdAt")

    model_config = ConfigDict(populate_by_name=True)


class StudentInDB(BaseModel):
    id: str | None = Field(default=None, alias="_id")
    name: str
    roll_number: str = Field(alias="rollNumber")
    department: str
    year: int
    face_encoding: list[float] | None = Field(default=None, alias="faceEncoding")
    created_at: datetime = Field(default_factory=datetime.utcnow, alias="createdAt")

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
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    model_config = ConfigDict(populate_by_name=True)
