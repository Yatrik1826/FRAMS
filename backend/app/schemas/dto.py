from datetime import datetime
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field


UserRole = Literal["principal", "teacher", "student"]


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
    role: UserRole = "teacher"
    branch: str | None = None
    linked_student_id: Annotated[str | None, Field(alias="linkedStudentId")] = None

    model_config = ConfigDict(populate_by_name=True)


class UserUpdate(BaseModel):
    name: str | None = None
    email: EmailStr | None = None
    password: str | None = None
    role: UserRole | None = None
    branch: str | None = None
    linked_student_id: Annotated[str | None, Field(alias="linkedStudentId")] = None

    model_config = ConfigDict(populate_by_name=True)


class UserPublic(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str
    branch: str | None = None
    linked_student_id: Annotated[str | None, Field(alias="linkedStudentId")] = None
    created_at: datetime = Field(alias="createdAt")

    model_config = ConfigDict(populate_by_name=True)


class StudentCreate(BaseModel):
    name: str
    roll_number: Annotated[str, Field(alias="rollNumber")]
    department: str
    year: int
    assigned_faculty_id: Annotated[str | None, Field(alias="assignedFacultyId")] = None

    model_config = ConfigDict(populate_by_name=True)


class StudentUpdate(BaseModel):
    name: str | None = None
    department: str | None = None
    year: int | None = None
    assigned_faculty_id: Annotated[str | None, Field(alias="assignedFacultyId")] = None


class StudentPublic(BaseModel):
    id: str
    name: str
    roll_number: Annotated[str, Field(alias="rollNumber")]
    department: str
    year: int
    assigned_faculty_id: Annotated[str | None, Field(alias="assignedFacultyId")] = None
    assigned_faculty_name: Annotated[str | None, Field(alias="assignedFacultyName")] = None
    has_face: Annotated[bool, Field(alias="hasFace")]
    created_at: Annotated[datetime, Field(alias="createdAt")]

    model_config = ConfigDict(populate_by_name=True)


class FaceRegisterRequest(BaseModel):
    image_base64: Annotated[str, Field(alias="imageBase64")]

    model_config = ConfigDict(populate_by_name=True)


class RecognizeRequest(BaseModel):
    image_base64: Annotated[str, Field(alias="imageBase64")]

    model_config = ConfigDict(populate_by_name=True)


class FaceMatchResult(BaseModel):
    student_id: Annotated[str | None, Field(alias="studentId")] = None
    student_name: Annotated[str | None, Field(alias="studentName")] = None
    confidence_score: Annotated[float, Field(alias="confidenceScore")]
    is_unknown: Annotated[bool, Field(alias="isUnknown")]
    liveness_passed: Annotated[bool, Field(alias="livenessPassed")]
    emotion_label: Annotated[str, Field(alias="emotionLabel")] = "neutral"

    model_config = ConfigDict(populate_by_name=True)


class AttendanceMarkRequest(BaseModel):
    student_id: Annotated[str, Field(alias="studentId")]
    confidence_score: Annotated[float, Field(alias="confidenceScore")]

    model_config = ConfigDict(populate_by_name=True)


class AttendanceRecord(BaseModel):
    id: str
    student_id: Annotated[str, Field(alias="studentId")]
    student_name: Annotated[str, Field(alias="studentName")]
    roll_number: Annotated[str, Field(alias="rollNumber")]
    department: str | None = None
    assigned_faculty_name: Annotated[str | None, Field(alias="assignedFacultyName")] = None
    date: str
    time: str
    status: str
    confidence_score: Annotated[float | None, Field(alias="confidenceScore")] = None

    model_config = ConfigDict(populate_by_name=True)


class DashboardSummary(BaseModel):
    total_students: Annotated[int, Field(alias="totalStudents")]
    present_today: Annotated[int, Field(alias="presentToday")]
    absent_today: Annotated[int, Field(alias="absentToday")]
    attendance_percentage: Annotated[float, Field(alias="attendancePercentage")]

    model_config = ConfigDict(populate_by_name=True)


class AuditLogCreate(BaseModel):
    action: str


class ApiMessage(BaseModel):
    message: str


class ChangePasswordRequest(BaseModel):
    current_password: Annotated[str, Field(alias="currentPassword")]
    new_password: Annotated[str, Field(alias="newPassword")]

    model_config = ConfigDict(populate_by_name=True)


class ResetPasswordRequest(BaseModel):
    new_password: Annotated[str, Field(alias="newPassword")]

    model_config = ConfigDict(populate_by_name=True)
