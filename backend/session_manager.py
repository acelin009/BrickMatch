
from uuid import uuid4

from src.adaptive_recommender import AdaptiveRecommender

from backend.crud import (
    save_session,
    session_exists,
    load_feedback,
    remove_session
)


class SessionManager:

    def __init__(self):

        self.sessions = {}

    def create_session(self):

        session_id = str(uuid4())

        engine = AdaptiveRecommender(
            exploration_rate=0.2
        )

        save_session(session_id)

        self.sessions[session_id] = engine

        return session_id

    def get_session(self, session_id):

        if session_id in self.sessions:
            return self.sessions[session_id]

        if not session_exists(session_id):
            return None

        engine = AdaptiveRecommender(
            exploration_rate=0.2
        )

        records = load_feedback(session_id)

        for record in records:

            idx = engine.id_to_index.get(
                record["set_num"]
            )

            if idx is not None:

                engine.feedback[idx] = int(
                    record["liked"]
                )

                engine.seen.add(idx)

        engine.train()

        self.sessions[session_id] = engine

        return engine

    def delete_session(self, session_id):

        deleted = remove_session(session_id)

        self.sessions.pop(session_id, None)

        return deleted


session_manager = SessionManager()
