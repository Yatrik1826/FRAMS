from fastapi import APIRouter, Depends

from app.auth.dependencies import CurrentUser, require_roles
from app.database.mongo import get_database

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats", response_model=dict)
async def stats(_: CurrentUser = Depends(require_roles("admin"))):
    db = get_database()
    return {
        "users": await db["users"].count_documents({}),
        "students": await db["students"].count_documents({}),
        "attendance": await db["attendance"].count_documents({}),
        "logs": await db["logs"].count_documents({}),
    }


@router.get("/logs", response_model=list[dict])
async def logs(_: CurrentUser = Depends(require_roles("admin"))):
    db = get_database()
    logs_data = await db["logs"].find().sort("timestamp", -1).to_list(length=200)
    for row in logs_data:
        row["_id"] = str(row["_id"])
    return logs_data
