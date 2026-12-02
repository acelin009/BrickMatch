
import faiss
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from PIL import Image

df = pd.read_csv(
    "data/processed/clip_catalog.csv"
)

embeddings = np.load(
    "models/clip_embeddings.npy"
)

index = faiss.read_index(
    "models/lego_faiss.index"
)


def recommend(set_num, top_k=5):

    matches = df.index[
        df["set_num"] == set_num
    ].tolist()

    if not matches:
        raise ValueError("Set not found.")

    idx = matches[0]

    query = embeddings[idx].reshape(1, -1)

    scores, indices = index.search(
        query.astype("float32"),
        min(top_k + 1, index.ntotal)
    )

    results = []

    for score, i in zip(scores[0], indices[0]):

        if i == idx or i < 0:
            continue

        row = df.iloc[i].to_dict()
        row["similarity"] = float(score)

        results.append(row)

    return results[:top_k]


query = input("Search LEGO set: ")

matches = df[
    df["name"].str.contains(
        query,
        case=False,
        regex=False,
        na=False
    )
]

if matches.empty:

    print("No matching sets found.")

else:

    print(
        matches[
            ["set_num", "name"]
        ].head(15).to_string(index=False)
    )

    set_num = input("Enter set number: ").strip()

    results = recommend(set_num)

    selected = df[
        df["set_num"] == set_num
    ].iloc[0]

    fig, axes = plt.subplots(
        1, len(results) + 1,
        figsize=(18, 5)
    )

    axes = np.atleast_1d(axes)

    axes[0].imshow(
        Image.open(selected["image_path"])
    )

    axes[0].set_title(
        "SELECTED\n" + selected["name"],
        fontsize=9
    )

    axes[0].axis("off")

    for ax, result in zip(axes[1:], results):

        ax.imshow(
            Image.open(result["image_path"])
        )

        ax.set_title(
            f"{result['name'][:25]}\n"
            f"Score: {result['similarity']:.3f}",
            fontsize=9
        )

        ax.axis("off")

    plt.tight_layout()
    plt.show()