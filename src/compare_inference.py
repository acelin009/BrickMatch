
import json

from pathlib import Path


REPORT_DIR = Path("reports/benchmarks")


def load_report(label):

    path = (
        REPORT_DIR /
        f"inference_{label}.json"
    )

    if not path.exists():

        raise FileNotFoundError(
            f"Missing benchmark: {path}"
        )

    with open(path) as file:

        return json.load(file)


def main():

    before = load_report("before")

    after = load_report("after")

    for key in [
        "iterations",
        "catalogue_size",
        "image"
    ]:

        if before[key] != after[key]:

            raise ValueError(
                f"Benchmark mismatch: {key}"
            )

    print("\n===== INFERENCE OPTIMIZATION =====\n")

    print(
        f"{'Operation':<25}"
        f"{'Before (ms)':>15}"
        f"{'After (ms)':>15}"
        f"{'Reduction':>15}"
    )

    print("-" * 70)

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

        speedup = (
            old / new
            if new else None
        )

        print(
            f"{operation:<25}"
            f"{old:>15.4f}"
            f"{new:>15.4f}"
            f"{reduction:>14.2f}%"
        )

        results.append({
            "operation": operation,

            "before_average_ms": old,

            "after_average_ms": new,

            "reduction_percent": round(
                reduction, 4
            ),

            "speedup": round(
                speedup, 4
            ) if speedup is not None else None,

            "before_first_request_ms":
                metrics["first_request_ms"],

            "after_first_request_ms":
                after["operations"][operation][
                    "first_request_ms"
                ]
        })

    output = (
        REPORT_DIR /
        "inference_comparison.json"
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
