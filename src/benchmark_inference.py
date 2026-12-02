
import argparse
import json
import time
import statistics

from pathlib import Path
from PIL import Image

from src.search_engine import (
    load_clip,
    load_visual_catalog,
    semantic_search,
    image_search,
    find_similar,
    keyword_search
)


def measure(function, iterations):

    timings = []

    for _ in range(iterations):

        start = time.perf_counter()

        function()

        timings.append(
            (time.perf_counter() - start) * 1000
        )

    ordered = sorted(timings)

    return {
        "average_ms": round(
            statistics.mean(timings), 6
        ),
        "median_ms": round(
            statistics.median(timings), 6
        ),
        "minimum_ms": round(min(timings), 6),
        "maximum_ms": round(max(timings), 6),
        "p95_ms": round(
            ordered[max(
                0,
                int(np_ceil(len(ordered) * 0.95)) - 1
            )],
            6
        )
    }


def np_ceil(value):

    import math

    return math.ceil(value)


def benchmark(iterations, label, image_path):

    print("\n===== CLIP INFERENCE BENCHMARK =====")

    df, _, _ = load_visual_catalog()

    set_num = str(df.iloc[0]["set_num"])

    start = time.perf_counter()

    load_clip()

    model_loading_ms = (
        time.perf_counter() - start
    ) * 1000

    print(
        f"Model loading: {model_loading_ms:.2f} ms"
    )

    with Image.open(image_path) as source:

        image = source.convert("RGB")

    image.thumbnail((1024, 1024))

    # Warm up the model with separate inputs.

    semantic_search("a small colorful building")

    warmup_image = Image.new(
        "RGB",
        (224, 224),
        "white"
    )

    image_search(warmup_image)

    operations = {
        "semantic_repeated":
            lambda: semantic_search(
                "white Formula 1 race car"
            ),

        "image_repeated":
            lambda: image_search(image),

        "similar_sets":
            lambda: find_similar(set_num),

        "keyword_search":
            lambda: keyword_search("Ferrari")
    }

    results = {}

    for name, operation in operations.items():

        print(f"\nBenchmarking {name}...")

        start = time.perf_counter()

        operation()

        first_request_ms = (
            time.perf_counter() - start
        ) * 1000

        metrics = measure(
            operation,
            iterations
        )

        metrics["first_request_ms"] = round(
            first_request_ms, 6
        )

        results[name] = metrics

        print(
            f"First request: "
            f"{first_request_ms:.3f} ms"
        )

        print(
            f"Repeated average: "
            f"{metrics['average_ms']:.3f} ms"
        )

    report = {
        "label": label,
        "iterations": iterations,
        "catalogue_size": len(df),
        "image": str(image_path),
        "model_loading_ms": round(
            model_loading_ms, 3
        ),
        "operations": results
    }

    output_dir = Path("reports/benchmarks")

    output_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    output = (
        output_dir /
        f"inference_{label}.json"
    )

    with open(output, "w") as file:

        json.dump(report, file, indent=4)

    print("\n===== RESULTS =====")

    print(json.dumps(report, indent=4))

    print("\nSaved to:", output)


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--iterations",
        type=int,
        default=20
    )

    parser.add_argument(
        "--label",
        choices=["before", "after"],
        required=True
    )

    parser.add_argument(
        "--image",
        default="data/images/42234-1.jpg"
    )

    args = parser.parse_args()

    if args.iterations < 1:

        parser.error(
            "Iterations must be positive"
        )

    if not Path(args.image).is_file():

        parser.error(
            f"Image not found: {args.image}"
        )

    benchmark(
        args.iterations,
        args.label,
        args.image
    )
