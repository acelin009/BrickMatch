
from sqlalchemy import (
    Column,
    String,
    Integer,
    Boolean,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func
)

from backend.database import Base


class UserSession(Base):

    __tablename__ = "user_sessions"

    session_id = Column(
        String(36),
        primary_key=True
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class Feedback(Base):

    __tablename__ = "feedback"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    session_id = Column(
        String(36),
        ForeignKey(
            "user_sessions.session_id",
            ondelete="CASCADE"
        ),
        nullable=False
    )

    set_num = Column(
        String(50),
        nullable=False
    )

    liked = Column(
        Boolean,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "set_num",
            name="unique_session_feedback"
        ),
    )


class SavedSet(Base):

    __tablename__ = "saved_sets"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    session_id = Column(
        String(36),
        ForeignKey(
            "user_sessions.session_id",
            ondelete="CASCADE"
        ),
        nullable=False
    )

    set_num = Column(
        String(50),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "set_num",
            name="unique_saved_set"
        ),
    )
