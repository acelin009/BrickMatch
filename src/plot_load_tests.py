
from pathlib import Path

import pandas as pd
import matplotlib.pyplot as plt


REPORT_DIR = Path("reports/load_tests")

GRAPH_DIR = REPORT_DIR / "graphs"

GRAPH_DIR.mkdir(
    parents=True,
    exist_ok=True
)

SCENARIOS = {
    "smoke": 1,
    "light": 5,
    "moderate": 10,
    "concurrent": 25,
    "stress": 50
}


def load_results():

    records = []

    for scenario, users in SCENARIOS.items():

        path = (
            REPORT_DIR /
            f"{scenario}_stats.csv"
        )

        if not path.exists():

            print("Missing:", path)

            continue

        df = pd.read_csv(path)

        aggregate = df[
            df["Name"] == "Aggregated"
        ]

        if aggregate.empty:

            continue

        row = aggregate.iloc[0]

        requests = int(
            row["Request Count"]
        )

        failures = int(
            row["Failure Count"]
        )

        records.append({
            "scenario": scenario,
            "users": users,
            "requests": requests,
            "failures": failures,
            "average_ms": row[
                "Average Response Time"
            ],
            "p50_ms": row[
                "Median Response Time"
            ],
            "p95_ms": row["95%"],
            "p99_ms": row["99%"],
            "requests_per_second": row[
                "Requests/s"
            ],
            "failure_rate": (
                failures / requests * 100
                if requests else 0
            )
        })

    return pd.DataFrame(records)


def save_graph(filename):

    plt.tight_layout()

    plt.savefig(
        GRAPH_DIR / filename,
        dpi=200,
        bbox_inches="tight"
    )

    plt.close()


def plot_latency(df):

    plt.figure(figsize=(10, 6))

    plt.plot(
        df["users"],
        df["average_ms"],
        marker="o",
        label="Average"
    )

    plt.plot(
        df["users"],
        df["p95_ms"],
        marker="s",
        label="P95"
    )

    plt.plot(
        df["users"],
        df["p99_ms"],
        marker="^",
        label="P99"
    )

    plt.xlabel("Concurrent users")
    plt.ylabel("Response time (ms)")
    plt.title("BrickMatch API Latency")
    plt.legend()
    plt.grid(alpha=0.3)

    save_graph("api_latency.png")


def plot_throughput(df):

    plt.figure(figsize=(10, 6))

    plt.plot(
        df["users"],
        df["requests_per_second"],
        marker="o",
        linewidth=2
    )

    plt.xlabel("Concurrent users")
    plt.ylabel("Requests per second")
    plt.title("BrickMatch API Throughput")
    plt.grid(alpha=0.3)

    save_graph("api_throughput.png")


def plot_failures(df):

    plt.figure(figsize=(10, 6))

    plt.bar(
        df["users"].astype(str),
        df["failure_rate"]
    )

    plt.xlabel("Concurrent users")
    plt.ylabel("Failure rate (%)")
    plt.title("BrickMatch API Reliability")

    save_graph("api_failure_rate.png")


def plot_resources():

    path = REPORT_DIR / "resources.csv"

    if not path.exists():

        print("Resource report not found.")

        return

    df = pd.read_csv(path)

    if df.empty:

        return

    df["timestamp"] = pd.to_datetime(
        df["timestamp"],
        utc=True
    )

    elapsed = (
        df["timestamp"]
        - df["timestamp"].iloc[0]
    ).dt.total_seconds()

    plt.figure(figsize=(12, 5))

    plt.plot(
        elapsed,
        df["process_cpu_percent"]
    )

    plt.xlabel("Elapsed time (seconds)")
    plt.ylabel("Process CPU (%)")
    plt.title("BrickMatch Backend CPU Usage")
    plt.grid(alpha=0.3)

    save_graph("backend_cpu.png")

    plt.figure(figsize=(12, 5))

    plt.plot(
        elapsed,
        df["process_memory_mb"]
    )

    plt.xlabel("Elapsed time (seconds)")
    plt.ylabel("Memory (MiB)")
    plt.title("BrickMatch Backend Memory Usage")
    plt.grid(alpha=0.3)

    save_graph("backend_memory.png")


def main():

    df = load_results()

    if df.empty:

        raise RuntimeError(
            "No load test reports found."
        )

    df = df.sort_values("users")

    df.to_csv(
        REPORT_DIR / "load_test_summary.csv",
        index=False
    )

    plot_latency(df)
    plot_throughput(df)
    plot_failures(df)
    plot_resources()

    print("\n===== LOAD TEST SUMMARY =====\n")

    print(df.to_string(index=False))

    print("\nAll performance graphs saved!")

    print("Output directory:", GRAPH_DIR)


if __name__ == "__main__":

    main()
