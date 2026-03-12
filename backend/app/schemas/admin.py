from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.auth import PlayerResponse


class InviteCodeCreateRequest(BaseModel):
    count: int = Field(ge=1, le=50, default=1)
    max_uses: int = Field(ge=1, le=100, default=5)


class InviteCodeResponse(BaseModel):
    code: str
    max_uses: int
    current_uses: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class BirthdayMessageRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)


class BirthdayMessageResponse(BaseModel):
    success: bool


class PlayerWithStats(BaseModel):
    player: PlayerResponse
    total_score: int
    games_completed: int
    last_active: datetime | None = None


class GameAnalytics(BaseModel):
    game_id: int
    play_count: int
    unique_players: int
    score_min: int
    score_avg: float
    score_max: int
    completion_rate: float


class AnalyticsResponse(BaseModel):
    games: list[GameAnalytics]
    total_players: int
    total_scores: int
