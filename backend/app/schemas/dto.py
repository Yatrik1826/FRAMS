from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "teacher"


class UserPublic(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str
    created_at: datetime = Field(alias="createdAt")

    model_config = ConfigDict(populate_by_name=True)


class StudentCreate(BaseModel):
    name: str
    roll_number: str = Field(alias="rollNumber")
    department: str
    year: int


class StudentUpdate(BaseModel):
    name: str | None = None
    department: str | None = None
    year: int | None = None


class StudentPublic(BaseModel):
    id: str
    name: str
    roll_number: str = Field(alias="rollNumber")
    department: str
    year: int
    has_face: bool = Field(alias="hasFace")
    created_at: datetime = Field(alias="createdAt")

    model_config = ConfigDict(populate_by_name=True)


class FaceRegisterRequest(BaseModel):
    image_base64: str = Field(alias="imageBase64")


class RecognizeRequest(BaseModel):
    image_base64: str = Field(alias="imageBase64")


class FaceMatchResult(BaseModel):
    student_id: str | None = Field(default=None, alias="studentId")
    student_name: str | None = Field(default=None, alias="studentName")
    confidence_score: float = Field(alias="confidenceScore")
    is_unknown: bool = Field(alias="isUnknown")
    liveness_passed: bool = Field(alias="livenessPassed")


class AttendanceMarkRequest(BaseModel):
    student_id: str = Field(alias="studentId")
    confidence_score: float = Field(alias="confidenceScore")


class AttendanceRecord(BaseModel):
    id: str
    student_id: str = Field(alias="studentId")
    student_name: str = Field(alias="studentName")
    roll_number: str = Field(alias="rollNumber")
    date: str
    time: str
    status: str
    confidence_score: float | None = Field(default=None, alias="confidenceScore")

    model_config = ConfigDict(populate_by_name=True)


class DashboardSummary(BaseModel):
    total_students: int = Field(alias="totalStudents")
    present_today: int = Field(alias="presentToday")
    absent_today: int = Field(alias="absentToday")
    attendance_percentage: float = Field(alias="attendancePercentage")


class AuditLogCreate(BaseModel):
    action: str


class ApiMessage(BaseModel):
    message: str
