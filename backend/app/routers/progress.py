from fastapi import APIRouter

router = APIRouter()


@router.post("/complete")
async def complete_game() -> dict:
    """Mark a game as completed."""
    return {"detail": "not implemented"}


@router.get("/status")
async def get_status() -> dict:
    """Get completion status for all games."""
    return {"detail": "not implemented"}
