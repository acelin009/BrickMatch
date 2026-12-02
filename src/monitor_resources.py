
import argparse
import csv
import time

from datetime import datetime, timezone
from pathlib import Path

import psutil


def monitor(pid, interval, output):

    process = psutil.Process(pid)

    output = Path(output)

    output.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    print("Monitoring PID:", pid)
    print("Process:", process.name())
    print("Output:", output)

    process.cpu_percent(None)
    psutil.cpu_percent(None)

    with open(
        output,
        "w",
        newline=""
    ) as file:

        writer = csv.writer(file)

        writer.writerow([
            "timestamp",
            "process_cpu_percent",
            "process_memory_mb",
            "system_cpu_percent",
            "system_memory_percent",
            "threads"
        ])

        try:

            while process.is_running():

                time.sleep(interval)

                cpu = process.cpu_percent(None)

                memory = (
                    process.memory_info().rss
                    / (1024 ** 2)
                )

                system_cpu = (
                    psutil.cpu_percent(None)
                )

                system_memory = (
                    psutil.virtual_memory().percent
                )

                threads = process.num_threads()

                timestamp = datetime.now(
                    timezone.utc
                ).isoformat()

                writer.writerow([
                    timestamp,
                    round(cpu, 3),
                    round(memory, 3),
                    system_cpu,
                    system_memory,
                    threads
                ])

                file.flush()

                print(
                    f"CPU: {cpu:.1f}% | "
                    f"RAM: {memory:.2f} MB | "
                    f"System CPU: {system_cpu:.1f}% | "
                    f"Threads: {threads}"
                )

        except KeyboardInterrupt:

            print("\nMonitoring stopped.")

        except psutil.NoSuchProcess:

            print("\nBackend process exited.")

    print("Resource report saved.")


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--pid",
        type=int,
        required=True
    )

    parser.add_argument(
        "--interval",
        type=float,
        default=1
    )

    parser.add_argument(
        "--output",
        default="reports/load_tests/resources.csv"
    )

    args = parser.parse_args()

    if args.interval <= 0:

        parser.error(
            "Interval must be positive"
        )

    monitor(
        args.pid,
        args.interval,
        args.output
    )
