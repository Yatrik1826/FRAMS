from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Face Attendance Pro"
    app_env: str = "development"
    api_prefix: str = "/api/v1"
    secret_key: str = "change-me-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 120

    mongo_uri: str = "mongodb://localhost:27017"
    mongo_db_name: str = "face_attendance"
    default_admin_name: str = "Principal"
    default_admin_email: str = "principal@frams.edu"
    default_admin_password: str = "principal123"
    bootstrap_default_admin: bool = True
    bootstrap_demo_data: bool = False

    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    office_start_hour: int = 9
    office_start_minute: int = 0
    recognition_threshold: float = 0.46

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
