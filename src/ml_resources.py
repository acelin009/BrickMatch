
import numpy as np

from threading import Lock
from dataclasses import dataclass

from src.search_engine import (
    load_visual_catalog,
    eligible_sets
)


@dataclass(frozen=True)
class MLResources:

    df: object

    embeddings: object

    index: object

    valid_indices: object

    id_to_index: object


_resources = None

_resource_lock = Lock()


def get_ml_resources():

    global _resources

    if _resources is not None:

        return _resources

    with _resource_lock:

        if _resources is not None:

            return _resources

        print("\nLoading shared ML resources...")

        # Reuse the existing search engine cache.
        # Avoid loading a second catalogue and index.

        df, embeddings, index = load_visual_catalog()

        if not (
            len(df)
            == len(embeddings)
            == index.ntotal
        ):

            raise ValueError(
                "Catalogue, embeddings and FAISS index "
                "contain different numbers of sets."
            )

        if embeddings.ndim != 2:

            raise ValueError(
                "Expected a two-dimensional embedding array."
            )

        if embeddings.shape[1] != index.d:

            raise ValueError(
                "Embedding and FAISS dimensions do not match."
            )

        valid_indices = np.flatnonzero(
            eligible_sets(df).to_numpy()
        )

        id_to_index = {

            str(set_num): idx

            for idx, set_num in enumerate(
                df["set_num"]
            )

        }

        if len(id_to_index) != len(df):

            raise ValueError(
                "Duplicate LEGO set numbers in visual catalogue."
            )

        # Prevent accidental modifications to shared arrays.

        embeddings.setflags(write=False)

        valid_indices.setflags(write=False)

        from types import MappingProxyType

        _resources = MLResources(

            df=df,

            embeddings=embeddings,

            index=index,

            valid_indices=valid_indices,

            id_to_index=MappingProxyType(id_to_index)

        )

        print("Shared ML resources loaded!")

        print("Total catalogue:", len(df))

        print("Eligible sets:", len(valid_indices))

        print("Embedding dimensions:", embeddings.shape[1])

        print("FAISS index size:", index.ntotal)

        print(
            "Embedding memory:",
            round(embeddings.nbytes / (1024 ** 2), 2),
            "MB"
        )

        return _resources
