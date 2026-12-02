
import time
import numpy as np
import pandas as pd

from pathlib import Path
from scipy.sparse import load_npz
from sqlalchemy import text

from sklearn.model_selection import StratifiedShuffleSplit
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, ndcg_score
from sklearn.preprocessing import normalize

from backend.database import engine


OUTPUT_DIR = Path("reports/evaluation")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42
N_SPLITS = 10


# 1. Load real user feedback

with engine.connect() as connection:

    feedback = pd.read_sql(
        text("""
            SELECT session_id, set_num, liked
            FROM feedback
        """),
        connection
    )


# 2. Load CLIP features

catalog = pd.read_csv(
    "data/processed/clip_catalog.csv"
)

clip_features = np.load(
    "models/clip_embeddings.npy"
)

clip_features = normalize(clip_features)

clip_mapping = {
    set_num: idx
    for idx, set_num in enumerate(catalog["set_num"])
}


# 3. Load traditional metadata features

metadata_catalog = pd.read_csv(
    "data/processed/lego_cleaned.csv"
)

metadata_features = load_npz(
    "models/feature_matrix.npz"
)

metadata_features = normalize(metadata_features)

metadata_mapping = {
    set_num: idx
    for idx, set_num in enumerate(
        metadata_catalog["set_num"]
    )
}


# 4. Keep feedback available in both models

feedback = feedback[
    feedback["set_num"].isin(clip_mapping) &
    feedback["set_num"].isin(metadata_mapping)
].copy()

feedback["liked"] = feedback["liked"].astype(int)

print("Available feedback:", len(feedback))


# 5. Ranking evaluation metrics

def ranking_metrics(y_true, scores, k):

    k = min(k, len(y_true))

    ranked = np.argsort(-scores, kind="stable")[:k]

    relevant = y_true[ranked].sum()

    precision = relevant / k

    recall = relevant / max(y_true.sum(), 1)

    ndcg = ndcg_score(
        [y_true],
        [scores],
        k=k
    )

    return precision, recall, ndcg


# 6. Similarity-based preference scoring

def similarity_scores(X_train, y_train, X_test):

    positive = np.asarray(
        X_train[y_train == 1].mean(axis=0)
    ).ravel()

    negative = np.asarray(
        X_train[y_train == 0].mean(axis=0)
    ).ravel()

    preference = positive - negative

    norm = np.linalg.norm(preference)

    if norm > 0:
        preference /= norm

    return np.asarray(
        X_test @ preference
    ).ravel()


# 7. Evaluate each user's preferences

results = []

for session_id, user_data in feedback.groupby(
    "session_id"
):

    user_data = user_data.reset_index(drop=True)

    labels = user_data["liked"].to_numpy()

    counts = user_data["liked"].value_counts()

    if len(counts) < 2 or counts.min() < 10:

        print("Skipping session: insufficient feedback")

        continue

    clip_indices = [
        clip_mapping[s]
        for s in user_data["set_num"]
    ]

    metadata_indices = [
        metadata_mapping[s]
        for s in user_data["set_num"]
    ]

    X_clip = clip_features[clip_indices]

    X_metadata = metadata_features[metadata_indices]

    splitter = StratifiedShuffleSplit(
        n_splits=N_SPLITS,
        test_size=0.2,
        random_state=RANDOM_STATE
    )

    for fold, (train_idx, test_idx) in enumerate(
        splitter.split(X_clip, labels)
    ):

        y_train = labels[train_idx]
        y_test = labels[test_idx]

        rng = np.random.default_rng(
            RANDOM_STATE + fold
        )

        model = LogisticRegression(
            max_iter=1000,
            C=10.0,
            class_weight="balanced",
            random_state=42
        )

        train_start = time.perf_counter()

        model.fit(
            X_clip[train_idx],
            y_train
        )

        training_ms = (
            time.perf_counter() - train_start
        ) * 1000

        predictors = {
            "Random": lambda: rng.random(
                len(test_idx)
            ),

            "Metadata": lambda: similarity_scores(
                X_metadata[train_idx],
                y_train,
                X_metadata[test_idx]
            ),

            "CLIP": lambda: similarity_scores(
                X_clip[train_idx],
                y_train,
                X_clip[test_idx]
            ),

            "CLIP + Logistic Regression":
                lambda: model.predict_proba(
                    X_clip[test_idx]
                )[:, 1]
        }

        for name, predictor in predictors.items():

            start = time.perf_counter()

            scores = predictor()

            latency = (
                time.perf_counter() - start
            ) * 1000

            auc = roc_auc_score(
                y_test,
                scores
            )

            p5, r5, n5 = ranking_metrics(
                y_test, scores, 5
            )

            p10, r10, n10 = ranking_metrics(
                y_test, scores, 10
            )

            results.append({
                "session_id": session_id,
                "fold": fold + 1,
                "model": name,
                "test_size": len(test_idx),
                "roc_auc": auc,
                "precision_at_5": p5,
                "recall_at_5": r5,
                "ndcg_at_5": n5,
                "precision_at_10": p10,
                "recall_at_10": r10,
                "ndcg_at_10": n10,
                "scoring_latency_ms": latency,
                "lr_training_ms": (
                    training_ms
                    if name == "CLIP + Logistic Regression"
                    else 0
                )
            })


# 8. Save results

if not results:

    print(
        "Not enough feedback. "
        "Collect more likes and dislikes."
    )

    raise SystemExit(1)


results_df = pd.DataFrame(results)

# Do not publish private session identifiers
public_results = results_df.drop(
    columns=["session_id"]
)

public_results.to_csv(
    OUTPUT_DIR / "evaluation_results.csv",
    index=False
)

summary = (
    results_df
    .drop(columns=["session_id", "fold"])
    .groupby("model")
    .mean(numeric_only=True)
    .round(4)
)

summary.to_csv(
    OUTPUT_DIR / "model_comparison.csv"
)

print("\n===== MODEL COMPARISON =====")

print(summary.to_string())

print("\nEvaluation completed successfully!")
