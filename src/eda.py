
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path

df = pd.read_csv("data/processed/lego_cleaned.csv")

Path("reports/figures").mkdir(parents=True, exist_ok=True)

sns.set_theme(style="whitegrid")

# Basic statistics
print("\n===== DATASET SUMMARY =====")
print(df.describe())

print("\n===== TOP THEMES =====")
print(df["theme_name"].value_counts().head(15))

print("\n===== COMPLEXITY DISTRIBUTION =====")
print(df["complexity"].value_counts())

# Graph 1: LEGO sets released per year
plt.figure(figsize=(14, 6))
df.groupby("year").size().plot(color="royalblue")
plt.title("LEGO Sets Released per Year")
plt.xlabel("Year")
plt.ylabel("Number of Sets")
plt.tight_layout()
plt.savefig("reports/figures/sets_per_year.png")
plt.close()

# Graph 2: Most common themes
plt.figure(figsize=(12, 7))
df["theme_name"].value_counts().head(15).sort_values().plot(
    kind="barh", color="orange"
)
plt.title("Top 15 LEGO Themes")
plt.xlabel("Number of Sets")
plt.tight_layout()
plt.savefig("reports/figures/top_themes.png")
plt.close()

# Graph 3: Number of pieces
plt.figure(figsize=(12, 6))
sns.histplot(df["num_parts"], bins=50, log_scale=True)
plt.title("Distribution of LEGO Piece Counts")
plt.xlabel("Number of Pieces")
plt.tight_layout()
plt.savefig("reports/figures/piece_distribution.png")
plt.close()

# Graph 4: Complexity distribution
plt.figure(figsize=(10, 6))
order = [
    "Beginner", "Easy", "Intermediate",
    "Advanced", "Expert"
]

sns.countplot(data=df, x="complexity", order=order)
plt.title("LEGO Set Complexity Distribution")
plt.tight_layout()
plt.savefig("reports/figures/complexity.png")
plt.close()

# Graph 5: Average piece count over time
plt.figure(figsize=(14, 6))
df.groupby("year")["num_parts"].mean().plot(color="green")
plt.title("Average LEGO Piece Count over Time")
plt.xlabel("Year")
plt.ylabel("Average Pieces")
plt.tight_layout()
plt.savefig("reports/figures/average_pieces.png")
plt.close()

print("\nAll graphs saved in reports/figures/")
