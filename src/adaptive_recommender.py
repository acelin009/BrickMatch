
import numpy as np
import pandas as pd
import faiss
from src.ml_resources import get_ml_resources
from sklearn.linear_model import LogisticRegression


class AdaptiveRecommender:

    def __init__(self, exploration_rate=0.2):

        if not 0 <= exploration_rate <= 1:
            raise ValueError(
                "Exploration rate must be between 0 and 1."
            )

        # Shared machine learning resources
        resources = get_ml_resources()

        self.df = resources.df
        self.embeddings = resources.embeddings
        self.index = resources.index
        self.valid_indices = resources.valid_indices
        self.id_to_index = resources.id_to_index

        # Independent user-specific state
        self.feedback = {}
        self.seen = set()
        self.model = None
        self.exploration_rate = exploration_rate


    def add_feedback(self, set_num, liked):

        if set_num not in self.id_to_index:
            raise ValueError("Unknown LEGO set.")

        idx = self.id_to_index[set_num]

        self.feedback[idx] = int(liked)
        self.seen.add(idx)

        self.train()

    def train(self):

        self.model = None

        # Logistic regression requires both classes
        if len(set(self.feedback.values())) < 2:
            return

        indices = list(self.feedback.keys())

        X = self.embeddings[indices]

        y = np.array([
            self.feedback[i] for i in indices
        ])

        self.model = LogisticRegression(
            max_iter=1000,
            C=10.0,
            class_weight="balanced",
            random_state=42
        )

        self.model.fit(X, y)

    def get_unseen(self):

        return np.array([
            i for i in self.valid_indices
            if i not in self.seen
        ], dtype=int)

    def recommend(self, top_k=10):

        unseen = self.get_unseen()

        if len(unseen) == 0:
            return []

        top_k = min(top_k, len(unseen))

        if self.model is not None:

            scores = self.model.predict_proba(
                self.embeddings[unseen]
            )[:, 1]

            strategy = "Logistic Regression"

        elif self.feedback:

            liked = [
                i for i, label in self.feedback.items()
                if label == 1
            ]

            disliked = [
                i for i, label in self.feedback.items()
                if label == 0
            ]

            preference = np.zeros(
                self.embeddings.shape[1],
                dtype="float32"
            )

            if liked:
                preference += self.embeddings[
                    liked
                ].mean(axis=0)

            if disliked:
                preference -= self.embeddings[
                    disliked
                ].mean(axis=0)

            norm = np.linalg.norm(preference)

            if norm > 0:
                preference /= norm

            scores = (
                self.embeddings[unseen] @ preference
            )

            strategy = "CLIP Similarity"

        else:

            scores = np.random.random(len(unseen))

            strategy = "Random Exploration"

        ranked = np.argsort(scores)[::-1][:top_k]

        results = []

        for position in ranked:

            idx = unseen[position]

            item = self.df.iloc[idx].to_dict()

            item["score"] = float(scores[position])
            item["strategy"] = strategy

            results.append(item)

        return results

    def next_set(self):

        unseen = self.get_unseen()

        if len(unseen) == 0:
            return None

        # Occasionally explore new interests
        if (
            not self.feedback
            or np.random.random() < self.exploration_rate
        ):

            idx = int(np.random.choice(unseen))

            item = self.df.iloc[idx].to_dict()

            item["score"] = None
            item["strategy"] = "Exploration"

        else:

            item = self.recommend(top_k=1)[0]

        # Do not mark the set as seen here.
        # Only mark it after receiving actual feedback.

        return item

    def get_stats(self):

        likes = sum(self.feedback.values())

        dislikes = len(self.feedback) - likes

        return {
            "likes": likes,
            "dislikes": dislikes,
            "total_feedback": len(self.feedback),
            "remaining_sets": len(self.get_unseen()),
            "model_trained": self.model is not None
        }

    def reset(self):

        self.feedback.clear()
        self.seen.clear()
        self.model = None
