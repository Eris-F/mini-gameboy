from fastapi import APIRouter

router = APIRouter()


@router.post("/join")
async def join() -> dict:
    """Join with an invite code and display name."""
    return {"detail": "not implemented"}


@router.get("/me")
async def me() -> dict:
    """Get current player info."""
    return {"detail": "not implemented"}
