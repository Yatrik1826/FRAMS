from fastapi import APIRouter, Depends

from app.auth.dependencies import CurrentUser, decode_token, require_roles
from app.auth.security import create_access_token
from app.database.mongo import get_database
from app.schemas.dto import LoginRequest, Token, UserCreate
from app.services.user_service import UserService

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=dict)
async def register(payload: UserCreate):
    service = UserService(get_database())
    user = await service.create_user(payload)
    user.pop("password", None)
    return user


@router.post("/login", response_model=Token)
async def login(payload: LoginRequest):
    service = UserService(get_database())
    user = await service.authenticate(payload.email, payload.password)
    token = create_access_token(subject=user["_id"], role=user["role"])
    return Token(access_token=token)


@router.get("/me", response_model=dict)
async def me(current: CurrentUser = Depends(decode_token)):
    service = UserService(get_database())
    user = await service.get_user(current.user_id)
    user.pop("password", None)
    return user


@router.get("/users", response_model=list[dict])
async def list_users(_: CurrentUser = Depends(require_roles("admin"))):
    service = UserService(get_database())
    return await service.list_users()
