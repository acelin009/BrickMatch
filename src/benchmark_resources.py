
import gc
import json
import time
import argparse
import os

from pathlib import Path

import psutil
import numpy as np

from src.adaptive_recommender import AdaptiveRecommender


def memory_mb():

    process = psutil.Process(os.getpid())

    return process.memory_info().rss / (1024 ** 2)


def benchmark(num_users):

    gc.collect()

    initial_memory = memory_mb()

    engines = []
    initialization_times = []

    print("\n===== RESOURCE BENCHMARK =====")

    print(f"Simulated users: {num_users}")
    print(f"Initial memory: {initial_memory:.2f} MB\n")

    for i in range(num_users):

        start = time.perf_counter()

        engine = AdaptiveRecommender()

        elapsed = (
            time.perf_counter() - start
        ) * 1000

        engines.append(engine)
        initialization_times.append(elapsed)

        print(
            f"User {i + 1:02d} | "
            f"Initialization: {elapsed:.2f} ms | "
            f"Memory: {memory_mb():.2f} MB"
        )

    final_memory = memory_mb()

    unique_catalogues = len({
        id(engine.df)
        for engine in engines
    })

    unique_embeddings = len({
        id(engine.embeddings)
        for engine in engines
    })

    unique_indices = len({
        id(engine.index)
        for engine in engines
    })

    result = {

        "users": num_users,

        "initial_memory_mb": round(
            initial_memory, 3
        ),

        "final_memory_mb": round(
            final_memory, 3
        ),

        "additional_memory_mb": round(
            final_memory - initial_memory, 3
        ),

        "first_initialization_ms": round(
            initialization_times[0], 3
        ),

        "average_initialization_ms": round(
            float(np.mean(initialization_times)), 3
        ),

        "average_warm_initialization_ms": round(
            float(np.mean(initialization_times[1:])), 3
        ) if num_users > 1 else None,

        "unique_catalogues": unique_catalogues,

        "unique_embeddings": unique_embeddings,

        "unique_faiss_indices": unique_indices

    }

    print("\n===== BENCHMARK RESULTS =====")

    print(json.dumps(result, indent=4))

    return result


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--users",
        type=int,
        default=20
    )

    parser.add_argument(
        "--label",
        choices=["before", "after"],
        required=True
    )

    args = parser.parse_args()

    if args.users < 1:
        parser.error("--users must be at least 1")

    result = benchmark(args.users)

    output_dir = Path("reports/benchmarks")

    output_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    output_file = (
        output_dir /
        f"resources_{args.label}.json"
    )

    with open(output_file, "w") as file:

        json.dump(
            result,
            file,
            indent=4
        )

    print(f"\nResults saved to: {output_file}")
