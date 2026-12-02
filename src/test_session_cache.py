
import unittest

from unittest.mock import patch

from backend.session_manager import SessionManager


class TestSessionCache(unittest.TestCase):

    def setUp(self):

        self.database = {}

        self.manager = SessionManager(

            max_sessions=2,

            ttl_seconds=30

        )

        self.patchers = [

            patch(
                "backend.session_manager.save_session",
                side_effect=self.save_session
            ),

            patch(
                "backend.session_manager.session_exists",
                side_effect=self.session_exists
            ),

            patch(
                "backend.session_manager.load_feedback",
                side_effect=self.load_feedback
            ),

            patch(
                "backend.session_manager.remove_session",
                side_effect=self.remove_session
            )

        ]

        for patcher in self.patchers:

            patcher.start()

            self.addCleanup(patcher.stop)


    # Simulated database operations

    def save_session(self, session_id):

        self.database[session_id] = []


    def session_exists(self, session_id):

        return session_id in self.database


    def load_feedback(self, session_id):

        return self.database.get(
            session_id,
            []
        )


    def remove_session(self, session_id):

        if session_id not in self.database:

            return False

        del self.database[session_id]

        return True


    def test_cache_hit(self):

        session_id = self.manager.create_session()

        first = self.manager.get_session(session_id)

        second = self.manager.get_session(session_id)

        self.assertIs(first, second)

        stats = self.manager.get_cache_stats()

        self.assertEqual(
            stats["cache_hits"],
            2
        )


    def test_lru_eviction(self):

        first = self.manager.create_session()

        second = self.manager.create_session()

        # Make first the most recently used session.

        self.manager.get_session(first)

        third = self.manager.create_session()

        self.assertIn(
            first,
            self.manager.sessions
        )

        self.assertIn(
            third,
            self.manager.sessions
        )

        self.assertNotIn(
            second,
            self.manager.sessions
        )

        # Eviction must not delete persistent data.

        self.assertIn(
            second,
            self.database
        )

        self.assertEqual(
            self.manager.evictions,
            1
        )


    def test_session_expiration(self):

        session_id = self.manager.create_session()

        entry = self.manager.sessions[session_id]

        # Simulate an inactive session.

        entry.last_access -= 31

        removed = self.manager.cleanup_expired()

        self.assertEqual(removed, 1)

        self.assertNotIn(
            session_id,
            self.manager.sessions
        )

        self.assertIn(
            session_id,
            self.database
        )


    def test_session_restoration(self):

        session_id = self.manager.create_session()

        original = self.manager.get_session(
            session_id
        )

        first_idx = int(
            original.valid_indices[0]
        )

        second_idx = int(
            original.valid_indices[1]
        )

        first_set = str(
            original.df.iloc[first_idx]["set_num"]
        )

        second_set = str(
            original.df.iloc[second_idx]["set_num"]
        )

        # Simulate persistent feedback.

        self.database[session_id] = [

            {
                "set_num": first_set,
                "liked": True
            },

            {
                "set_num": second_set,
                "liked": False
            }

        ]

        self.manager.clear_cache()

        restored = self.manager.get_session(
            session_id
        )

        self.assertIsNot(
            original,
            restored
        )

        self.assertEqual(
            len(restored.feedback),
            2
        )

        self.assertEqual(
            restored.feedback[first_idx],
            1
        )

        self.assertEqual(
            restored.feedback[second_idx],
            0
        )

        self.assertIsNotNone(
            restored.model
        )

        self.assertEqual(
            self.manager.restorations,
            1
        )


    def test_unknown_session(self):

        engine = self.manager.get_session(
            "unknown-session"
        )

        self.assertIsNone(engine)


    def test_delete_session(self):

        session_id = self.manager.create_session()

        deleted = self.manager.delete_session(
            session_id
        )

        self.assertTrue(deleted)

        self.assertNotIn(
            session_id,
            self.manager.sessions
        )

        self.assertNotIn(
            session_id,
            self.database
        )


    def test_independent_preferences(self):

        first = self.manager.create_session()

        second = self.manager.create_session()

        engine_a = self.manager.get_session(first)

        engine_b = self.manager.get_session(second)

        self.assertIs(
            engine_a.embeddings,
            engine_b.embeddings
        )

        self.assertIsNot(
            engine_a.feedback,
            engine_b.feedback
        )

        idx = int(engine_a.valid_indices[0])

        set_num = str(
            engine_a.df.iloc[idx]["set_num"]
        )

        engine_a.add_feedback(
            set_num,
            True
        )

        self.assertEqual(
            len(engine_a.feedback),
            1
        )

        self.assertEqual(
            len(engine_b.feedback),
            0
        )


    def test_clear_cache_preserves_database(self):

        first = self.manager.create_session()

        second = self.manager.create_session()

        removed = self.manager.clear_cache()

        self.assertEqual(removed, 2)

        self.assertEqual(
            len(self.manager.sessions),
            0
        )

        self.assertIn(first, self.database)

        self.assertIn(second, self.database)


if __name__ == "__main__":

    unittest.main(verbosity=2)
