
import json
import time
import argparse
import statistics

from pathlib import Path
from uuid import uuid4

from sqlalchemy import text

from backend.database import engine

from backend.crud import (
    save_session,
    session_exists,
    save_feedback,
    load_feedback,
    save_lego_set,
    get_saved_set_numbers,
    remove_session
)


def measure(function, iterations):

    timings = []

    for _ in range(iterations):

        start = time.perf_counter()

        function()

        elapsed = (
            time.perf_counter() - start
        ) * 1000

        timings.append(elapsed)

    ordered = sorted(timings)

    p95_index = min(
        len(ordered) - 1,
        int(len(ordered) * 0.95)
    )

    return {
        "average_ms": round(
            statistics.mean(timings), 6
        ),
        "median_ms": round(
            statistics.median(timings), 6
        ),
        "p95_ms": round(
            ordered[p95_index], 6
        ),
        "minimum_ms": round(
            min(timings), 6
        ),
        "maximum_ms": round(
            max(timings), 6
        )
    }


def benchmark(iterations, records, label):

    session_id = str(uuid4())

    created = False

    try:

        print("\n===== DATABASE BENCHMARK =====")

        print("Iterations:", iterations)
        print("Feedback records:", records)

        with engine.connect() as connection:

            connection.execute(
                text("SELECT 1")
            )

        save_session(session_id)

        created = True

        # Create temporary benchmark data.

        for i in range(records):

            set_num = f"BENCH-{i}"

            save_feedback(
                session_id,
                set_num,
                i % 2 == 0
            )

            save_lego_set(
                session_id,
                set_num
            )

        # Warm up database queries.

        for _ in range(10):

            session_exists(session_id)
            load_feedback(session_id)
            get_saved_set_numbers(session_id)

        operations = {

            "session_lookup":
                lambda: session_exists(session_id),

            "feedback_retrieval":
                lambda: load_feedback(session_id),

            "saved_sets_retrieval":
                lambda: get_saved_set_numbers(session_id),

            "feedback_upsert":
                lambda: save_feedback(
                    session_id,
                    "BENCH-0",
                    True
                ),

            "duplicate_bookmark":
                lambda: save_lego_set(
                    session_id,
                    "BENCH-0"
                )

        }

        results = {}

        for name, operation in operations.items():

            results[name] = measure(
                operation,
                iterations
            )

            print(
                f"{name:<25} "
                f"{results[name]['average_ms']:.4f} ms"
            )

        report = {
            "label": label,
            "iterations": iterations,
            "feedback_records": records,
            "database": "PostgreSQL",
            "operations": results
        }

        output_dir = Path(
            "reports/benchmarks"
        )

        output_dir.mkdir(
            parents=True,
            exist_ok=True
        )

        output = (
            output_dir /
            f"database_{label}.json"
        )

        with open(output, "w") as file:

            json.dump(
                report,
                file,
                indent=4
            )

        print("\n===== RESULTS =====")

        print(json.dumps(report, indent=4))

        print("\nSaved to:", output)

    finally:

        if created:

            remove_session(session_id)

            print(
                "Temporary benchmark session removed."
            )


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--iterations",
        type=int,
        default=100
    )

    parser.add_argument(
        "--records",
        type=int,
        default=500
    )

    parser.add_argument(
        "--label",
        choices=["before", "after"],
        required=True
    )

    args = parser.parse_args()

    if args.iterations < 1 or args.records < 1:

        parser.error(
            "Iterations and records must be positive."
        )

    benchmark(
        args.iterations,
        args.records,
        args.label
    )
