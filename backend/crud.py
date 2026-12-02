
from backend.database import SessionLocal
from backend.models import UserSession, Feedback
from sqlalchemy.dialects.postgresql import insert
from backend.models import SavedSet

def save_session(session_id):

    with SessionLocal() as db:

        db.add(UserSession(
            session_id=session_id
        ))

        db.commit()


def session_exists(session_id):

    with SessionLocal() as db:

        return db.get(
            UserSession,
            session_id
        ) is not None


def save_feedback(session_id, set_num, liked):

    with SessionLocal() as db:

        statement = insert(Feedback).values(
            session_id=session_id,
            set_num=set_num,
            liked=liked
        )

        statement = statement.on_conflict_do_update(
            constraint="unique_session_feedback",
            set_={"liked": liked}
        )

        db.execute(statement)
        db.commit()


def load_feedback(session_id):

    with SessionLocal() as db:

        records = db.query(Feedback).filter(
            Feedback.session_id == session_id
        ).all()

        return [
            {
                "set_num": record.set_num,
                "liked": record.liked
            }
            for record in records
        ]


def clear_feedback(session_id):

    with SessionLocal() as db:

        db.query(Feedback).filter(
            Feedback.session_id == session_id
        ).delete()

        db.commit()


def remove_session(session_id):

    with SessionLocal() as db:

        session = db.get(
            UserSession,
            session_id
        )

        if session is None:
            return False

        db.delete(session)
        db.commit()

        return True



def save_lego_set(session_id, set_num):

    with SessionLocal() as db:

        statement = insert(SavedSet).values(
            session_id=session_id,
            set_num=set_num
        )

        statement = statement.on_conflict_do_nothing(
            constraint="unique_saved_set"
        )

        db.execute(statement)
        db.commit()


def unsave_lego_set(session_id, set_num):

    with SessionLocal() as db:

        db.query(SavedSet).filter(
            SavedSet.session_id == session_id,
            SavedSet.set_num == set_num
        ).delete()

        db.commit()


def get_saved_set_numbers(session_id):

    with SessionLocal() as db:

        records = db.query(SavedSet).filter(
            SavedSet.session_id == session_id
        ).all()

        return [
            record.set_num
            for record in records
        ]
