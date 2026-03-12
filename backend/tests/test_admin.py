from httpx import AsyncClient

from app.auth import create_token
from app.models.invite_code import InviteCode
from app.models.player import Player
from tests.conftest import TestSessionLocal, seed_test_config


async def _setup_admin(client: AsyncClient) -> str:
    """Create admin player and return auth token."""
    async with TestSessionLocal() as session:
        session.add(InviteCode(code="ADM-CODE", max_uses=1))
        await session.commit()
    await seed_test_config()

    response = await client.post(
        "/api/auth/join",
        json={"invite_code": "ADM-CODE", "display_name": "Admin"},
    )
    data = response.json()
    player_id = data["player"]["id"]

    # Set admin flag directly
    async with TestSessionLocal() as session:
        from sqlalchemy import update

        await session.execute(
            update(Player).where(Player.id == player_id).values(is_admin=True)
        )
        await session.commit()

    return create_token(str(player_id), "Admin", is_admin=True)


async def _setup_regular(client: AsyncClient) -> str:
    """Create regular player and return auth token."""
    async with TestSessionLocal() as session:
        session.add(InviteCode(code="REG-CODE", max_uses=5))
        await session.commit()

    response = await client.post(
        "/api/auth/join",
        json={"invite_code": "REG-CODE", "display_name": "Regular"},
    )
    return response.json()["token"]


class TestAdminAuth:
    async def test_non_admin_gets_403(self, client: AsyncClient):
        token = await _setup_regular(client)
        headers = {"Authorization": f"Bearer {token}"}
        for endpoint in ["/api/admin/analytics", "/api/admin/players"]:
            response = await client.get(endpoint, headers=headers)
            assert response.status_code == 403

    async def test_unauthenticated_gets_401(self, client: AsyncClient):
        response = await client.get("/api/admin/analytics")
        assert response.status_code in (401, 403)


class TestAnalytics:
    async def test_analytics_empty(self, client: AsyncClient):
        token = await _setup_admin(client)
        response = await client.get(
            "/api/admin/analytics",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert len(data["games"]) == 7
        assert data["total_scores"] == 0


class TestPlayers:
    async def test_players_list(self, client: AsyncClient):
        token = await _setup_admin(client)
        response = await client.get(
            "/api/admin/players",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1


class TestInviteCodes:
    async def test_create_invite_codes(self, client: AsyncClient):
        token = await _setup_admin(client)
        response = await client.post(
            "/api/admin/invite-codes",
            json={"count": 3, "max_uses": 5},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 3
        for code_data in data:
            assert len(code_data["code"]) == 8
            assert code_data["max_uses"] == 5
            assert code_data["current_uses"] == 0
            assert code_data["is_active"] is True

    async def test_create_codes_non_admin(self, client: AsyncClient):
        token = await _setup_regular(client)
        response = await client.post(
            "/api/admin/invite-codes",
            json={"count": 1, "max_uses": 5},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403


class TestBirthdayMessage:
    async def test_get_birthday_message(self, client: AsyncClient):
        token = await _setup_admin(client)
        response = await client.get(
            "/api/admin/birthday-message",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["message"] == "Happy Birthday Sofia!"

    async def test_update_birthday_message(self, client: AsyncClient):
        token = await _setup_admin(client)
        headers = {"Authorization": f"Bearer {token}"}

        response = await client.put(
            "/api/admin/birthday-message",
            json={"message": "Updated message!"},
            headers=headers,
        )
        assert response.status_code == 200
        assert response.json()["success"] is True

        response = await client.get("/api/admin/birthday-message", headers=headers)
        assert response.json()["message"] == "Updated message!"

    async def test_update_empty_message(self, client: AsyncClient):
        token = await _setup_admin(client)
        response = await client.put(
            "/api/admin/birthday-message",
            json={"message": ""},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422

    async def test_birthday_message_non_admin(self, client: AsyncClient):
        token = await _setup_regular(client)
        response = await client.get(
            "/api/admin/birthday-message",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403
