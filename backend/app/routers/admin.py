import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_admin
from app.database import get_db
from app.models.config import Config
from app.models.invite_code import InviteCode
from app.schemas.admin import (
    AnalyticsResponse,
    BirthdayMessageRequest,
    BirthdayMessageResponse,
    InviteCodeCreateRequest,
    InviteCodeResponse,
    PlayerWithStats,
)
from app.services.analytics_service import get_all_players, get_analytics

router = APIRouter()


@router.get("/analytics", response_model=AnalyticsResponse)
async def analytics(
    admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> AnalyticsResponse:
    """Get admin analytics data."""
    return await get_analytics(db)


@router.get("/players", response_model=list[PlayerWithStats])
async def players(
    admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> list[PlayerWithStats]:
    """Get all players with stats."""
    return await get_all_players(db)


@router.post("/invite-codes", response_model=list[InviteCodeResponse])
async def create_invite_codes(
    request: InviteCodeCreateRequest,
    admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> list[InviteCodeResponse]:
    """Generate new invite codes."""
    admin_id = admin["player_id"]
    codes: list[InviteCode] = []

    for _ in range(request.count):
        # Generate unique 8-char uppercase alphanumeric code
        for _attempt in range(3):
            code = secrets.token_hex(4).upper()
            existing = await db.execute(
                select(InviteCode).where(InviteCode.code == code)
            )
            if existing.scalar_one_or_none() is None:
                break
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to generate unique invite code",
            )

        invite = InviteCode(
            code=code,
            created_by=admin_id,
            max_uses=request.max_uses,
        )
        db.add(invite)
        codes.append(invite)

    await db.flush()
    await db.commit()

    return [InviteCodeResponse.model_validate(c) for c in codes]


@router.get("/birthday-message")
async def get_birthday_message(
    admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get the current birthday message."""
    result = await db.execute(
        select(Config.value).where(Config.key == "birthday_message")
    )
    value = result.scalar_one_or_none()
    message = value if isinstance(value, str) else ""
    return {"message": message}


@router.put("/birthday-message", response_model=BirthdayMessageResponse)
async def set_birthday_message(
    request: BirthdayMessageRequest,
    admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> BirthdayMessageResponse:
    """Update the birthday message."""
    result = await db.execute(
        select(Config).where(Config.key == "birthday_message")
    )
    config = result.scalar_one_or_none()

    if config is None:
        config = Config(key="birthday_message", value=request.message)
        db.add(config)
    else:
        config.value = request.message

    await db.commit()
    return BirthdayMessageResponse(success=True)
