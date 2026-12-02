<div align="center">
  <img src="docs/assets/screenshots/showcase.png" alt="BrickMatch application showcase" width="100%" />
  <h1>BrickMatch</h1>
  <p><strong>Build. Discover. Match.</strong></p>
  <p>Discover your next great LEGO build with multimodal AI that learns what you love.</p>

  ![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
  ![CLIP](https://img.shields.io/badge/CLIP-ViT--B%2F32-FFCF00?labelColor=111111)
  ![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?logo=pytorch&logoColor=white)
  ![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
  ![React](https://img.shields.io/badge/React-20232A?logo=react)
  ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

  [Features](#features) · [Architecture](#architecture) · [Machine learning](#machine-learning) · [Results](#model-evaluation) · [Performance](#performance-engineering) · [Setup](#getting-started)
</div>

## From browsing to discovering

Finding a LEGO set should be about what inspires you, not just what you know to search for. BrickMatch combines visual understanding, natural-language retrieval and interactive preference learning to make discovery personal. Like or dislike a build, describe an idea, or upload a photograph: the application uses a shared visual embedding space and an adaptive classifier to help you find your next build.

Built as an independent, end-to-end machine learning portfolio project, BrickMatch connects offline data preparation, computer vision, vector retrieval, online personalization, persistent storage and an interactive React interface.

| Visual catalogue | Embedding space | Search modes | Passing checks |
| :---: | :---: | :---: | :---: |
| **1,178 sets** | **512 dimensions** | **3** | **30** |

<img src="docs/assets/screenshots/home.png" alt="BrickMatch homepage featuring a Ferrari helmet" width="100%" />

## Features

| Discover | Explore |
| :---: | :---: |
| <img src="docs/assets/screenshots/discover.png" alt="Personalized recommendation card" width="100%" /> | <img src="docs/assets/screenshots/explore.png" alt="Catalogue and multimodal search interface" width="100%" /> |
| Swipe or use buttons and keyboard controls to teach the recommendation model your preferences. | Search by name, set number or theme, describe a build in natural language, or upload an image. |
| **Collection** | **Insights** |
| <img src="docs/assets/screenshots/collection.png" alt="Saved and liked LEGO builds" width="100%" /> | <img src="docs/assets/screenshots/insights.png" alt="Personalized preference dashboard" width="100%" /> |
| Keep favorite builds, filter liked and saved sets, and restore preferences across restarts. | Understand your favorite themes, acceptance rate, preferred build sizes and model status. |

### Three ways to search

| Mode | Example | Method |
|---|---|---|
| Catalogue | `Oscar Piastri`, `42234-1` | Metadata relevance ranking and filters |
| AI semantic | `white Formula 1 race car` | CLIP text embedding → FAISS retrieval |
| Image | Photograph of a LEGO car | CLIP image embedding → FAISS retrieval |

Image uploads support JPEG, PNG and WebP, with a 10 MB size limit and image validation. Visually similar sets can also be retrieved directly from an indexed product. The full metadata catalogue is distinct from the 1,178-set visual index, of which 1,176 sets were eligible in the recorded benchmark.

## Architecture

```mermaid
flowchart TD
    UI[React / Vite frontend] --> API[FastAPI]
    API --> SEARCH[Multimodal search]
    API --> SESSION[Session manager / LRU cache]
    API --> ANALYTICS[Analytics / PCA]
    SEARCH --> CACHE[Text and image embedding caches]
    CACHE --> CLIP[CLIP encoder]
    SEARCH --> SHARED[Shared catalogue / embeddings / FAISS]
    SESSION --> LR[Personalized logistic regression]
    LR --> SHARED
    SESSION --> DB[(PostgreSQL)]
    API --> DB
    ANALYTICS --> SHARED
    ANALYTICS --> SESSION
```

The backend shares read-mostly ML resources within a process while maintaining separate feedback and classifier state for each session. PostgreSQL stores session records, feedback and saved sets. Inactive in-memory sessions can be evicted and restored from persistent feedback.

## Machine learning

### Offline catalogue preparation

```mermaid
flowchart LR
    A[LEGO metadata and images] --> B[Clean and align catalogue]
    B --> C[CLIP image encoder]
    C --> D[Normalized 512D embeddings]
    D --> E[FAISS index]
    B --> F[Product metadata]
```

BrickMatch uses `openai/clip-vit-base-patch32` to encode product images and natural-language queries into a common representation. Normalized embeddings allow visual and semantic similarity to be measured using vector similarity. The catalogue, embedding array and index must remain aligned by row. Incremental expansion adds new sets without requiring a full rebuild of existing embeddings.

### Online preference learning

```mermaid
flowchart LR
    A[Recommend a build] --> B[Like / dislike]
    B --> C[Persist feedback]
    C --> D{Both labels available?}
    D -->|No| E[CLIP preference similarity / exploration]
    D -->|Yes| F[Train logistic regression]
    E --> G[Rank unseen eligible sets]
    F --> G
    G --> A
```

The classifier estimates a preference score from the visual embedding of a candidate build. For embedding vector **x**, logistic regression models the positive class as `sigmoid(wᵀx + b)`. Exploration introduces alternative builds instead of always selecting the highest-scoring candidate. Rated sets are excluded from subsequent recommendations. Scores are ranking signals, not independently calibrated guarantees that a user will like a set.

### Explainable preference analytics

<img src="docs/assets/screenshots/analytics.png" alt="Theme, swipe, piece count and release year preference charts" width="100%" />

The Insights page summarizes recorded feedback and projects high-dimensional CLIP embeddings into two dimensions using PCA. The projection helps visualize preference patterns; it is not itself the recommendation algorithm and preserves only part of the original embedding information.

## Model evaluation

Four strategies were compared in a preliminary held-out feedback evaluation. Higher values are better for the metrics shown.

| Strategy | ROC-AUC | Precision@5 | Recall@5 | NDCG@5 | NDCG@10 |
|---|---:|---:|---:|---:|---:|
| Random | 0.4467 | 0.34 | 0.5667 | 0.4773 | 0.6805 |
| Metadata | 0.6267 | 0.42 | 0.7000 | 0.6377 | 0.7798 |
| CLIP | 0.7733 | **0.52** | **0.8667** | 0.8106 | 0.8726 |
| CLIP + logistic regression | **0.7800** | 0.50 | 0.8333 | **0.8233** | **0.9009** |

The adaptive model achieved the highest observed ROC-AUC and NDCG, while CLIP alone led Precision@5 and Recall@5. Precision@10 was 0.375 and Recall@10 was 1.0 for all strategies. With a reported test size of approximately eight candidates per split, top-10 metrics have limited discriminatory power. These results are preliminary, not statistically conclusive evidence of generalization.

## Performance engineering

BrickMatch was optimized using before-and-after local benchmarks rather than assumed speedups.

| Optimization | Before | After | Reduction |
|---|---:|---:|---:|
| Additional memory, 20 engines | 103.457 MiB | 6.273 MiB | **93.94%** |
| Average engine initialization | 12.438 ms | 0.390 ms | **96.86%** |
| Warm engine initialization | 12.254 ms | 0.003 ms | 99.98% |
| Session retrieval vs restoration | 5.903245 ms | 0.004723 ms | 99.92% |
| Repeated semantic search | 24.859255 ms | 0.706385 ms | **97.16%** |
| Repeated image search | 58.716205 ms | 0.997220 ms | **98.30%** |
| Similar-set retrieval | 2.864320 ms | 0.619055 ms | 78.39% |
| Keyword search | 73.882385 ms | 63.195025 ms | 14.47% |
| PostgreSQL feedback retrieval | 4.214168 ms | 2.188004 ms | 48.08% |
| PostgreSQL saved-set retrieval | 4.492062 ms | 1.256284 ms | 72.03% |

<img src="docs/assets/performance.png" alt="Measured local latency reductions for selected BrickMatch operations" width="100%" />

**Engineering decisions:** shared catalogue and FAISS resources reduced 20 copies to one; bounded session caching avoids unnecessary model restoration; SHA-256 image keys and bounded embedding caches avoid repeated CLIP inference; selective SQL column retrieval reduces ORM overhead. Existing composite unique indexes support session-based queries without redundant indexes.

**Benchmark conditions:** resource measurements used 20 engines; session retrieval used 100 iterations and 20 simulated feedback records with a mocked database; search measurements used 20 repeated iterations on CPU; PostgreSQL measurements used 100 iterations per operation with 500 synthetic feedback and saved-set records. Cache-hit improvements are not cold-inference improvements or end-to-end HTTP speedups. Additional memory is not total process memory. See [benchmark reports](reports/benchmarks/) for recorded measurements.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Framer Motion, Lucide React, Recharts, Axios |
| API | Python, FastAPI, Uvicorn, Pydantic |
| ML | OpenAI CLIP, Hugging Face Transformers, PyTorch, scikit-learn, FAISS |
| Data | NumPy, pandas, Pillow, PostgreSQL, SQLAlchemy, psycopg2 |
| Evaluation | unittest, Locust, psutil, Matplotlib |

## Repository structure

```text
BrickMatch/
├── backend/                 # API, database, CRUD, session lifecycle
├── frontend/                # React application
├── src/                     # ML, search, analytics, tests and benchmarks
├── tests/                   # Locust workload and runner
├── reports/                 # Evaluation and performance reports
├── docs/assets/             # Screenshots and documentation visuals
├── data/                    # Local catalogue and images (not bundled)
├── models/                  # Local embeddings and FAISS index (not bundled)
└── requirements.txt
```

## Getting started

The application was developed on Windows with Python 3.12, Node.js and PostgreSQL. CPU inference is supported. Run commands from the repository root unless indicated otherwise.

```powershell
git clone https://github.com/acelin009/BrickMatch.git
cd BrickMatch
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd frontend
npm ci
cd ..
```

Create a PostgreSQL database named `brickmatch` using pgAdmin or SQL (`CREATE DATABASE brickmatch;`). Create a root `.env` file with your own credentials:

```dotenv
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:5432/brickmatch
```

URL-encode special characters in the password. Never commit this file. Initialize the tables:

```powershell
python -m backend.init_db
python -m backend.test_db
```

### Required local data and model artifacts

Cloning alone is not sufficient. The application expects these aligned local artifacts:

```text
data/processed/lego_cleaned.csv
data/processed/clip_catalog.csv
data/images/
models/clip_embeddings.npy
models/lego_faiss.index
```

Use the repository's data preparation and indexing pipeline or obtain the matching artifacts from the project author. The incremental expansion script `src/expand_clip_catalog.py` extends an existing index; it is not a substitute for the initial build. A verified clean-clone artifact-generation walkthrough is not yet documented. CLIP weights are obtained through Hugging Face when needed.

### Run locally

Terminal 1 (backend, from the root):

```powershell
.\venv\Scripts\Activate.ps1
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --workers 1
```

Terminal 2 (frontend):

```powershell
cd frontend
npm run dev
```

Open [BrickMatch](http://localhost:5173) or [Swagger API documentation](http://127.0.0.1:8000/docs). Keep both terminals running. These are local URLs, not a public deployment.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/session` | Create a session |
| GET | `/recommend/{session_id}` | Get a recommendation |
| POST | `/feedback` | Record a like or dislike |
| GET | `/search` | Catalogue search |
| GET | `/search/semantic` | Natural-language retrieval |
| POST | `/search/image` | Image retrieval |
| GET | `/similar/{set_num}` | Visually similar sets |
| GET | `/collection/{session_id}` | View collection |
| POST | `/collection/save` | Save a build |
| POST | `/collection/remove` | Remove a bookmark |
| GET | `/analytics/{session_id}` | Preference analytics |
| GET | `/top/{session_id}` | Top recommendations |

## Testing and reliability

```powershell
python -m src.test_clip_cache
python -m src.test_resource_sharing
python -m src.test_session_cache
```

Recorded results: 12 cache/search tests, 10 shared-resource checks and 8 session-cache tests passed. The cache tests include mocked inference and database operations; they do not establish complete integration coverage.

Initial Locust results (local mixed workload):

| Simulated users | Requests | Failures | Mean latency | P95 |
|---:|---:|---:|---:|---:|
| 1 | 17 | 0 | 26.77 ms | 96 ms |
| 5 | 136 | 0 | 29.74 ms | 120 ms |
| 10 | 167 | 30 | 455.62 ms | 2,100 ms |

The 10-user run encountered backend unavailability and connection-refused errors; the root cause remains unconfirmed. These are short local runs, not a production capacity certification. Reports and monitoring scripts are retained for reproducibility.

## Scope and future work

BrickMatch V1 is a personal-use and portfolio application. Its core discovery, search, persistence and analytics workflows are implemented. Public authentication, distributed session consistency, high-concurrency stability and cloud deployment are outside the current scope. Larger preference datasets and stronger held-out evaluation would help establish generalization. The visual index is a subset of the LEGO catalogue.

## Author and acknowledgements

**Acelin Nazareth** — [GitHub](https://github.com/acelin009)

Built as an applied data science and machine learning engineering project. Thanks to the LEGO fan community, Rebrickable for catalogue resources, and the open-source CLIP, FAISS, PyTorch, scikit-learn and FastAPI ecosystems.

BrickMatch is an independent fan-made project, not affiliated with or endorsed by the LEGO Group. LEGO trademarks and product imagery belong to their respective owners. Check applicable dataset and image usage terms before redistributing assets. No software license is asserted here; refer to the repository for any applicable license.
