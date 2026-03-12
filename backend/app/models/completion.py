from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, SmallInteger, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Completion(Base):
    __tablename__ = "completions"
    __table_args__ = (
        CheckConstraint("game_id BETWEEN 1 AND 7", name="ck_completions_game_id"),
    )

    player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id"), primary_key=True, nullable=False
    )
    game_id: Mapped[int] = mapped_column(SmallInteger, primary_key=True, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    player: Mapped["Player"] = relationship("Player", back_populates="completions")  # noqa: F821
