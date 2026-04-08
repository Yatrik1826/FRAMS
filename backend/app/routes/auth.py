from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.auth.dependencies import CurrentUser, decode_token, decode_token_value, require_roles
from app.auth.security import create_access_token
from app.database.mongo import get_database
from app.schemas.dto import ChangePasswordRequest, LoginRequest, ResetPasswordRequest, Token, UserCreate, UserUpdate
from app.services.log_service import LogService
from app.services.user_service import UserService

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=dict)
async def register(payload: UserCreate, authorization: str | None = Header(default=None)):
    service = UserService(get_database())
    current_user = None
    existing_users = await service.collection.count_documents({}, limit=1)
    if existing_users:
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Principal authorization required")
        current_user = decode_token_value(authorization.removeprefix("Bearer ").strip())
        if current_user.role != "principal":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only principals can create users")
    user = await service.create_user(payload)
    user.pop("password", None)
    if current_user:
        await LogService(get_database()).write(
            action="user.created",
            actor_id=current_user.user_id,
            actor_role=current_user.role,
            subject_type="user",
            subject_id=user["_id"],
            meta={"email": user["email"], "role": user["role"], "branch": user.get("branch")},
        )
    return user


@router.post("/login", response_model=Token)
async def login(payload: LoginRequest):
    service = UserService(get_database())
    user = await service.authenticate(payload.email, payload.password)
    token = create_access_token(subject=user["_id"], role=user["role"], linked_student_id=user.get("linkedStudentId"))
    return Token(access_token=token)


@router.get("/me", response_model=dict)
async def me(current: CurrentUser = Depends(decode_token)):
    service = UserService(get_database())
    user = await service.get_user(current.user_id)
    user.pop("password", None)
    return user


@router.get("/users", response_model=list[dict])
async def list_users(_: CurrentUser = Depends(require_roles("principal"))):
    service = UserService(get_database())
    return await service.list_users()


@router.put("/users/{user_id}", response_model=dict)
async def update_user(
    user_id: str,
    payload: UserUpdate,
    current_user: CurrentUser = Depends(require_roles("principal")),
):
    service = UserService(get_database())
    updated = await service.update_user(user_id, payload)
    await LogService(get_database()).write(
        action="user.updated",
        actor_id=current_user.user_id,
        actor_role=current_user.role,
        subject_type="user",
        subject_id=user_id,
        meta={"role": updated["role"], "branch": updated.get("branch"), "linkedStudentId": updated.get("linkedStudentId")},
    )
    return updated


@router.post("/change-password", response_model=dict)
async def change_password(payload: ChangePasswordRequest, current_user: CurrentUser = Depends(decode_token)):
    service = UserService(get_database())
    await service.change_password(current_user.user_id, payload)
    await LogService(get_database()).write(
        action="password.changed",
        actor_id=current_user.user_id,
        actor_role=current_user.role,
        subject_type="user",
        subject_id=current_user.user_id,
    )
    return {"message": "Password updated successfully"}


@router.post("/users/{user_id}/reset-password", response_model=dict)
async def reset_password(
    user_id: str,
    payload: ResetPasswordRequest,
    current_user: CurrentUser = Depends(require_roles("principal")),
):
    service = UserService(get_database())
    updated = await service.reset_password(user_id, payload)
    await LogService(get_database()).write(
        action="password.reset",
        actor_id=current_user.user_id,
        actor_role=current_user.role,
        subject_type="user",
        subject_id=user_id,
        meta={"email": updated["email"]},
    )
    return {"message": "Password reset successfully"}
