
import json

from pathlib import Path


REPORT_DIR = Path("reports/benchmarks")


def load_report(label):

    path = REPORT_DIR / f"resources_{label}.json"

    with open(path, "r") as file:

        return json.load(file)


def reduction(before, after):

    if before is None or after is None:

        return None

    if before <= 0:

        return None

    return round(

        (before - after) / before * 100,

        2

    )


def main():

    before = load_report("before")

    after = load_report("after")

    if before["users"] != after["users"]:

        raise ValueError(
            "Benchmarks must use the same number of users."
        )

    metrics = [

        "additional_memory_mb",

        "first_initialization_ms",

        "average_initialization_ms",

        "average_warm_initialization_ms",

        "unique_catalogues",

        "unique_embeddings",

        "unique_faiss_indices"

    ]

    comparison = []

    print("\n===== OPTIMIZATION COMPARISON =====\n")

    print(
        f"{'Metric':<38}"
        f"{'Before':>12}"
        f"{'After':>12}"
        f"{'Reduction':>15}"
    )

    print("-" * 77)

    for metric in metrics:

        old = before[metric]

        new = after[metric]

        improvement = reduction(old, new)

        improvement_text = (

            f"{improvement:.2f}%"

            if improvement is not None

            else "N/A"

        )

        print(

            f"{metric:<38}"

            f"{str(old):>12}"

            f"{str(new):>12}"

            f"{improvement_text:>15}"

        )

        comparison.append({

            "metric": metric,

            "before": old,

            "after": new,

            "reduction_percent": improvement

        })

    output = REPORT_DIR / "resource_comparison.json"

    with open(output, "w") as file:

        json.dump(

            comparison,

            file,

            indent=4

        )

    print(f"\nComparison saved to: {output}")


if __name__ == "__main__":

    main()
