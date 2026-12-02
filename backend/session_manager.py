
import time
import logging

from uuid import uuid4
from threading import RLock
from collections import OrderedDict
from dataclasses import dataclass

from src.adaptive_recommender import AdaptiveRecommender

from backend.crud import (
    save_session,
    session_exists,
    load_feedback,
    remove_session
)


logger = logging.getLogger(__name__)


@dataclass
class CachedSession:

    engine: AdaptiveRecommender

    created_at: float

    last_access: float


class SessionManager:

    def __init__(
        self,
        max_sessions=100,
        ttl_seconds=1800
    ):

        if max_sessions < 1:
            raise ValueError(
                "max_sessions must be at least 1"
            )

        if ttl_seconds <= 0:
            raise ValueError(
                "ttl_seconds must be positive"
            )

        self.max_sessions = max_sessions
        self.ttl_seconds = ttl_seconds

        self.sessions = OrderedDict()

        self.lock = RLock()

        self.hits = 0
        self.misses = 0
        self.evictions = 0
        self.expirations = 0
        self.restorations = 0


    def _cleanup_expired(self):

        now = time.monotonic()

        expired = [

            session_id

            for session_id, entry in self.sessions.items()

            if now - entry.last_access >= self.ttl_seconds

        ]

        for session_id in expired:

            self.sessions.pop(session_id, None)

            self.expirations += 1

        return len(expired)


    def cleanup_expired(self):

        with self.lock:

            return self._cleanup_expired()


    def _cache_session(self, session_id, engine):

        now = time.monotonic()

        self.sessions[session_id] = CachedSession(

            engine=engine,

            created_at=now,

            last_access=now

        )

        self.sessions.move_to_end(session_id)

        while len(self.sessions) > self.max_sessions:

            self.sessions.popitem(last=False)

            self.evictions += 1


    def create_session(self):

        with self.lock:

            self._cleanup_expired()

            session_id = str(uuid4())

            engine = AdaptiveRecommender(
                exploration_rate=0.2
            )

            save_session(session_id)

            self._cache_session(
                session_id,
                engine
            )

            logger.info("Created recommendation session")

            return session_id


    def get_session(self, session_id):

        with self.lock:

            self._cleanup_expired()

            # Cache hit

            entry = self.sessions.get(session_id)

            if entry is not None:

                self.hits += 1

                entry.last_access = time.monotonic()

                self.sessions.move_to_end(session_id)

                return entry.engine


            # Cache miss

            self.misses += 1

            if not session_exists(session_id):

                return None


            # Restore persistent feedback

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


            # Train once after loading all feedback

            engine.train()

            self._cache_session(
                session_id,
                engine
            )

            self.restorations += 1

            logger.info("Restored recommendation session")

            return engine


    def delete_session(self, session_id):

        with self.lock:

            deleted = remove_session(session_id)

            self.sessions.pop(session_id, None)

            return deleted


    def clear_cache(self):

        # Memory only. Does not delete PostgreSQL data.

        with self.lock:

            count = len(self.sessions)

            self.sessions.clear()

            return count


    def get_cache_stats(self):

        with self.lock:

            self._cleanup_expired()

            total_requests = self.hits + self.misses

            hit_rate = (

                self.hits / total_requests * 100

                if total_requests else 0

            )

            return {

                "cached_sessions": len(self.sessions),

                "max_sessions": self.max_sessions,

                "ttl_seconds": self.ttl_seconds,

                "cache_hits": self.hits,

                "cache_misses": self.misses,

                "cache_hit_rate": round(hit_rate, 2),

                "evictions": self.evictions,

                "expirations": self.expirations,

                "restorations": self.restorations

            }


session_manager = SessionManager(

    max_sessions=100,

    ttl_seconds=1800

)
