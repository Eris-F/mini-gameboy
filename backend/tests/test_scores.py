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
        session.add(InviteCode(code="SCORE-CODE", max_uses=10))
        await session.commit()
    await seed_test_config()

    response = await client.post(
        "/api/auth/join",
        json={"invite_code": "SCORE-CODE", "display_name": "Scorer"},
    )
    return response.json()["token"]


class TestSubmitScore:
    async def test_submit_valid_score(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 1000, "level_reached": 5, "play_duration_s": 60},
            headers=headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert "score_id" in data
        assert data["is_personal_best"] is True

    async def test_submit_personal_best_detection(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}

        await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 500, "level_reached": 3, "play_duration_s": 45},
            headers=headers,
        )
        clear_rate_limit_cache()

        r2 = await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 1000, "level_reached": 5, "play_duration_s": 60},
            headers=headers,
        )
        assert r2.json()["is_personal_best"] is True

        clear_rate_limit_cache()

        r3 = await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 200, "level_reached": 2, "play_duration_s": 31},
            headers=headers,
        )
        assert r3.json()["is_personal_best"] is False

    async def test_submit_invalid_game_id(self, client: AsyncClient):
        token = await _setup_player(client)
        response = await client.post(
            "/api/scores/submit",
            json={"game_id": 8, "score": 100, "level_reached": 1, "play_duration_s": 30},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422

    async def test_submit_duration_too_short(self, client: AsyncClient):
        token = await _setup_player(client)
        response = await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 100, "level_reached": 1, "play_duration_s": 5},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 400
        assert "duration" in response.json()["detail"].lower()

    async def test_submit_rate_limited(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}

        await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 100, "level_reached": 1, "play_duration_s": 30},
            headers=headers,
        )
        r2 = await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 200, "level_reached": 2, "play_duration_s": 40},
            headers=headers,
        )
        assert r2.status_code == 429

    async def test_submit_unauthenticated(self, client: AsyncClient):
        response = await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 100, "level_reached": 1, "play_duration_s": 30},
        )
        assert response.status_code in (401, 403)


class TestLeaderboard:
    async def test_leaderboard_empty(self, client: AsyncClient):
        token = await _setup_player(client)
        response = await client.get(
            "/api/scores/leaderboard/1",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json() == []

    async def test_leaderboard_with_scores(self, client: AsyncClient):
        token = await _setup_player(client)
        headers = {"Authorization": f"Bearer {token}"}

        await client.post(
            "/api/scores/submit",
            json={"game_id": 1, "score": 1000, "level_reached": 5, "play_duration_s": 60},
            headers=headers,
        )

        response = await client.get("/api/scores/leaderboard/1", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["score"] == 1000
        assert data[0]["display_name"] == "Scorer"

    async def test_leaderboard_invalid_game_id(self, client: AsyncClient):
        token = await _setup_player(client)
        response = await client.get(
            "/api/scores/leaderboard/0",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422


class TestAggregateLeaderboard:
    async def test_aggregate_empty(self, client: AsyncClient):
        token = await _setup_player(client)
        response = await client.get(
            "/api/scores/leaderboard/aggregate",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert isinstance(response.json(), list)
