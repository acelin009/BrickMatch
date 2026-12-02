
import numpy as np

from functools import lru_cache
from sklearn.decomposition import PCA


@lru_cache(maxsize=1)
def get_pca_embeddings():

    embeddings = np.load(
        "models/clip_embeddings.npy"
    )

    pca = PCA(
        n_components=2,
        random_state=42
    )

    coordinates = pca.fit_transform(embeddings)

    return coordinates, pca.explained_variance_ratio_


def generate_analytics(engine):

    liked_indices = [
        idx for idx, label in engine.feedback.items()
        if label == 1
    ]

    disliked_indices = [
        idx for idx, label in engine.feedback.items()
        if label == 0
    ]

    liked_df = engine.df.iloc[liked_indices]

    likes = len(liked_indices)
    dislikes = len(disliked_indices)
    total = likes + dislikes

    # Favorite themes

    theme_counts = (
        liked_df["theme_name"]
        .value_counts()
        .head(10)
    )

    favorite_themes = [
        {
            "theme": str(theme),
            "likes": int(count)
        }
        for theme, count in theme_counts.items()
    ]

    # Release year preferences

    year_counts = (
        liked_df.groupby("year")
        .size()
        .sort_index()
    )

    year_preferences = [
        {
            "year": int(year),
            "likes": int(count)
        }
        for year, count in year_counts.items()
    ]

    # Piece count preferences

    piece_ranges = [
        ("0-99", 0, 99),
        ("100-499", 100, 499),
        ("500-999", 500, 999),
        ("1000-1999", 1000, 1999),
        ("2000-2999", 2000, 2999),
        ("3000+", 3000, float("inf"))
    ]

    piece_preferences = []

    for label, low, high in piece_ranges:

        count = liked_df[
            (liked_df["num_parts"] >= low) &
            (liked_df["num_parts"] <= high)
        ].shape[0]

        piece_preferences.append({
            "range": label,
            "likes": int(count)
        })

    # PCA embedding visualization

    coordinates, variance = get_pca_embeddings()

    embedding_points = []

    for idx in engine.valid_indices:

        idx = int(idx)

        feedback = engine.feedback.get(idx)

        if feedback == 1:
            status = "Liked"

        elif feedback == 0:
            status = "Disliked"

        else:
            status = "Unrated"

        embedding_points.append({
            "x": float(coordinates[idx, 0]),
            "y": float(coordinates[idx, 1]),
            "name": str(engine.df.iloc[idx]["name"]),
            "theme": str(
                engine.df.iloc[idx]["theme_name"]
            ),
            "status": status
        })

    return {

        "total_feedback": total,

        "likes": likes,

        "dislikes": dislikes,

        "acceptance_rate": round(
            likes / total * 100, 2
        ) if total else 0,

        "average_pieces": round(
            float(liked_df["num_parts"].mean())
        ) if likes else 0,

        "favorite_theme": (
            favorite_themes[0]["theme"]
            if favorite_themes
            else "Not enough data"
        ),

        "favorite_themes": favorite_themes,

        "year_preferences": year_preferences,

        "piece_preferences": piece_preferences,

        "embedding_points": embedding_points,

        "explained_variance": round(
            float(variance.sum()) * 100, 2
        ),

        "model_trained": engine.model is not None

    }
