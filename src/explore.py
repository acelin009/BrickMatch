
import pandas as pd

sets = pd.read_csv("data/raw/sets.csv.gz")
themes = pd.read_csv("data/raw/themes.csv.gz")

print("\n===== LEGO SETS =====")
print(sets.head())

print("\n===== THEMES =====")
print(themes.head())

print("\n===== DATASET SIZE =====")
print("Total sets:", len(sets))
print("Total themes:", len(themes))

print("\n===== COLUMN NAMES =====")
print(sets.columns.tolist())

print("\n===== MISSING VALUES =====")
print(sets.isnull().sum())

print("\n===== DATA TYPES =====")
print(sets.dtypes)
