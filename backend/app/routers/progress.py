from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_player
from app.database import get_db
from app.schemas.progress import CompleteRequest, CompleteResponse, ProgressStatus
from app.services.progress_service import CompletionError, get_status, mark_complete

router = APIRouter()


@router.post("/complete", response_model=CompleteResponse)
async def complete_game(
    request: CompleteRequest,
    player: dict = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> CompleteResponse:
    """Mark a game as completed."""
    player_id = player["player_id"]
    try:
        return await mark_complete(db, player_id, request.game_id)
    except CompletionError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=e.detail,
        ) from e


@router.get("/status", response_model=ProgressStatus)
async def status_endpoint(
    player: dict = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> ProgressStatus:
    """Get completion status for all games."""
    player_id = player["player_id"]
    return await get_status(db, player_id)
