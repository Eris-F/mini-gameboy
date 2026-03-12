"""Seed initial data for the Cantina Arcade database."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.config import Config
from app.models.invite_code import InviteCode

SEED_CONFIG = [
    {
        "key": "birthday_message",
        "value": "Happy Birthday Sofia! 🎂",
    },
    {
        "key": "score_limits",
        "value": {
            "1": 999999,
            "2": 999999,
            "3": 999999,
            "4": 999999,
            "5": 999999,
            "6": 999999,
            "7": 999999,
        },
    },
    {
        "key": "min_durations",
        "value": {
            "1": 30,
            "2": 60,
            "3": 60,
            "4": 20,
            "5": 30,
            "6": 30,
            "7": 30,
        },
    },
]


async def seed_initial_data(db: AsyncSession) -> None:
    """Seed invite codes and config if not present. Idempotent."""
    # Invite codes from env-configurable settings (not hardcoded)
    seed_codes = [
        {"code": settings.seed_admin_code, "max_uses": 1},
        {"code": settings.seed_invite_code, "max_uses": 5},
    ]

    for code_data in seed_codes:
        result = await db.execute(
            select(InviteCode).where(InviteCode.code == code_data["code"])
        )
        if result.scalar_one_or_none() is None:
            db.add(InviteCode(**code_data))

    for config_data in SEED_CONFIG:
        result = await db.execute(
            select(Config).where(Config.key == config_data["key"])
        )
        if result.scalar_one_or_none() is None:
            db.add(Config(**config_data))

    await db.commit()
