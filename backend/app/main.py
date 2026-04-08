import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database.mongo import close_mongo_connection, connect_to_mongo, get_database
from app.routes import admin, attendance, auth, students
from app.services.seed_service import SeedService
from app.services.user_service import UserService

settings = get_settings()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    logger.info("Connecting to MongoDB...")
    await connect_to_mongo()
    seeded_user = await UserService(get_database()).ensure_default_admin()
    if seeded_user:
        logger.info("Bootstrapped default principal user for %s", seeded_user["email"])
    demo_data = await SeedService(get_database()).seed_demo_data()
    if demo_data:
        logger.info("Seeded demo data with %s faculty and %s students", demo_data["facultyCount"], demo_data["studentCount"])
    yield
    logger.info("Closing MongoDB connection...")
    await close_mongo_connection()


app = FastAPI(
    title="Face Recognition Attendance API",
    description="Enterprise-grade attendance management backend with recognition pipeline",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(students.router, prefix=settings.api_prefix)
app.include_router(attendance.router, prefix=settings.api_prefix)
app.include_router(admin.router, prefix=settings.api_prefix)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "service": settings.app_name}
