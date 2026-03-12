from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, SmallInteger, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Score(Base):
    __tablename__ = "scores"
    __table_args__ = (
        CheckConstraint("game_id BETWEEN 1 AND 7", name="ck_scores_game_id"),
        CheckConstraint("score >= 0", name="ck_scores_score_positive"),
        CheckConstraint("play_duration_s > 0", name="ck_scores_duration_positive"),
        Index("idx_scores_leaderboard", "game_id", "score", postgresql_using="btree"),
        Index(
            "idx_scores_personal_best",
            "player_id",
            "game_id",
            "score",
            postgresql_using="btree",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), nullable=False)
    game_id: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    level_reached: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    play_duration_s: Mapped[int] = mapped_column(Integer, nullable=False)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    player: Mapped["Player"] = relationship("Player", back_populates="scores")  # noqa: F821
