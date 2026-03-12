from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.completion import Completion
from app.models.player import Player
from app.models.score import Score
from app.schemas.admin import (
    AnalyticsResponse,
    GameAnalytics,
    PlayerWithStats,
)
from app.schemas.auth import PlayerResponse

TOTAL_GAMES = 7


async def get_analytics(db: AsyncSession) -> AnalyticsResponse:
    total_players_result = await db.execute(select(func.count()).select_from(Player))
    total_players = total_players_result.scalar_one()

    total_scores_result = await db.execute(select(func.count()).select_from(Score))
    total_scores = total_scores_result.scalar_one()

    games: list[GameAnalytics] = []
    for game_id in range(1, TOTAL_GAMES + 1):
        result = await db.execute(
            select(
                func.count().label("play_count"),
                func.count(func.distinct(Score.player_id)).label("unique_players"),
                func.coalesce(func.min(Score.score), 0).label("score_min"),
                func.coalesce(func.avg(Score.score), 0.0).label("score_avg"),
                func.coalesce(func.max(Score.score), 0).label("score_max"),
            ).where(Score.game_id == game_id)
        )
        row = result.one()

        # Completion rate
        completions_result = await db.execute(
            select(func.count()).select_from(Completion).where(Completion.game_id == game_id)
        )
        completions_count = completions_result.scalar_one()
        completion_rate = (
            completions_count / total_players if total_players > 0 else 0.0
        )

        games.append(
            GameAnalytics(
                game_id=game_id,
                play_count=row.play_count,
                unique_players=row.unique_players,
                score_min=row.score_min,
                score_avg=float(row.score_avg),
                score_max=row.score_max,
                completion_rate=round(completion_rate, 4),
            )
        )

    return AnalyticsResponse(
        games=games,
        total_players=total_players,
        total_scores=total_scores,
    )


async def get_all_players(db: AsyncSession) -> list[PlayerWithStats]:
    # Get all players with their total score and games completed
    total_score_subq = (
        select(
            Score.player_id,
            func.coalesce(func.sum(Score.score), 0).label("total_score"),
        )
        .group_by(Score.player_id)
        .subquery()
    )

    completions_subq = (
        select(
            Completion.player_id,
            func.count().label("games_completed"),
        )
        .group_by(Completion.player_id)
        .subquery()
    )

    last_active_subq = (
        select(
            Score.player_id,
            func.max(Score.submitted_at).label("last_active"),
        )
        .group_by(Score.player_id)
        .subquery()
    )

    result = await db.execute(
        select(
            Player,
            func.coalesce(total_score_subq.c.total_score, 0).label("total_score"),
            func.coalesce(completions_subq.c.games_completed, 0).label("games_completed"),
            last_active_subq.c.last_active,
        )
        .outerjoin(total_score_subq, Player.id == total_score_subq.c.player_id)
        .outerjoin(completions_subq, Player.id == completions_subq.c.player_id)
        .outerjoin(last_active_subq, Player.id == last_active_subq.c.player_id)
        .order_by(Player.created_at.desc())
    )

    return [
        PlayerWithStats(
            player=PlayerResponse.model_validate(row.Player),
            total_score=row.total_score,
            games_completed=row.games_completed,
            last_active=row.last_active,
        )
        for row in result.all()
    ]
