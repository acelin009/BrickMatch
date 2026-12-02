
import torch
import pandas as pd
import numpy as np

from PIL import Image
from tqdm import tqdm
from pathlib import Path
from transformers import CLIPModel, CLIPProcessor

MODEL_NAME = "openai/clip-vit-base-patch32"

device = "cuda" if torch.cuda.is_available() else "cpu"

print("Using device:", device)
print("Loading CLIP model...")

model = CLIPModel.from_pretrained(
    MODEL_NAME
).to(device)

processor = CLIPProcessor.from_pretrained(
    MODEL_NAME
)

model.eval()

df = pd.read_csv(
    "data/processed/lego_images.csv"
)

embeddings = []
valid_indices = []

BATCH_SIZE = 16

for start in tqdm(
    range(0, len(df), BATCH_SIZE),
    desc="Generating CLIP embeddings"
):

    batch = df.iloc[start:start + BATCH_SIZE]

    images = []
    indices = []

    for idx, row in batch.iterrows():

        try:
            with Image.open(row["image_path"]) as image:
                images.append(image.convert("RGB"))

            indices.append(idx)

        except Exception as e:
            print("Skipped:", row["set_num"], e)

    if not images:
        continue

    inputs = processor(
        images=images,
        return_tensors="pt"
    ).to(device)

    with torch.inference_mode():

        features = model.get_image_features(**inputs)

        # Compatibility with newer Transformers versions
        if not isinstance(features, torch.Tensor):
            features = features.pooler_output

        # L2 normalization
        features = torch.nn.functional.normalize(
            features,
            p=2,
            dim=-1
        )

    embeddings.append(
        features.cpu().numpy()
    )

    valid_indices.extend(indices)

if not embeddings:
    raise RuntimeError("No embeddings were generated.")

embeddings = np.vstack(embeddings).astype("float32")

Path("models").mkdir(exist_ok=True)

np.save(
    "models/clip_embeddings.npy",
    embeddings
)

df.iloc[valid_indices].reset_index(drop=True).to_csv(
    "data/processed/clip_catalog.csv",
    index=False
)

print("\n===== CLIP MODEL SUMMARY =====")
print("Images processed:", len(embeddings))
print("Embedding dimensions:", embeddings.shape[1])
print("Embedding matrix:", embeddings.shape)
print("Embeddings saved successfully!")