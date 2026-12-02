
import hashlib

from collections import OrderedDict
from threading import RLock

import numpy as np


class EmbeddingCache:

    def __init__(self, max_size):

        if max_size < 1:

            raise ValueError(
                "Cache size must be positive"
            )

        self.max_size = max_size

        self.entries = OrderedDict()

        self.lock = RLock()

        self.hits = 0
        self.misses = 0
        self.evictions = 0


    def get_or_compute(self, key, compute):

        with self.lock:

            if key in self.entries:

                self.hits += 1

                self.entries.move_to_end(key)

                return self.entries[key]

            self.misses += 1

            vector = np.array(
                compute(),
                dtype=np.float32,
                order="C",
                copy=True
            )

            if vector.ndim != 2:

                raise ValueError(
                    "Expected a two-dimensional embedding"
                )

            if not np.isfinite(vector).all():

                raise ValueError(
                    "Embedding contains invalid values"
                )

            vector.setflags(write=False)

            self.entries[key] = vector

            while len(self.entries) > self.max_size:

                self.entries.popitem(last=False)

                self.evictions += 1

            return vector


    def clear(self):

        with self.lock:

            self.entries.clear()

            self.hits = 0
            self.misses = 0
            self.evictions = 0


    def stats(self):

        with self.lock:

            total = self.hits + self.misses

            return {
                "size": len(self.entries),

                "max_size": self.max_size,

                "hits": self.hits,

                "misses": self.misses,

                "evictions": self.evictions,

                "hit_rate": round(
                    self.hits / total * 100,
                    2
                ) if total else 0,

                "embedding_memory_bytes": sum(
                    vector.nbytes
                    for vector in self.entries.values()
                )
            }


def image_cache_key(image):

    rgb = image.convert("RGB")

    digest = hashlib.sha256()

    digest.update(
        f"{rgb.width}x{rgb.height}:RGB:".encode()
    )

    digest.update(rgb.tobytes())

    return digest.hexdigest()


text_cache = EmbeddingCache(
    max_size=512
)

image_cache = EmbeddingCache(
    max_size=128
)


def get_embedding_cache_stats():

    return {
        "text": text_cache.stats(),
        "image": image_cache.stats()
    }


def clear_embedding_caches():

    text_cache.clear()

    image_cache.clear()
