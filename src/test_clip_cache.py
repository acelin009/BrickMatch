
import unittest

import numpy as np

from PIL import Image
from unittest.mock import patch

from src.clip_cache import (
    EmbeddingCache,
    image_cache_key,
    clear_embedding_caches,
    get_embedding_cache_stats
)

from src.search_engine import (
    encode_text,
    encode_image,
    load_visual_catalog,
    find_similar,
    keyword_search
)


class TestClipCache(unittest.TestCase):

    def setUp(self):

        clear_embedding_caches()

        self.vector = np.ones(
            (1, 512),
            dtype=np.float32
        )

        self.vector /= np.linalg.norm(
            self.vector
        )


    def test_text_cache_hit(self):

        with patch(
            "src.search_engine._compute_text_embedding",
            return_value=self.vector
        ) as compute:

            first = encode_text("Formula 1")

            second = encode_text("Formula 1")

            np.testing.assert_array_equal(
                first,
                second
            )

            self.assertEqual(
                compute.call_count,
                1
            )


    def test_distinct_text_queries(self):

        with patch(
            "src.search_engine._compute_text_embedding",
            return_value=self.vector
        ) as compute:

            encode_text("Ferrari")

            encode_text("McLaren")

            self.assertEqual(
                compute.call_count,
                2
            )


    def test_image_cache_hit(self):

        image = Image.new(
            "RGB",
            (224, 224),
            "red"
        )

        with patch(
            "src.search_engine._compute_image_embedding",
            return_value=self.vector
        ) as compute:

            first = encode_image(image)

            second = encode_image(
                image.copy()
            )

            np.testing.assert_array_equal(
                first,
                second
            )

            self.assertEqual(
                compute.call_count,
                1
            )


    def test_distinct_image_hashes(self):

        red = Image.new(
            "RGB",
            (224, 224),
            "red"
        )

        blue = Image.new(
            "RGB",
            (224, 224),
            "blue"
        )

        self.assertNotEqual(
            image_cache_key(red),
            image_cache_key(blue)
        )


    def test_image_dimensions_in_hash(self):

        first = Image.new(
            "RGB",
            (10, 20),
            "white"
        )

        second = Image.new(
            "RGB",
            (20, 10),
            "white"
        )

        self.assertNotEqual(
            image_cache_key(first),
            image_cache_key(second)
        )


    def test_lru_eviction(self):

        cache = EmbeddingCache(
            max_size=2
        )

        cache.get_or_compute(
            "first",
            lambda: self.vector
        )

        cache.get_or_compute(
            "second",
            lambda: self.vector
        )

        cache.get_or_compute(
            "first",
            lambda: self.vector
        )

        cache.get_or_compute(
            "third",
            lambda: self.vector
        )

        self.assertIn(
            "first",
            cache.entries
        )

        self.assertNotIn(
            "second",
            cache.entries
        )

        self.assertEqual(
            cache.stats()["evictions"],
            1
        )


    def test_read_only_embeddings(self):

        cache = EmbeddingCache(
            max_size=2
        )

        vector = cache.get_or_compute(
            "test",
            lambda: self.vector
        )

        self.assertFalse(
            vector.flags.writeable
        )


    def test_cache_statistics(self):

        with patch(
            "src.search_engine._compute_text_embedding",
            return_value=self.vector
        ):

            encode_text("Ferrari")

            encode_text("Ferrari")

        stats = get_embedding_cache_stats()

        self.assertEqual(
            stats["text"]["hits"],
            1
        )

        self.assertEqual(
            stats["text"]["misses"],
            1
        )

        self.assertEqual(
            stats["text"]["hit_rate"],
            50.0
        )


    def test_catalogue_alignment(self):

        df, embeddings, index = (
            load_visual_catalog()
        )

        self.assertEqual(
            len(df),
            len(embeddings)
        )

        self.assertEqual(
            len(df),
            index.ntotal
        )

        self.assertEqual(
            embeddings.shape[1],
            index.d
        )


    def test_similar_search_excludes_source(self):

        df, _, _ = load_visual_catalog()

        set_num = str(
            df.iloc[0]["set_num"]
        )

        results = find_similar(
            set_num,
            limit=10
        )

        self.assertEqual(
            len(results),
            10
        )

        self.assertNotIn(
            set_num,
            [
                item["set_num"]
                for item in results
            ]
        )


    def test_keyword_search(self):

        results = keyword_search(
            "Ferrari",
            limit=10
        )

        self.assertGreater(
            len(results),
            0
        )

        self.assertLessEqual(
            len(results),
            10
        )

        self.assertIn(
            "image_url",
            results[0]
        )


    def test_empty_text_rejected(self):

        with self.assertRaises(ValueError):

            encode_text("   ")


if __name__ == "__main__":

    unittest.main(verbosity=2)
