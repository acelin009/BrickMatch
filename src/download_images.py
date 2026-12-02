
import pandas as pd
import requests
import time

from pathlib import Path
from PIL import Image
from io import BytesIO
from tqdm import tqdm

IMAGE_DIR = Path("data/images")
IMAGE_DIR.mkdir(parents=True, exist_ok=True)

df = pd.read_csv("data/processed/lego_cleaned.csv")

# Select modern, substantial LEGO sets
df = df[
    (df["year"] >= 2010) &
    (df["num_parts"] >= 100) &
    (df["img_url"].notna()) &
    (df["img_url"] != "")
]

# Start with 1000 sets
df = df.sample(
    n=min(1000, len(df)),
    random_state=42
).reset_index(drop=True)

successful = []

session = requests.Session()

for _, row in tqdm(
    df.iterrows(),
    total=len(df),
    desc="Downloading LEGO images"
):

    image_path = IMAGE_DIR / f"{row['set_num']}.jpg"

    try:

        if not image_path.exists():

            response = session.get(
                row["img_url"],
                timeout=20
            )

            response.raise_for_status()

            image = Image.open(
                BytesIO(response.content)
            ).convert("RGB")

            image.thumbnail((512, 512))
            image.save(image_path, "JPEG")

            time.sleep(0.2)

        record = row.to_dict()
        record["image_path"] = str(image_path)

        successful.append(record)

    except Exception as e:
        tqdm.write(f"Skipped {row['set_num']}: {e}")

result = pd.DataFrame(successful)

result.to_csv(
    "data/processed/lego_images.csv",
    index=False
)

print("\nDownloaded images:", len(result))
print("Image dataset saved successfully!")
