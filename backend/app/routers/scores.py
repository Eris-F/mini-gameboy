from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_player
from app.database import get_db
from app.schemas.scores import (
    AggregateEntry,
    LeaderboardEntry,
    ScoreSubmitRequest,
    ScoreSubmitResponse,
)
from app.services.score_service import RateLimitError, ScoreValidationError, submit_score
from app.services.score_service import (
    get_aggregate_leaderboard as _get_aggregate,
)
from app.services.score_service import (
    get_leaderboard as _get_leaderboard,
)

router = APIRouter()


@router.post("/submit", response_model=ScoreSubmitResponse)
async def submit(
    request: ScoreSubmitRequest,
    player: dict = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> ScoreSubmitResponse:
    """Submit a game score."""
    player_id = player["player_id"]
    try:
        return await submit_score(db, player_id, request)
    except RateLimitError as err:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit: 1 submission per game per 10 seconds",
        ) from err
    except ScoreValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=e.detail,
        ) from e


@router.get("/leaderboard/aggregate", response_model=list[AggregateEntry])
async def aggregate_leaderboard(
    player: dict = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> list[AggregateEntry]:
    """Get aggregate leaderboard across all games."""
    return await _get_aggregate(db)


@router.get("/leaderboard/{game_id}", response_model=list[LeaderboardEntry])
async def leaderboard(
    game_id: int = Path(ge=1, le=7),
    player: dict = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> list[LeaderboardEntry]:
    """Get leaderboard for a specific game."""
    return await _get_leaderboard(db, game_id)
