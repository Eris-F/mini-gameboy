import time

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.completion import Completion
from app.models.config import Config
from app.models.player import Player
from app.models.score import Score
from app.schemas.scores import (
    AggregateEntry,
    LeaderboardEntry,
    ScoreSubmitRequest,
    ScoreSubmitResponse,
)

# In-memory rate limiter: (player_id, game_id) -> timestamp
_rate_limit_cache: dict[tuple[int, int], float] = {}
_RATE_LIMIT_SECONDS = 10.0


class RateLimitError(Exception):
    pass


class ScoreValidationError(Exception):
    def __init__(self, detail: str) -> None:
        self.detail = detail
        super().__init__(detail)


def _check_rate_limit(player_id: int, game_id: int) -> None:
    key = (player_id, game_id)
    now = time.monotonic()
    # Prune stale entries to bound memory
    stale = [k for k, v in _rate_limit_cache.items() if now - v > _RATE_LIMIT_SECONDS * 2]
    for k in stale:
        del _rate_limit_cache[k]
    last = _rate_limit_cache.get(key)
    if last is not None and (now - last) < _RATE_LIMIT_SECONDS:
        raise RateLimitError("Rate limit: 1 submission per game per 10 seconds")
    _rate_limit_cache[key] = now


def clear_rate_limit_cache() -> None:
    """For testing only."""
    _rate_limit_cache.clear()


async def _get_config_value(db: AsyncSession, key: str) -> dict | str | None:
    result = await db.execute(select(Config.value).where(Config.key == key))
    row = result.scalar_one_or_none()
    return row


async def _validate_score(
    db: AsyncSession, request: ScoreSubmitRequest
) -> None:
    score_limits = await _get_config_value(db, "score_limits")
    if score_limits and isinstance(score_limits, dict):
        max_score = score_limits.get(str(request.game_id))
        if max_score is not None and request.score > max_score:
            raise ScoreValidationError(
                f"Score {request.score} exceeds maximum {max_score} for game {request.game_id}"
            )

    min_durations = await _get_config_value(db, "min_durations")
    if min_durations and isinstance(min_durations, dict):
        min_dur = min_durations.get(str(request.game_id))
        if min_dur is not None and request.play_duration_s < min_dur:
            raise ScoreValidationError(
                f"Play duration {request.play_duration_s}s below minimum {min_dur}s"
            )


async def submit_score(
    db: AsyncSession, player_id: int, request: ScoreSubmitRequest
) -> ScoreSubmitResponse:
    _check_rate_limit(player_id, request.game_id)
    await _validate_score(db, request)

    score = Score(
        player_id=player_id,
        game_id=request.game_id,
        score=request.score,
        level_reached=request.level_reached,
        play_duration_s=request.play_duration_s,
    )
    db.add(score)
    await db.flush()

    # Check personal best
    result = await db.execute(
        select(func.max(Score.score)).where(
            Score.player_id == player_id,
            Score.game_id == request.game_id,
            Score.id != score.id,
        )
    )
    prev_best = result.scalar_one_or_none()
    is_personal_best = prev_best is None or request.score > prev_best

    await db.commit()
    return ScoreSubmitResponse(score_id=score.id, is_personal_best=is_personal_best)


async def get_leaderboard(db: AsyncSession, game_id: int) -> list[LeaderboardEntry]:
    # Personal bests per player for this game, top 10
    subq = (
        select(
            Score.player_id,
            func.max(Score.score).label("best_score"),
        )
        .where(Score.game_id == game_id)
        .group_by(Score.player_id)
        .subquery()
    )

    result = await db.execute(
        select(
            Player.display_name,
            subq.c.best_score,
            func.max(Score.submitted_at).label("submitted_at"),
        )
        .join(subq, Player.id == subq.c.player_id)
        .join(
            Score,
            (Score.player_id == subq.c.player_id)
            & (Score.game_id == game_id)
            & (Score.score == subq.c.best_score),
        )
        .group_by(Player.display_name, subq.c.best_score)
        .order_by(subq.c.best_score.desc())
        .limit(10)
    )

    return [
        LeaderboardEntry(
            display_name=row.display_name,
            score=row.best_score,
            submitted_at=row.submitted_at,
        )
        for row in result.all()
    ]


async def get_aggregate_leaderboard(db: AsyncSession) -> list[AggregateEntry]:
    # Sum of personal bests across all games per player
    personal_bests = (
        select(
            Score.player_id,
            Score.game_id,
            func.max(Score.score).label("best_score"),
        )
        .group_by(Score.player_id, Score.game_id)
        .subquery()
    )

    completions_count = (
        select(
            Completion.player_id,
            func.count().label("games_completed"),
        )
        .group_by(Completion.player_id)
        .subquery()
    )

    result = await db.execute(
        select(
            Player.display_name,
            func.coalesce(func.sum(personal_bests.c.best_score), 0).label("total_score"),
            func.coalesce(completions_count.c.games_completed, 0).label("games_completed"),
        )
        .outerjoin(personal_bests, Player.id == personal_bests.c.player_id)
        .outerjoin(completions_count, Player.id == completions_count.c.player_id)
        .group_by(Player.id, Player.display_name, completions_count.c.games_completed)
        .order_by(func.sum(personal_bests.c.best_score).desc().nulls_last())
        .limit(10)
    )

    return [
        AggregateEntry(
            display_name=row.display_name,
            total_score=row.total_score,
            games_completed=row.games_completed,
        )
        for row in result.all()
    ]
