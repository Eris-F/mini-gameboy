import pytest
from httpx import AsyncClient

from app.models.invite_code import InviteCode
from app.services.score_service import clear_rate_limit_cache
from tests.conftest import TestSessionLocal, seed_test_config


@pytest.fixture(autouse=True)
def reset_rate_limit():
    clear_rate_limit_cache()
    yield
    clear_rate_limit_cache()


async def _setup_player(client: AsyncClient) -> str:
    """Create invite code, config, and join. Returns auth token."""
    async with TestSessionLocal() as session:
        session.add(InviteCode(code="PROG-CODE", max_uses=10))
        await session.commit()
    await seed_test_config()

    response = await client.post(
        "/api/auth/join",
        json={"invite_code": "PROG-CODE", "display_name": "ProgressPlayer"},
    )
    return response.json()["token"]


class TestComplete:
    async def test_complete_without_score(self, client: AsyncClient):
        token = await _setup_player(client)
        response = await client.post(
            "/api/progress/complete",
            json={"game_id": 1},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 400

    async def test_complete_with_score(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}

        await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 500, "level_reached": 3, "play_duration_s": 30},
            headers=headers,
        )

        response = await client.post(
            "/api/progress/complete",
            json={"game_id": 1},
            headers=headers,
        )
        assert response.status_code == 200
        assert response.json()["success"] is True

    async def test_complete_idempotent(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}

        await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 500, "level_reached": 3, "play_duration_s": 30},
            headers=headers,
        )

        r1 = await client.post("/api/progress/complete", json={"game_id": 1}, headers=headers)
        r2 = await client.post("/api/progress/complete", json={"game_id": 1}, headers=headers)
        assert r1.status_code == 200
        assert r2.status_code == 200

    async def test_complete_unauthenticated(self, client: AsyncClient):
        response = await client.post("/api/progress/complete", json={"game_id": 1})
        assert response.status_code in (401, 403)


class TestStatus:
    async def test_status_no_completions(self, client: AsyncClient):
        token = await _setup_player(client)
        response = await client.get(
            "/api/progress/status",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["all_complete"] is False
        assert data["birthday_message"] is None
        for game_id in range(1, 8):
            assert data["completions"][str(game_id)] is False

    async def test_status_partial_completion(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}

        await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 500, "level_reached": 3, "play_duration_s": 30},
            headers=headers,
        )
        await client.post("/api/progress/complete", json={"game_id": 1}, headers=headers)

        response = await client.get("/api/progress/status", headers=headers)
        data = response.json()
        assert data["completions"]["1"] is True
        assert data["completions"]["2"] is False
        assert data["all_complete"] is False
        assert data["birthday_message"] is None

    async def test_status_all_complete_shows_birthday(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}

        for game_id in range(1, 8):
            clear_rate_limit_cache()
            await client.post(
                "/api/scores/submit",
                json={"game_id": game_id, "score": 1000, "level_reached": 5, "play_duration_s": 60},
                headers=headers,
            )
            await client.post(
                "/api/progress/complete",
                json={"game_id": game_id},
                headers=headers,
            )

        response = await client.get("/api/progress/status", headers=headers)
        data = response.json()
        assert data["all_complete"] is True
        assert data["birthday_message"] == "Happy Birthday Sofia!"
