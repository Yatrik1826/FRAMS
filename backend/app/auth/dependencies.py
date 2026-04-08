from dataclasses import dataclass
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from app.config import get_settings

settings = get_settings()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.api_prefix}/auth/login")


@dataclass
class CurrentUser:
    user_id: str
    role: str
    branch: str | None = None
    linked_student_id: str | None = None


def normalize_role(role: str | None) -> str:
    aliases = {
        "admin": "principal",
        "principal": "principal",
        "teacher": "teacher",
        "student": "student",
    }
    normalized = aliases.get((role or "").strip().lower())
    if not normalized:
        raise ValueError("Invalid user role")
    return normalized


def decode_token_value(token: str) -> CurrentUser:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        user_id = payload.get("sub")
        role = normalize_role(payload.get("role"))
        branch = payload.get("branch")
        linked_student_id = payload.get("linked_student_id")
        if not user_id or not role:
            raise ValueError("Invalid token payload")
        return CurrentUser(user_id=user_id, role=role, branch=branch, linked_student_id=linked_student_id)
    except (JWTError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        ) from exc


def decode_token(token: str = Depends(oauth2_scheme)) -> CurrentUser:
    return decode_token_value(token)


def require_roles(*roles: str):
    normalized_roles = {normalize_role(role) for role in roles}

    def _dependency(user: CurrentUser = Depends(decode_token)) -> CurrentUser:
        if user.role not in normalized_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return user

    return _dependency
