from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase


class LogService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["logs"]

    async def write(self, action: str) -> None:
        await self.collection.insert_one({"action": action, "timestamp": datetime.utcnow()})
