
import json
import time
import argparse
import statistics

from pathlib import Path
from unittest.mock import patch

from backend.session_manager import SessionManager


def benchmark(iterations):

    database = {}

    manager = SessionManager(

        max_sessions=100,

        ttl_seconds=1800

    )

    def save_session(session_id):

        database[session_id] = []


    with (

        patch(
            "backend.session_manager.save_session",
            side_effect=save_session
        ),

        patch(
            "backend.session_manager.session_exists",
            side_effect=lambda sid: sid in database
        ),

        patch(
            "backend.session_manager.load_feedback",
            side_effect=lambda sid: database.get(sid, [])
        )

    ):

        session_id = manager.create_session()

        engine = manager.get_session(session_id)

        # Prepare a small simulated feedback history.

        for position, idx in enumerate(
            engine.valid_indices[:20]
        ):

            set_num = str(
                engine.df.iloc[int(idx)]["set_num"]
            )

            database[session_id].append({

                "set_num": set_num,

                "liked": position % 2 == 0

            })

        hit_times = []

        restore_times = []

        print("\n===== SESSION CACHE BENCHMARK =====")

        for _ in range(iterations):

            manager.clear_cache()

            start = time.perf_counter()

            manager.get_session(session_id)

            restore_times.append(

                (time.perf_counter() - start) * 1000

            )

            start = time.perf_counter()

            manager.get_session(session_id)

            hit_times.append(

                (time.perf_counter() - start) * 1000

            )

        average_hit = statistics.mean(hit_times)

        average_restore = statistics.mean(restore_times)

        reduction = (

            (average_restore - average_hit)

            / average_restore * 100

            if average_restore else 0

        )

        result = {

            "iterations": iterations,

            "feedback_records": 20,

            "average_cache_hit_ms": round(
                average_hit, 6
            ),

            "average_restore_ms": round(
                average_restore, 6
            ),

            "median_cache_hit_ms": round(
                statistics.median(hit_times), 6
            ),

            "median_restore_ms": round(
                statistics.median(restore_times), 6
            ),

            "latency_reduction_percent": round(
                reduction, 4
            ),

            "cache_stats": manager.get_cache_stats(),

            "database": "mocked"

        }

        print(json.dumps(result, indent=4))

        output_dir = Path("reports/benchmarks")

        output_dir.mkdir(
            parents=True,
            exist_ok=True
        )

        output = output_dir / "session_cache.json"

        with open(output, "w") as file:

            json.dump(
                result,
                file,
                indent=4
            )

        print(f"\nResults saved to: {output}")


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(

        "--iterations",

        type=int,

        default=100

    )

    args = parser.parse_args()

    if args.iterations < 1:

        parser.error(
            "--iterations must be positive"
        )

    benchmark(args.iterations)
