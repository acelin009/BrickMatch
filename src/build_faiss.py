
import faiss
import numpy as np

embeddings = np.load(
    "models/clip_embeddings.npy"
).astype("float32")

embeddings = np.ascontiguousarray(embeddings)

dimension = embeddings.shape[1]

# Inner product equals cosine similarity
# for normalized vectors
index = faiss.IndexFlatIP(dimension)

index.add(embeddings)

faiss.write_index(
    index,
    "models/lego_faiss.index"
)

print("FAISS index created!")
print("Embedding dimensions:", dimension)
print("Indexed LEGO sets:", index.ntotal)
