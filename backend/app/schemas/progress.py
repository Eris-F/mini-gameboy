from pydantic import BaseModel, Field


class CompleteRequest(BaseModel):
    game_id: int = Field(ge=1, le=7)


class CompleteResponse(BaseModel):
    success: bool


class ProgressStatus(BaseModel):
    completions: dict[int, bool]
    all_complete: bool
    birthday_message: str | None = None
