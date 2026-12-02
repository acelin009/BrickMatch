
import pandas as pd
import numpy as np

from scipy.sparse import load_npz
from sklearn.metrics.pairwise import cosine_similarity


class LegoRecommender:

    def __init__(self):

        self.df = pd.read_csv(
            "data/processed/lego_cleaned.csv"
        )

        self.features = load_npz(
            "models/feature_matrix.npz"
        )

        self.id_to_index = {
            set_num: idx
            for idx, set_num in enumerate(self.df["set_num"])
        }

    def search(self, query):

        results = self.df[
            self.df["name"].str.contains(
                query,
                case=False,
                regex=False,
                na=False
            )
        ]

        return results[
            ["set_num", "name", "theme_name", "num_parts"]
        ]

    def recommend(self, set_num, top_n=10):

        if set_num not in self.id_to_index:
            raise ValueError("LEGO set not found.")

        idx = self.id_to_index[set_num]

        scores = cosine_similarity(
            self.features[idx],
            self.features
        ).flatten()

        scores[idx] = -np.inf

        indices = np.argsort(scores)[::-1][:top_n]

        recommendations = self.df.iloc[indices].copy()

        recommendations["similarity"] = scores[indices]

        return recommendations[
            [
                "set_num",
                "name",
                "theme_name",
                "year",
                "num_parts",
                "img_url",
                "similarity"
            ]
        ]
