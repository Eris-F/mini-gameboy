from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import create_token, get_current_player
from app.database import get_db
from app.models.completion import Completion
from app.models.invite_code import InviteCode
from app.models.player import Player
from app.models.score import Score
from app.schemas.auth import (
    JoinRequest,
    JoinResponse,
    MeResponse,
    PlayerResponse,
    PlayerStats,
)

router = APIRouter()


@router.post("/join", response_model=JoinResponse)
async def join(request: JoinRequest, db: AsyncSession = Depends(get_db)) -> JoinResponse:
    """Join with an invite code and display name."""
    # Look up invite code with row-level lock to prevent TOCTOU race
    result = await db.execute(
        select(InviteCode)
        .where(InviteCode.code == request.invite_code)
        .with_for_update()
    )
    invite_code = result.scalar_one_or_none()

    if invite_code is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid invite code",
        )

    if not invite_code.is_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Invite code is no longer active",
        )

    if invite_code.current_uses >= invite_code.max_uses:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Invite code has reached maximum uses",
        )

    # Create player
    player = Player(
        display_name=request.display_name.strip(),
        invite_code_used=invite_code.code,
        is_admin=False,
    )
    db.add(player)

    # Increment usage
    invite_code.current_uses += 1

    await db.flush()

    # Generate JWT
    token = create_token(
        player_id=str(player.id),
        display_name=player.display_name,
        is_admin=player.is_admin,
    )

    await db.commit()

    return JoinResponse(
        token=token,
        player=PlayerResponse.model_validate(player),
    )


@router.get("/me", response_model=MeResponse)
async def me(
    player_data: dict = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> MeResponse:
    """Get current player info."""
    player_id = player_data["player_id"]

    result = await db.execute(select(Player).where(Player.id == player_id))
    player = result.scalar_one_or_none()

    if player is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Player not found",
        )

    # Get completions
    completions_result = await db.execute(
        select(Completion.game_id).where(Completion.player_id == player_id)
    )
    completions = [row[0] for row in completions_result.all()]

    # Get stats
    stats_result = await db.execute(
        select(
            func.coalesce(func.sum(Score.score), 0).label("total_score"),
            func.count(func.distinct(Score.game_id)).label("games_played"),
        ).where(Score.player_id == player_id)
    )
    stats_row = stats_result.one()

    return MeResponse(
        player=PlayerResponse.model_validate(player),
        completions=completions,
        stats=PlayerStats(
            total_score=stats_row.total_score,
            games_played=stats_row.games_played,
        ),
    )
