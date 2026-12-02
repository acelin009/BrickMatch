
from pathlib import Path
from fastapi import UploadFile, File
from PIL import Image, ImageOps, UnidentifiedImageError
from io import BytesIO
from src.search_engine import image_search
import pandas as pd
from src.analytics import generate_analytics
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.crud import save_feedback, clear_feedback
from backend.schemas import (
    FeedbackRequest,
    SessionRequest
)
from src.search_engine import (
    keyword_search,
    semantic_search,
    find_similar,
    get_themes
)
from backend.session_manager import session_manager
from backend.schemas import SaveSetRequest

from backend.crud import (
    save_lego_set,
    unsave_lego_set,
    get_saved_set_numbers
)

from src.search_engine import (
    load_catalog,
    format_result
)

from backend.session_runtime import (
    lifespan,
    configure_session_runtime
)

app = FastAPI(
    title="BrickMatch API",
    description="AI-powered LEGO recommendation system",
    version="1.0.0",
    lifespan=lifespan
)

configure_session_runtime(app)

# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Serve downloaded LEGO images
app.mount(
    "/images",
    StaticFiles(directory="data/images"),
    name="images"
)


def get_engine(session_id):

    engine = session_manager.get_session(
        session_id
    )

    if engine is None:

        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return engine


def format_set(item):

    if item is None:
        return None

    return {
        "set_num": str(item["set_num"]),
        "name": str(item["name"]),
        "year": int(item["year"]),
        "num_parts": int(item["num_parts"]),
        "theme": str(item["theme_name"]),
        "image_url": (
            "/images/" +
            Path(item["image_path"]).name
        ),
        "score": item.get("score"),
        "strategy": item.get("strategy")
    }


@app.get("/")
def home():

    return {
        "message": "Welcome to BrickMatch API",
        "status": "running"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy"
    }


@app.post("/session")
def create_session():

    session_id = session_manager.create_session()

    return {
        "session_id": session_id,
        "message": "Session created successfully"
    }


@app.get("/recommend/{session_id}")
def recommend(session_id: str):

    engine = get_engine(session_id)

    item = engine.next_set()

    return {
        "recommendation": format_set(item),
        "stats": engine.get_stats()
    }



@app.post("/feedback")
def feedback(request: FeedbackRequest):

    engine = get_engine(request.session_id)

    idx = engine.id_to_index.get(request.set_num)

    if idx is None or idx not in engine.valid_indices:

        raise HTTPException(
            status_code=400,
            detail="Invalid LEGO set"
        )

    save_feedback(
        request.session_id,
        request.set_num,
        request.liked
    )

    engine.add_feedback(
        request.set_num,
        request.liked
    )

    next_item = engine.next_set()

    return {
        "message": "Feedback recorded",
        "recommendation": format_set(next_item),
        "stats": engine.get_stats()
    }

@app.get("/stats/{session_id}")
def stats(session_id: str):

    engine = get_engine(session_id)

    return engine.get_stats()


@app.get("/top/{session_id}")
def top_recommendations(
    session_id: str,
    limit: int = 10
):

    engine = get_engine(session_id)

    limit = max(1, min(limit, 50))

    recommendations = engine.recommend(
        top_k=limit
    )

    return {
        "recommendations": [
            format_set(item)
            for item in recommendations
        ]
    }


@app.get("/likes/{session_id}")
def liked_sets(session_id: str):

    engine = get_engine(session_id)

    liked_indices = [
        idx
        for idx, label in engine.feedback.items()
        if label == 1
    ]

    return {
        "liked_sets": [
            format_set(
                engine.df.iloc[idx].to_dict()
            )
            for idx in liked_indices
        ]
    }

@app.post("/reset")
def reset(request: SessionRequest):

    engine = get_engine(request.session_id)

    clear_feedback(request.session_id)

    engine.reset()

    return {
        "message": "Preferences reset",
        "stats": engine.get_stats()
    }

@app.delete("/session/{session_id}")
def delete_session(session_id: str):

    success = session_manager.delete_session(
        session_id
    )

    if not success:

        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return {
        "message": "Session deleted"
    }


@app.get("/analytics/{session_id}")
def analytics(session_id: str):

    engine = get_engine(session_id)

    return generate_analytics(engine)


