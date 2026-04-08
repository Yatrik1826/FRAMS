from datetime import datetime
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
import csv
from io import StringIO

from app.auth.dependencies import CurrentUser, require_roles
from app.database.mongo import get_database
from app.schemas.dto import AttendanceMarkRequest, RecognizeRequest
from app.services.attendance_service import AttendanceService
from app.services.face_service import face_service
from app.services.log_service import LogService
from app.services.student_service import StudentService

router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("/recognize", response_model=list[dict])
async def recognize(payload: RecognizeRequest, user: CurrentUser = Depends(require_roles("principal", "teacher"))):
    db = get_database()
    student_service = StudentService(db)
    known_students = await student_service.students_with_encodings(faculty_user_id=user.user_id if user.role == "teacher" else None)

    image = face_service.decode_image(payload.image_base64)
    return face_service.recognize(image, known_students)


@router.post("/auto-mark", response_model=dict)
async def auto_mark(payload: AttendanceMarkRequest, user: CurrentUser = Depends(require_roles("principal", "teacher"))):
    service = AttendanceService(get_database())
    result = await service.auto_mark_attendance(payload.student_id, payload.confidence_score, faculty_user_id=user.user_id if user.role == "teacher" else None)
    await LogService(get_database()).write(
        action="attendance.auto_marked",
        actor_id=user.user_id,
        actor_role=user.role,
        subject_type="attendance",
        subject_id=result["_id"],
        meta={"studentId": payload.student_id, "confidenceScore": payload.confidence_score},
    )
    return result


@router.patch("/{attendance_id}", response_model=dict)
async def manual_override(
    attendance_id: str,
    status: str,
    user: CurrentUser = Depends(require_roles("principal", "teacher")),
):
    service = AttendanceService(get_database())
    updated = await service.manual_override(attendance_id, status)
    await LogService(get_database()).write(
        action="attendance.overridden",
        actor_id=user.user_id,
        actor_role=user.role,
        subject_type="attendance",
        subject_id=attendance_id,
        meta={"status": status},
    )
    return updated


@router.get("/daily", response_model=list[dict])
async def daily(date: str | None = None, user: CurrentUser = Depends(require_roles("principal", "teacher", "student"))):
    date_key = date or datetime.utcnow().strftime("%Y-%m-%d")
    service = AttendanceService(get_database())
    if user.role == "student" and not user.linked_student_id:
        return []
    return await service.get_daily_attendance(
        date_key,
        student_id=user.linked_student_id if user.role == "student" else None,
        faculty_user_id=user.user_id if user.role == "teacher" else None,
    )


@router.get("/dashboard", response_model=dict)
async def dashboard(user: CurrentUser = Depends(require_roles("principal", "teacher", "student"))):
    service = AttendanceService(get_database())
    if user.role == "student" and not user.linked_student_id:
        return {
            "roleScope": "unlinkedStudent",
            "statusToday": "setup-required",
            "message": "Your student login is not linked to a student record yet. Ask the principal to connect your account.",
        }
    return await service.dashboard_summary(
        student_id=user.linked_student_id if user.role == "student" else None,
        faculty_user_id=user.user_id if user.role == "teacher" else None,
    )


@router.get("/monthly", response_model=list[dict])
async def monthly(year: int, month: int, user: CurrentUser = Depends(require_roles("principal", "teacher", "student"))):
    service = AttendanceService(get_database())
    if user.role == "student" and not user.linked_student_id:
        return []
    return await service.monthly_attendance(
        year,
        month,
        student_id=user.linked_student_id if user.role == "student" else None,
        faculty_user_id=user.user_id if user.role == "teacher" else None,
    )


@router.get("/export")
async def export_csv(date: str | None = None, user: CurrentUser = Depends(require_roles("principal", "teacher"))):
    date_key = date or datetime.utcnow().strftime("%Y-%m-%d")
    service = AttendanceService(get_database())
    rows = await service.get_daily_attendance(date_key, faculty_user_id=user.user_id if user.role == "teacher" else None)

    stream = StringIO()
    writer = csv.DictWriter(
        stream,
        fieldnames=["studentName", "rollNumber", "date", "time", "status", "confidenceScore"],
    )
    writer.writeheader()
    for row in rows:
        writer.writerow(
            {
                "studentName": row["studentName"],
                "rollNumber": row["rollNumber"],
                "date": row["date"],
                "time": row["time"],
                "status": row["status"],
                "confidenceScore": row["confidenceScore"],
            }
        )

    stream.seek(0)
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=attendance.csv"},
    )
