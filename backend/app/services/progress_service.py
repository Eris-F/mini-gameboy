from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.completion import Completion
from app.models.config import Config
from app.models.score import Score
from app.schemas.progress import CompleteResponse, ProgressStatus

TOTAL_GAMES = 7


class CompletionError(Exception):
    def __init__(self, detail: str) -> None:
        self.detail = detail
        super().__init__(detail)


async def mark_complete(
    db: AsyncSession, player_id: int, game_id: int
) -> CompleteResponse:
    # Verify player has submitted at least one score for this game
    result = await db.execute(
        select(Score.id).where(
            Score.player_id == player_id,
            Score.game_id == game_id,
        ).limit(1)
    )
    if result.scalar_one_or_none() is None:
        raise CompletionError("Cannot complete a game without submitting a score first")

    # Idempotent: check if already completed
    existing = await db.execute(
        select(Completion).where(
            Completion.player_id == player_id,
            Completion.game_id == game_id,
        )
    )
    if existing.scalar_one_or_none() is None:
        completion = Completion(player_id=player_id, game_id=game_id)
        db.add(completion)
        await db.commit()

    return CompleteResponse(success=True)


async def get_status(db: AsyncSession, player_id: int) -> ProgressStatus:
    result = await db.execute(
        select(Completion.game_id).where(Completion.player_id == player_id)
    )
    completed_ids = {row[0] for row in result.all()}

    completions = {game_id: game_id in completed_ids for game_id in range(1, TOTAL_GAMES + 1)}
    all_complete = len(completed_ids) == TOTAL_GAMES

    birthday_message: str | None = None
    if all_complete:
        config_result = await db.execute(
            select(Config.value).where(Config.key == "birthday_message")
        )
        raw = config_result.scalar_one_or_none()
        if raw is not None:
            birthday_message = raw if isinstance(raw, str) else str(raw)

    return ProgressStatus(
        completions=completions,
        all_complete=all_complete,
        birthday_message=birthday_message,
    )
