
from sqlalchemy import (
    select,
    delete
)

from sqlalchemy.dialects.postgresql import insert

from backend.database import SessionLocal

from backend.models import (
    UserSession,
    Feedback,
    SavedSet
)


# Create persistent session

def save_session(session_id):

    with SessionLocal.begin() as db:

        db.add(
            UserSession(
                session_id=session_id
            )
        )


# Check whether a session exists

def session_exists(session_id):

    with SessionLocal() as db:

        statement = select(
            UserSession.session_id
        ).where(
            UserSession.session_id == session_id
        )

        return (
            db.execute(statement).scalar_one_or_none()
            is not None
        )


# Insert or update user feedback

def save_feedback(session_id, set_num, liked):

    with SessionLocal.begin() as db:

        statement = insert(Feedback).values(

            session_id=session_id,

            set_num=set_num,

            liked=liked

        )

        statement = statement.on_conflict_do_update(

            constraint="unique_session_feedback",

            set_={
                "liked": liked
            }

        )

        db.execute(statement)


# Retrieve only required feedback columns

def load_feedback(session_id):

    with SessionLocal() as db:

        statement = select(

            Feedback.set_num,

            Feedback.liked

        ).where(

            Feedback.session_id == session_id

        )

        records = db.execute(
            statement
        ).mappings().all()

        return [
            dict(record)
            for record in records
        ]


# Clear learned feedback

def clear_feedback(session_id):

    with SessionLocal.begin() as db:

        statement = delete(
            Feedback
        ).where(

            Feedback.session_id == session_id

        )

        db.execute(statement)


# Delete session in a single statement

def remove_session(session_id):

    with SessionLocal.begin() as db:

        statement = delete(

            UserSession

        ).where(

            UserSession.session_id == session_id

        ).returning(

            UserSession.session_id

        )

        deleted = db.execute(
            statement
        ).scalar_one_or_none()

        return deleted is not None


# Save a LEGO set

def save_lego_set(session_id, set_num):

    with SessionLocal.begin() as db:

        statement = insert(SavedSet).values(

            session_id=session_id,

            set_num=set_num

        )

        statement = statement.on_conflict_do_nothing(

            constraint="unique_saved_set"

        )

        db.execute(statement)


# Remove a bookmark

def unsave_lego_set(session_id, set_num):

    with SessionLocal.begin() as db:

        statement = delete(

            SavedSet

        ).where(

            SavedSet.session_id == session_id,

            SavedSet.set_num == set_num

        )

        db.execute(statement)


# Retrieve only saved set numbers

def get_saved_set_numbers(session_id):

    with SessionLocal() as db:

        statement = select(

            SavedSet.set_num

        ).where(

            SavedSet.session_id == session_id

        )

        return list(

            db.execute(
                statement
            ).scalars().all()

        )
