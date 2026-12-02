
import re
import faiss
import torch
import numpy as np
import pandas as pd

from PIL import Image
from functools import lru_cache
from threading import RLock

from transformers import (
    CLIPModel,
    CLIPProcessor
)

from src.clip_cache import (
    text_cache,
    image_cache,
    image_cache_key,
    get_embedding_cache_stats,
    clear_embedding_caches
)


MODEL_NAME = "openai/clip-vit-base-patch32"

_model_lock = RLock()

_inference_lock = RLock()


# ==========================================
# CATALOGUE LOADING
# ==========================================

def read_catalog(path):

    df = pd.read_csv(path)

    # Fill missing values only in text columns.
    # Avoid inserting strings into numeric columns.

    text_columns = [
        "set_num",
        "name",
        "theme_name",
        "img_url"
    ]

    for column in text_columns:

        if column in df.columns:

            df[column] = (
                df[column]
                .astype("string")
                .fillna("")
            )

    # Keep year and piece count numeric.

    for column in ["year", "num_parts"]:

        df[column] = pd.to_numeric(
            df[column],
            errors="raise"
        )

        if df[column].isna().any():

            raise ValueError(
                f"Missing numeric values in {column}: {path}"
            )

        df[column] = df[column].astype(int)

    return df


@lru_cache(maxsize=1)
def load_catalog():

    return read_catalog(
        "data/processed/lego_cleaned.csv"
    )


@lru_cache(maxsize=1)
def load_visual_catalog():

    df = read_catalog(
        "data/processed/clip_catalog.csv"
    )

    embeddings = np.load(
        "models/clip_embeddings.npy"
    ).astype("float32")

    index = faiss.read_index(
        "models/lego_faiss.index"
    )

    if not (
        len(df)
        == len(embeddings)
        == index.ntotal
    ):

        raise ValueError(
            "Visual catalogue size mismatch"
        )

    if embeddings.ndim != 2:

        raise ValueError(
            "Invalid embedding array dimensions"
        )

    if embeddings.shape[1] != index.d:

        raise ValueError(
            "FAISS embedding dimension mismatch"
        )

    return df, embeddings, index


# ==========================================
# CLIP MODEL
# ==========================================

@lru_cache(maxsize=1)
def _load_clip_cached():

    device = (
        "cuda"
        if torch.cuda.is_available()
        else "cpu"
    )

    print(f"Loading {MODEL_NAME} on {device}...")

    model = CLIPModel.from_pretrained(
        MODEL_NAME
    ).to(device)

    processor = CLIPProcessor.from_pretrained(
        MODEL_NAME
    )

    model.eval()

    return model, processor, device


def load_clip():

    # Protect the initial model load from
    # concurrent requests.

    with _model_lock:

        return _load_clip_cached()


# ==========================================
# ELIGIBLE LEGO SETS
# ==========================================

def eligible_sets(df):

    excluded_themes = [
        "Service Packs",
        "Supplemental",
        "Gear",
        "Accessories",
        "Replacement Parts",
        "Parts Packs",
        "Pick A Brick"
    ]

    excluded_keywords = (
        "Connector Pegs|Replacement Parts|"
        "Spare Parts|Parts Pack|Service Pack|"
        "Bulk Bricks"
    )

    return (
        ~df["theme_name"].isin(excluded_themes)
        &
        ~df["name"].str.contains(
            excluded_keywords,
            case=False,
            na=False
        )
    )


@lru_cache(maxsize=1)
def get_keyword_catalog():

    df = load_catalog()

    return df.loc[
        eligible_sets(df)
    ].copy()


@lru_cache(maxsize=1)
def get_visual_metadata():

    df, _, _ = load_visual_catalog()

    valid = eligible_sets(df).to_numpy(
        dtype=bool
    )

    valid.setflags(write=False)

    lookup = {
        str(set_num): idx
        for idx, set_num in enumerate(
            df["set_num"]
        )
    }

    excluded_count = int(
        len(valid) - valid.sum()
    )

    return valid, lookup, excluded_count


# ==========================================
# FORMAT SEARCH RESULTS
# ==========================================

def format_result(row, score=None):

    return {
        "set_num": str(row["set_num"]),

        "name": str(row["name"]),

        "theme": str(row["theme_name"]),

        "year": int(row["year"]),

        "num_parts": int(row["num_parts"]),

        "image_url": str(row["img_url"]),

        "score": score
    }


# ==========================================
# KEYWORD SEARCH
# ==========================================

def keyword_search(
    query,
    theme=None,
    min_year=None,
    max_year=None,
    min_parts=None,
    max_parts=None,
    limit=30
):

    limit = int(limit)

    if limit <= 0:

        return []

    df = get_keyword_catalog()

    query = query.strip().lower()

    if theme:

        df = df[
            df["theme_name"].str.lower()
            == theme.lower()
        ]

    if min_year is not None:

        df = df[df["year"] >= min_year]

    if max_year is not None:

        df = df[df["year"] <= max_year]

    if min_parts is not None:

        df = df[df["num_parts"] >= min_parts]

    if max_parts is not None:

        df = df[df["num_parts"] <= max_parts]

    if df.empty:

        return []

    if not query:

        df = df.sort_values(
            "year",
            ascending=False
        )

        return [
            format_result(row)
            for _, row in df.head(limit).iterrows()
        ]

    names = df["name"].str.lower()

    numbers = (
        df["set_num"]
        .astype(str)
        .str.lower()
    )

    themes = df["theme_name"].str.lower()

    searchable = (
        names + " " + numbers + " " + themes
    )

    scores = np.zeros(
        len(df),
        dtype=float
    )

    # Preserve original ranking weights.

    scores += (
        names == query
    ).to_numpy(dtype=bool) * 100

    scores += (
        numbers == query
    ).to_numpy(dtype=bool) * 150

    scores += (
        numbers.str.split("-").str[0] == query
    ).to_numpy(dtype=bool) * 120

    scores += names.str.contains(
        query,
        regex=False,
        na=False
    ).to_numpy(dtype=bool) * 50

    words = re.findall(
        r"\w+",
        query
    )

    for word in words:

        scores += searchable.str.contains(
            rf"\b{re.escape(word)}\b",
            regex=True,
            na=False
        ).to_numpy(dtype=bool) * 10

    # Do not modify the shared catalogue.

    df = df.assign(
        search_score=scores
    )

    df = df[df["search_score"] > 0]

    df = df.sort_values(
        ["search_score", "year"],
        ascending=[False, False]
    )

    return [
        format_result(
            row,
            float(row["search_score"])
        )
        for _, row in df.head(limit).iterrows()
    ]


