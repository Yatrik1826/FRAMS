import pytest

from app.services.user_service import UserService


class FakeInsertResult:
    inserted_id = "seeded-admin-id"


class FakeCollection:
    def __init__(self, existing_user=None):
        self.existing_user = existing_user
        self.inserted_document = None

    async def find_one(self, query):
        if self.existing_user and self.existing_user.get("email") == query.get("email"):
            return self.existing_user
        return None

    async def insert_one(self, document):
        self.inserted_document = document
        return FakeInsertResult()


@pytest.mark.asyncio
async def test_ensure_default_admin_bootstraps_when_database_is_empty():
    service = UserService({"users": FakeCollection()})

    seeded_user = await service.ensure_default_admin()

    assert seeded_user is not None
    assert seeded_user["_id"] == "seeded-admin-id"
    assert seeded_user["email"] == "principal@frams.edu"
    assert seeded_user["role"] == "principal"
    assert seeded_user["password"] != "principal123"


@pytest.mark.asyncio
async def test_ensure_default_admin_skips_when_default_admin_already_exists():
    collection = FakeCollection(existing_user={"email": "principal@frams.edu"})
    service = UserService({"users": collection})

    seeded_user = await service.ensure_default_admin()

    assert seeded_user is None
    assert collection.inserted_document is None
