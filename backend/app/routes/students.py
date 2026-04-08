from fastapi import APIRouter, Depends

from app.auth.dependencies import CurrentUser, require_roles
from app.database.mongo import get_database
from app.schemas.dto import ApiMessage, FaceRegisterRequest, StudentCreate, StudentUpdate
from app.services.face_service import face_service
from app.services.log_service import LogService
from app.services.student_service import StudentService

router = APIRouter(prefix="/students", tags=["Students"])


@router.get("", response_model=list[dict])
async def list_students(user: CurrentUser = Depends(require_roles("principal", "teacher"))):
    service = StudentService(get_database())
    students = await service.list_students(faculty_user_id=user.user_id if user.role == "teacher" else None)
    return [
        {
            "id": item["_id"],
            "name": item["name"],
            "rollNumber": item["rollNumber"],
            "department": item["department"],
            "year": item["year"],
            "assignedFacultyId": item.get("assignedFacultyId"),
            "assignedFacultyName": item.get("assignedFacultyName"),
            "hasFace": bool(item.get("faceEncoding")),
            "createdAt": item["createdAt"],
        }
        for item in students
    ]


@router.post("", response_model=dict)
async def create_student(payload: StudentCreate, user: CurrentUser = Depends(require_roles("principal", "teacher"))):
    service = StudentService(get_database())
    effective_payload = payload
    if user.role == "teacher":
        effective_payload = payload.model_copy(update={"department": user.branch, "assignedFacultyId": user.user_id})
    created = await service.create_student(effective_payload)
    await LogService(get_database()).write(
        action="student.created",
        actor_id=user.user_id,
        actor_role=user.role,
        subject_type="student",
        subject_id=created["_id"],
        meta={"branch": created["department"], "assignedFacultyId": created.get("assignedFacultyId")},
    )
    return created


@router.put("/{student_id}", response_model=dict)
async def update_student(
    student_id: str,
    payload: StudentUpdate,
    user: CurrentUser = Depends(require_roles("principal", "teacher")),
):
    service = StudentService(get_database())
    effective_payload = payload
    if user.role == "teacher":
        effective_payload = payload.model_copy(update={"department": user.branch, "assignedFacultyId": user.user_id})
    updated = await service.update_student(student_id, effective_payload)
    await LogService(get_database()).write(
        action="student.updated",
        actor_id=user.user_id,
        actor_role=user.role,
        subject_type="student",
        subject_id=student_id,
        meta={"branch": updated["department"], "assignedFacultyId": updated.get("assignedFacultyId")},
    )
    return updated


@router.delete("/{student_id}", response_model=ApiMessage)
async def delete_student(student_id: str, user: CurrentUser = Depends(require_roles("principal"))):
    service = StudentService(get_database())
    await service.delete_student(student_id)
    await LogService(get_database()).write(
        action="student.deleted",
        actor_id=user.user_id,
        actor_role=user.role,
        subject_type="student",
        subject_id=student_id,
    )
    return ApiMessage(message="Student deleted")


@router.post("/{student_id}/register-face", response_model=dict)
async def register_face(
    student_id: str,
    payload: FaceRegisterRequest,
    user: CurrentUser = Depends(require_roles("principal", "teacher")),
):
    img = face_service.decode_image(payload.image_base64)
    encoding = face_service.encode_face(img)

    service = StudentService(get_database())
    updated = await service.save_face_encoding(student_id, encoding)
    await LogService(get_database()).write(
        action="student.face_registered",
        actor_id=user.user_id,
        actor_role=user.role,
        subject_type="student",
        subject_id=student_id,
    )

    return {
        "id": updated["_id"],
        "name": updated["name"],
        "hasFace": bool(updated.get("faceEncoding")),
    }
