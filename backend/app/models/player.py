from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Player(Base):
    __tablename__ = "players"

    id: Mapped[int] = mapped_column(primary_key=True)
    display_name: Mapped[str] = mapped_column(String(32))
    invite_code_used: Mapped[str] = mapped_column(
        ForeignKey("invite_codes.code"), nullable=False
    )
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    invite_code: Mapped["InviteCode"] = relationship(  # noqa: F821
        "InviteCode", foreign_keys=[invite_code_used], back_populates="players"
    )
    created_codes: Mapped[list["InviteCode"]] = relationship(  # noqa: F821
        "InviteCode", foreign_keys="InviteCode.created_by", back_populates="creator"
    )
    scores: Mapped[list["Score"]] = relationship("Score", back_populates="player")  # noqa: F821
    completions: Mapped[list["Completion"]] = relationship(  # noqa: F821
        "Completion", back_populates="player"
    )
