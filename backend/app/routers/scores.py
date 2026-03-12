from fastapi import APIRouter

router = APIRouter()


@router.post("/submit")
async def submit_score() -> dict:
    """Submit a game score."""
    return {"detail": "not implemented"}


@router.get("/leaderboard/{game_id}")
async def leaderboard(game_id: int) -> dict:
    """Get leaderboard for a specific game."""
    return {"detail": "not implemented"}
