
import pandas as pd
from pathlib import Path

# Load datasets
sets = pd.read_csv("data/raw/sets.csv.gz")
themes = pd.read_csv("data/raw/themes.csv.gz")

# Rename theme columns
themes = themes.rename(columns={
    "id": "theme_id",
    "name": "theme_name"
})

# Merge datasets
df = sets.merge(
    themes[["theme_id", "theme_name", "parent_id"]],
    on="theme_id",
    how="left"
)

print("Original dataset:", df.shape)

# Remove duplicate sets
df = df.drop_duplicates(subset="set_num")

# Handle missing values
df = df.dropna(subset=["name", "year", "num_parts"])
df["theme_name"] = df["theme_name"].fillna("Unknown")
df["img_url"] = df["img_url"].fillna("")

# Remove sets without pieces
df = df[df["num_parts"] > 0]

# Create complexity feature
df["complexity"] = pd.cut(
    df["num_parts"],
    bins=[0, 100, 500, 1000, 3000, float("inf")],
    labels=[
        "Beginner",
        "Easy",
        "Intermediate",
        "Advanced",
        "Expert"
    ]
)

df = df.reset_index(drop=True)

# Save cleaned dataset
Path("data/processed").mkdir(parents=True, exist_ok=True)

df.to_csv("data/processed/lego_cleaned.csv", index=False)

print("Cleaned dataset:", df.shape)
print(df.head())
print("\nDataset saved successfully!")