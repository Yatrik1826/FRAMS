from fastapi import APIRouter, Depends

from app.auth.dependencies import CurrentUser, require_roles
from app.database.mongo import get_database
from app.schemas.dto import ApiMessage, FaceRegisterRequest, StudentCreate, StudentUpdate
from app.services.face_service import face_service
from app.services.log_service import LogService
from app.services.student_service import StudentService

router = APIRouter(prefix="/students", tags=["Students"])


@router.get("", response_model=list[dict])
async def list_students(_: CurrentUser = Depends(require_roles("admin", "teacher"))):
    service = StudentService(get_database())
    students = await service.list_students()
    return [
        {
            "id": item["_id"],
            "name": item["name"],
            "rollNumber": item["rollNumber"],
            "department": item["department"],
            "year": item["year"],
            "hasFace": bool(item.get("faceEncoding")),
            "createdAt": item["createdAt"],
        }
        for item in students
    ]


@router.post("", response_model=dict)
async def create_student(payload: StudentCreate, user: CurrentUser = Depends(require_roles("admin", "teacher"))):
    service = StudentService(get_database())
    created = await service.create_student(payload)
    await LogService(get_database()).write(f"{user.role}:{user.user_id} created student {created['_id']}")
    return created


@router.put("/{student_id}", response_model=dict)
async def update_student(
    student_id: str,
    payload: StudentUpdate,
    user: CurrentUser = Depends(require_roles("admin", "teacher")),
):
    service = StudentService(get_database())
    updated = await service.update_student(student_id, payload)
    await LogService(get_database()).write(f"{user.role}:{user.user_id} updated student {student_id}")
    return updated


@router.delete("/{student_id}", response_model=ApiMessage)
async def delete_student(student_id: str, user: CurrentUser = Depends(require_roles("admin"))):
    service = StudentService(get_database())
    await service.delete_student(student_id)
    await LogService(get_database()).write(f"admin:{user.user_id} deleted student {student_id}")
    return ApiMessage(message="Student deleted")


@router.post("/{student_id}/register-face", response_model=dict)
async def register_face(
    student_id: str,
    payload: FaceRegisterRequest,
    user: CurrentUser = Depends(require_roles("admin", "teacher")),
):
    img = face_service.decode_image(payload.image_base64)
    encoding = face_service.encode_face(img)

    service = StudentService(get_database())
    updated = await service.save_face_encoding(student_id, encoding)
    await LogService(get_database()).write(f"{user.role}:{user.user_id} registered face for {student_id}")

    return {
        "id": updated["_id"],
        "name": updated["name"],
        "hasFace": bool(updated.get("faceEncoding")),
    }
