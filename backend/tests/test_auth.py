from httpx import AsyncClient

from app.models.invite_code import InviteCode
from tests.conftest import TestSessionLocal


async def _seed_code(code: str, max_uses: int = 5, current_uses: int = 0, is_active: bool = True):
    async with TestSessionLocal() as session:
        session.add(InviteCode(
            code=code, max_uses=max_uses, current_uses=current_uses, is_active=is_active,
        ))
        await session.commit()


class TestJoin:
    async def test_join_valid_code(self, client: AsyncClient):
        await _seed_code("JOIN-CODE")
        response = await client.post(
            "/api/auth/join",
            json={"invite_code": "JOIN-CODE", "display_name": "Sofia"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["player"]["display_name"] == "Sofia"
        assert data["player"]["is_admin"] is False

    async def test_join_invalid_code(self, client: AsyncClient):
        response = await client.post(
            "/api/auth/join",
            json={"invite_code": "NOPE", "display_name": "Sofia"},
        )
        assert response.status_code == 404

    async def test_join_exhausted_code(self, client: AsyncClient):
        await _seed_code("USED-CODE", max_uses=1, current_uses=1)
        response = await client.post(
            "/api/auth/join",
            json={"invite_code": "USED-CODE", "display_name": "Sofia"},
        )
        assert response.status_code == 409

    async def test_join_inactive_code(self, client: AsyncClient):
        await _seed_code("DEAD-CODE", is_active=False)
        response = await client.post(
            "/api/auth/join",
            json={"invite_code": "DEAD-CODE", "display_name": "Sofia"},
        )
        assert response.status_code == 409

    async def test_join_empty_name(self, client: AsyncClient):
        await _seed_code("JOIN-CODE2")
        response = await client.post(
            "/api/auth/join",
            json={"invite_code": "JOIN-CODE2", "display_name": ""},
        )
        assert response.status_code == 422

    async def test_join_name_too_long(self, client: AsyncClient):
        await _seed_code("JOIN-CODE3")
        response = await client.post(
            "/api/auth/join",
            json={"invite_code": "JOIN-CODE3", "display_name": "A" * 33},
        )
        assert response.status_code == 422

    async def test_join_multiple_players_same_code(self, client: AsyncClient):
        await _seed_code("MULTI-CODE")
        r1 = await client.post(
            "/api/auth/join",
            json={"invite_code": "MULTI-CODE", "display_name": "Player1"},
        )
        r2 = await client.post(
            "/api/auth/join",
            json={"invite_code": "MULTI-CODE", "display_name": "Player2"},
        )
        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r1.json()["player"]["id"] != r2.json()["player"]["id"]


class TestMe:
    async def test_me_valid_token(self, client: AsyncClient):
        await _seed_code("ME-CODE")
        join_response = await client.post(
            "/api/auth/join",
            json={"invite_code": "ME-CODE", "display_name": "Sofia"},
        )
        token = join_response.json()["token"]

        response = await client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["player"]["display_name"] == "Sofia"
        assert data["completions"] == []
        assert data["stats"]["total_score"] == 0

    async def test_me_no_token(self, client: AsyncClient):
        response = await client.get("/api/auth/me")
        assert response.status_code in (401, 403)

    async def test_me_invalid_token(self, client: AsyncClient):
        response = await client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer invalid.token.here"},
        )
        assert response.status_code == 401
