from contextlib import asynccontextmanager

from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint(monkeypatch):
    async def fake_connect():
        return None

    async def fake_close():
        return None

    class FakeUserService:
        def __init__(self, _db):
            pass

        async def ensure_default_admin(self):
            return None

    @asynccontextmanager
    async def fake_lifespan(_app):
        await fake_connect()
        yield
        await fake_close()

    monkeypatch.setattr("app.main.connect_to_mongo", fake_connect)
    monkeypatch.setattr("app.main.close_mongo_connection", fake_close)
    monkeypatch.setattr("app.main.get_database", lambda: {"users": object()})
    monkeypatch.setattr("app.main.UserService", FakeUserService)
    app.router.lifespan_context = fake_lifespan

    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        payload = response.json()
        assert payload["status"] == "ok"
