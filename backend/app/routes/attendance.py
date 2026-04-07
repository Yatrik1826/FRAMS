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
from app.services.student_service import StudentService

router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("/recognize", response_model=list[dict])
async def recognize(payload: RecognizeRequest, _: CurrentUser = Depends(require_roles("admin", "teacher"))):
    db = get_database()
    student_service = StudentService(db)
    known_students = await student_service.students_with_encodings()

    image = face_service.decode_image(payload.image_base64)
    return face_service.recognize(image, known_students)


@router.post("/auto-mark", response_model=dict)
async def auto_mark(payload: AttendanceMarkRequest, _: CurrentUser = Depends(require_roles("admin", "teacher"))):
    service = AttendanceService(get_database())
    return await service.auto_mark_attendance(payload.student_id, payload.confidence_score)


@router.patch("/{attendance_id}", response_model=dict)
async def manual_override(
    attendance_id: str,
    status: str,
    _: CurrentUser = Depends(require_roles("admin", "teacher")),
):
    service = AttendanceService(get_database())
    return await service.manual_override(attendance_id, status)


@router.get("/daily", response_model=list[dict])
async def daily(date: str | None = None, _: CurrentUser = Depends(require_roles("admin", "teacher", "student"))):
    date_key = date or datetime.utcnow().strftime("%Y-%m-%d")
    service = AttendanceService(get_database())
    return await service.get_daily_attendance(date_key)


@router.get("/dashboard", response_model=dict)
async def dashboard(_: CurrentUser = Depends(require_roles("admin", "teacher"))):
    service = AttendanceService(get_database())
    return await service.dashboard_summary()


@router.get("/monthly", response_model=list[dict])
async def monthly(year: int, month: int, _: CurrentUser = Depends(require_roles("admin", "teacher"))):
    service = AttendanceService(get_database())
    return await service.monthly_attendance(year, month)


@router.get("/export")
async def export_csv(_: CurrentUser = Depends(require_roles("admin", "teacher"))):
    date_key = datetime.utcnow().strftime("%Y-%m-%d")
    service = AttendanceService(get_database())
    rows = await service.get_daily_attendance(date_key)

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
