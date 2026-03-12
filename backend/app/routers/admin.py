from fastapi import APIRouter

router = APIRouter()


@router.get("/analytics")
async def analytics() -> dict:
    """Get admin analytics data."""
    return {"detail": "not implemented"}


@router.post("/message")
async def set_message() -> dict:
    """Set birthday message."""
    return {"detail": "not implemented"}
