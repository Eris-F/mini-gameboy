from datetime import datetime

from pydantic import BaseModel, Field


class ScoreSubmitRequest(BaseModel):
    game_id: int = Field(ge=1, le=7)
    score: int = Field(ge=0)
    level_reached: int = Field(ge=1)
    play_duration_s: int = Field(gt=0)


class ScoreSubmitResponse(BaseModel):
    score_id: int
    is_personal_best: bool


class LeaderboardEntry(BaseModel):
    display_name: str
    score: int
    submitted_at: datetime


class AggregateEntry(BaseModel):
    display_name: str
    total_score: int
    games_completed: int
