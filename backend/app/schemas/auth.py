from datetime import datetime

from pydantic import BaseModel, Field


class JoinRequest(BaseModel):
    invite_code: str = Field(min_length=4, max_length=16, pattern=r"^[A-Za-z0-9\-]+$")
    display_name: str = Field(min_length=1, max_length=32)


class PlayerResponse(BaseModel):
    id: int
    display_name: str
    is_admin: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class JoinResponse(BaseModel):
    token: str
    player: PlayerResponse


class PlayerStats(BaseModel):
    total_score: int
    games_played: int


class MeResponse(BaseModel):
    player: PlayerResponse
    completions: list[int]
    stats: PlayerStats
