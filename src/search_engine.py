
import re
import faiss
import torch
import numpy as np
import pandas as pd
from PIL import Image
from functools import lru_cache
from transformers import CLIPModel, CLIPProcessor


MODEL_NAME = "openai/clip-vit-base-patch32"


@lru_cache(maxsize=1)
def load_catalog():

    df = pd.read_csv(
        "data/processed/lego_cleaned.csv"
    ).fillna("")

    return df


@lru_cache(maxsize=1)
def load_visual_catalog():

    df = pd.read_csv(
        "data/processed/clip_catalog.csv"
    ).fillna("")

    embeddings = np.load(
        "models/clip_embeddings.npy"
    ).astype("float32")

    index = faiss.read_index(
        "models/lego_faiss.index"
    )

    return df, embeddings, index


@lru_cache(maxsize=1)
def load_clip():

    device = (
        "cuda"
        if torch.cuda.is_available()
        else "cpu"
    )

    model = CLIPModel.from_pretrained(
        MODEL_NAME
    ).to(device)

    processor = CLIPProcessor.from_pretrained(
        MODEL_NAME
    )

    model.eval()

    return model, processor, device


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


def keyword_search(
    query,
    theme=None,
    min_year=None,
    max_year=None,
    min_parts=None,
    max_parts=None,
    limit=30
):

    df = load_catalog().copy()

    df = df[eligible_sets(df)]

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
    numbers = df["set_num"].astype(str).str.lower()
    themes = df["theme_name"].str.lower()

    searchable = names + " " + numbers + " " + themes

    scores = np.zeros(len(df), dtype=float)

    # Exact name match
    scores += (names == query).to_numpy() * 100

    # Exact set number match
    scores += (numbers == query).to_numpy() * 150

    # Set number without suffix
    scores += (
        numbers.str.split("-").str[0] == query
    ).to_numpy() * 120

    # Full phrase match
    scores += names.str.contains(
        query,
        regex=False
    ).to_numpy() * 50

    # Individual word matches
    words = re.findall(r"\w+", query)

    for word in words:

        scores += searchable.str.contains(
            rf"\b{re.escape(word)}\b",
            regex=True
        ).to_numpy() * 10

    df["search_score"] = scores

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


def semantic_search(query, limit=20):

    df, embeddings, index = load_visual_catalog()

    model, processor, device = load_clip()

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

        if not isinstance(features, torch.Tensor):
            features = features.pooler_output

        features = torch.nn.functional.normalize(
            features,
            p=2,
            dim=-1
        )

    vector = np.ascontiguousarray(
        features.cpu().numpy(),
        dtype="float32"
    )

    scores, indices = index.search(
        vector,
        index.ntotal
    )

    valid = eligible_sets(df).to_numpy()

    results = []

    for score, idx in zip(
        scores[0],
        indices[0]
    ):

        if idx < 0 or not valid[idx]:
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


def find_similar(set_num, limit=10):

    df, embeddings, index = load_visual_catalog()

    matches = df.index[
        df["set_num"] == set_num
    ].tolist()

    if not matches:
        return []

    idx = matches[0]

    vector = np.ascontiguousarray(
        embeddings[idx].reshape(1, -1),
        dtype="float32"
    )

    scores, indices = index.search(
        vector,
        index.ntotal
    )

    valid = eligible_sets(df).to_numpy()

    results = []

    for score, i in zip(
        scores[0],
        indices[0]
    ):

        if i < 0 or i == idx or not valid[i]:
            continue

        results.append(
            format_result(
                df.iloc[i],
                float(score)
            )
        )

        if len(results) >= limit:
            break

    return results


def get_themes():

    df = load_catalog()

    df = df[eligible_sets(df)]

    return sorted(
        df["theme_name"].unique().tolist()
    )


def image_search(image: Image.Image, limit=20):

    # Load existing catalogue and FAISS index
    df, embeddings, index = load_visual_catalog()

    # Load the same CLIP model
    model, processor, device = load_clip()

    image = image.convert("RGB")

    # Prepare image for CLIP
    inputs = processor(
        images=image,
        return_tensors="pt"
    ).to(device)

    # Generate image embedding
    with torch.inference_mode():

        vision_outputs = model.vision_model(
            pixel_values=inputs["pixel_values"]
        )

        features = model.visual_projection(
            vision_outputs.pooler_output
        )

        features = torch.nn.functional.normalize(
            features,
            p=2,
            dim=-1
        )

    vector = np.ascontiguousarray(
        features.cpu().numpy(),
        dtype="float32"
    )

    if vector.shape[1] != index.d:

        raise ValueError(
            "Image embedding dimension mismatch"
        )

    # Search existing FAISS index
    scores, indices = index.search(
        vector,
        index.ntotal
    )

    # Exclude unwanted LEGO categories
    valid = eligible_sets(df).to_numpy()

    results = []

    for score, idx in zip(
        scores[0],
        indices[0]
    ):

        if idx < 0 or not valid[idx]:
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