@app.get("/search")
def search_sets(
    q: str = "",
    theme: str | None = None,
    min_year: int | None = None,
    max_year: int | None = None,
    min_parts: int | None = None,
    max_parts: int | None = None,
    limit: int = 30
):

    results = keyword_search(
        query=q,
        theme=theme,
        min_year=min_year,
        max_year=max_year,
        min_parts=min_parts,
        max_parts=max_parts,
        limit=max(1, min(limit, 100))
    )

    return {
        "query": q,
        "count": len(results),
        "results": results
    }


@app.get("/search/semantic")
def ai_search(
    q: str,
    limit: int = 20
):

    if not q.strip():

        raise HTTPException(
            status_code=400,
            detail="Search query cannot be empty"
        )

    results = semantic_search(
        query=q,
        limit=max(1, min(limit, 50))
    )

    return {
        "query": q,
        "count": len(results),
        "results": results
    }


@app.get("/similar/{set_num}")
def similar_sets(
    set_num: str,
    limit: int = 10
):

    results = find_similar(
        set_num,
        limit=max(1, min(limit, 30))
    )

    return {
        "set_num": set_num,
        "results": results
    }


@app.get("/themes")
def themes():

    return {
        "themes": get_themes()
    }


@app.post("/collection/save")
def save_set(request: SaveSetRequest):

    engine = get_engine(request.session_id)

    catalog = load_catalog()

    matches = catalog[
        catalog["set_num"] == request.set_num
    ]

    if matches.empty:

        raise HTTPException(
            status_code=404,
            detail="LEGO set not found"
        )

    save_lego_set(
        request.session_id,
        request.set_num
    )

    # Learn from saved sets if an embedding exists
    idx = engine.id_to_index.get(request.set_num)

    learned = False

    if idx is not None and idx in engine.valid_indices:

        save_feedback(
            request.session_id,
            request.set_num,
            True
        )

        engine.add_feedback(
            request.set_num,
            True
        )

        learned = True

    return {
        "message": "Set saved successfully",
        "learned": learned,
        "stats": engine.get_stats()
    }


@app.post("/collection/remove")
def remove_set(request: SaveSetRequest):

    get_engine(request.session_id)

    unsave_lego_set(
        request.session_id,
        request.set_num
    )

    return {
        "message": "Set removed from saved collection"
    }


@app.get("/collection/{session_id}")
def collection(session_id: str):

    engine = get_engine(session_id)

    saved_numbers = set(
        get_saved_set_numbers(session_id)
    )

    liked_numbers = {
        str(engine.df.iloc[idx]["set_num"])
        for idx, label in engine.feedback.items()
        if label == 1
    }

    # Combine saved sets and liked sets
    all_numbers = saved_numbers | liked_numbers

    catalog = load_catalog()

    matches = catalog[
        catalog["set_num"].isin(all_numbers)
    ]

    results = []

    for _, row in matches.iterrows():

        item = format_result(row)

        item["saved"] = (
            item["set_num"] in saved_numbers
        )

        item["liked"] = (
            item["set_num"] in liked_numbers
        )

        results.append(item)

    return {
        "count": len(results),
        "saved_numbers": sorted(saved_numbers),
        "collection": results
    }


@app.post("/search/image")
def search_by_image(
    file: UploadFile = File(...),
    limit: int = 20
):

    MAX_FILE_SIZE = 10 * 1024 * 1024
    MAX_PIXELS = 25_000_000

    allowed_types = {
        "image/jpeg",
        "image/png",
        "image/webp"
    }

    if file.content_type not in allowed_types:

        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WebP are supported"
        )

    try:

        contents = file.file.read(
            MAX_FILE_SIZE + 1
        )

        if len(contents) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Maximum image size is 10 MB"
            )

        if not contents:

            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty"
            )

        with Image.open(BytesIO(contents)) as source:

            if source.format not in {
                "JPEG", "PNG", "WEBP"
            }:

                raise HTTPException(
                    status_code=400,
                    detail="Unsupported image format"
                )

            if source.width * source.height > MAX_PIXELS:

                raise HTTPException(
                    status_code=400,
                    detail="Image resolution is too large"
                )

            image = ImageOps.exif_transpose(
                source
            ).convert("RGB")

            image.thumbnail((1024, 1024))

    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError
    ):

        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image"
        )

    finally:

        file.file.close()

    results = image_search(
        image,
        limit=max(1, min(limit, 50))
    )

    return {
        "filename": file.filename,
        "count": len(results),
        "results": results
    }