# ==========================================
# TEXT EMBEDDING
# ==========================================

def _compute_text_embedding(query):

    model, processor, device = load_clip()

    with _inference_lock:

        inputs = processor(
            text=[f"a LEGO set of {query}"],
            return_tensors="pt",
            padding=True,
            truncation=True
        ).to(device)

        with torch.inference_mode():

            features = model.get_text_features(
                **inputs
            )

            if not isinstance(
                features,
                torch.Tensor
            ):

                features = features.pooler_output

            features = (
                torch.nn.functional.normalize(
                    features,
                    p=2,
                    dim=-1
                )
            )

        return np.ascontiguousarray(
            features.cpu().numpy(),
            dtype="float32"
        )


def encode_text(query):

    query = str(query)

    if not query.strip():

        raise ValueError(
            "Search query cannot be empty"
        )

    # Keep original query text to preserve
    # existing CLIP prompt behavior.

    return text_cache.get_or_compute(
        query,
        lambda: _compute_text_embedding(query)
    )


# ==========================================
# IMAGE EMBEDDING
# ==========================================

def _compute_image_embedding(image):

    model, processor, device = load_clip()

    with _inference_lock:

        inputs = processor(
            images=image,
            return_tensors="pt"
        ).to(device)

        with torch.inference_mode():

            vision_outputs = model.vision_model(
                pixel_values=inputs["pixel_values"]
            )

            features = model.visual_projection(
                vision_outputs.pooler_output
            )

            features = (
                torch.nn.functional.normalize(
                    features,
                    p=2,
                    dim=-1
                )
            )

        return np.ascontiguousarray(
            features.cpu().numpy(),
            dtype="float32"
        )


def encode_image(image: Image.Image):

    image = image.convert("RGB")

    key = image_cache_key(image)

    return image_cache.get_or_compute(
        key,
        lambda: _compute_image_embedding(image)
    )


# ==========================================
# SHARED FAISS SEARCH
# ==========================================

def search_vector(
    vector,
    limit=20,
    exclude_idx=None
):

    df, _, index = load_visual_catalog()

    valid, _, excluded_count = (
        get_visual_metadata()
    )

    limit = int(limit)

    if limit <= 0 or index.ntotal == 0:

        return []

    vector = np.ascontiguousarray(
        vector,
        dtype="float32"
    )

    if vector.shape != (1, index.d):

        raise ValueError(
            "Embedding dimension mismatch"
        )

    # Request enough candidates to compensate
    # for excluded sets and the source set.

    extra = excluded_count

    if exclude_idx is not None:

        extra += 1

    candidate_count = min(
        index.ntotal,
        limit + extra
    )

    scores, indices = index.search(
        vector,
        candidate_count
    )

    results = []

    for score, idx in zip(
        scores[0],
        indices[0]
    ):

        idx = int(idx)

        if idx < 0 or idx >= len(df):

            continue

        if not valid[idx]:

            continue

        if idx == exclude_idx:

            continue

        results.append(
            format_result(
                df.iloc[idx],
                float(score)
            )
        )

        if len(results) >= limit:

            break

    return results


# ==========================================
# SEMANTIC SEARCH
# ==========================================

def semantic_search(query, limit=20):

    vector = encode_text(query)

    return search_vector(
        vector,
        limit=limit
    )


# ==========================================
# VISUALLY SIMILAR SETS
# ==========================================

def find_similar(set_num, limit=10):

    _, embeddings, _ = load_visual_catalog()

    _, lookup, _ = get_visual_metadata()

    idx = lookup.get(str(set_num))

    if idx is None:

        return []

    vector = embeddings[idx].reshape(
        1, -1
    )

    return search_vector(
        vector,
        limit=limit,
        exclude_idx=idx
    )


# ==========================================
# IMAGE SEARCH
# ==========================================

def image_search(
    image: Image.Image,
    limit=20
):

    vector = encode_image(image)

    return search_vector(
        vector,
        limit=limit
    )


# ==========================================
# CATALOGUE THEMES
# ==========================================

def get_themes():

    df = get_keyword_catalog()

    return sorted(
        df["theme_name"].unique().tolist()
    )


# ==========================================
# CACHE MONITORING
# ==========================================

def get_search_cache_stats():

    return {
        "embeddings":
            get_embedding_cache_stats(),

        "model_loaded":
            _load_clip_cached.cache_info().currsize > 0,

        "visual_catalog_loaded":
            load_visual_catalog.cache_info().currsize > 0
    }
