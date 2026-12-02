
import pandas as pd
import numpy as np
import joblib

from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import OneHotEncoder, StandardScaler, normalize
from scipy.sparse import hstack, csr_matrix, save_npz

print("Loading dataset...")

df = pd.read_csv("data/processed/lego_cleaned.csv")

# 1. Text features
print("Extracting text features...")

tfidf = TfidfVectorizer(
    stop_words="english",
    max_features=5000,
    ngram_range=(1, 2)
)

text_features = tfidf.fit_transform(df["name"])

# 2. Categorical features
print("Encoding themes...")

encoder = OneHotEncoder(handle_unknown="ignore")

theme_features = encoder.fit_transform(
    df[["theme_name"]]
)

# 3. Numerical features
print("Scaling numerical features...")

numerical_data = pd.DataFrame({
    "year": df["year"],
    "num_parts": np.log1p(df["num_parts"])
})

scaler = StandardScaler()

numerical_features = scaler.fit_transform(
    numerical_data
)

numerical_features = csr_matrix(numerical_features)

# 4. Combine weighted features
print("Combining features...")

feature_matrix = hstack([
    text_features * 1.0,
    theme_features * 2.0,
    numerical_features * 0.5
]).tocsr()

feature_matrix = normalize(feature_matrix)

# 5. Save trained components
Path("models").mkdir(exist_ok=True)

save_npz(
    "models/feature_matrix.npz",
    feature_matrix
)

joblib.dump(tfidf, "models/tfidf.pkl")
joblib.dump(encoder, "models/encoder.pkl")
joblib.dump(scaler, "models/scaler.pkl")

print("\n===== MODEL SUMMARY =====")
print("Total LEGO sets:", len(df))
print("Text features:", text_features.shape)
print("Theme features:", theme_features.shape)
print("Numerical features:", numerical_features.shape)
print("Combined matrix:", feature_matrix.shape)

print("\nModel created successfully!")