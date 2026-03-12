from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, SmallInteger, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class InviteCode(Base):
    __tablename__ = "invite_codes"

    code: Mapped[str] = mapped_column(String(16), primary_key=True)
    created_by: Mapped[int | None] = mapped_column(
        ForeignKey("players.id", use_alter=True), nullable=True
    )
    max_uses: Mapped[int] = mapped_column(SmallInteger, default=5)
    current_uses: Mapped[int] = mapped_column(SmallInteger, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    creator: Mapped["Player | None"] = relationship(  # noqa: F821
        "Player", foreign_keys=[created_by], back_populates="created_codes"
    )
    players: Mapped[list["Player"]] = relationship(  # noqa: F821
        "Player", foreign_keys="Player.invite_code_used", back_populates="invite_code"
    )
