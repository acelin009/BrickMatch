
import json

from pathlib import Path


REPORT_DIR = Path("reports/benchmarks")


def load_report(label):

    path = (
        REPORT_DIR /
        f"database_{label}.json"
    )

    with open(path) as file:

        return json.load(file)


def main():

    before = load_report("before")

    after = load_report("after")

    for key in (
        "iterations",
        "feedback_records"
    ):

        if before[key] != after[key]:

            raise ValueError(
                f"Benchmark mismatch: {key}"
            )

    print("\n===== DATABASE OPTIMIZATION =====\n")

    print(
        f"{'Operation':<27}"
        f"{'Before (ms)':>15}"
        f"{'After (ms)':>15}"
        f"{'Reduction':>15}"
    )

    print("-" * 72)

    results = []

    for operation, metrics in before[
        "operations"
    ].items():

        old = metrics["average_ms"]

        new = after[
            "operations"
        ][operation]["average_ms"]

        reduction = (
            (old - new) / old * 100
            if old else 0
        )

        print(
            f"{operation:<27}"
            f"{old:>15.6f}"
            f"{new:>15.6f}"
            f"{reduction:>14.2f}%"
        )

        results.append({

            "operation": operation,

            "before_average_ms": old,

            "after_average_ms": new,

            "reduction_percent": round(
                reduction, 4
            )

        })

    output = (
        REPORT_DIR /
        "database_comparison.json"
    )

    with open(output, "w") as file:

        json.dump(
            results,
            file,
            indent=4
        )

    print("\nComparison saved to:", output)


if __name__ == "__main__":

    main()
