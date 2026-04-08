from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorDatabase


class LogService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["logs"]

    async def write(
        self,
        action: str,
        actor_id: str | None = None,
        actor_role: str | None = None,
        subject_type: str | None = None,
        subject_id: str | None = None,
        meta: dict | None = None,
    ) -> None:
        await self.collection.insert_one(
            {
                "action": action,
                "actorId": actor_id,
                "actorRole": actor_role,
                "subjectType": subject_type,
                "subjectId": subject_id,
                "meta": meta or {},
                "timestamp": datetime.now(timezone.utc),
            }
        )
