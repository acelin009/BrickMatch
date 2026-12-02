
import pandas as pd
import matplotlib.pyplot as plt

from pathlib import Path

OUTPUT_DIR = Path("reports/evaluation")

df = pd.read_csv(
    OUTPUT_DIR / "model_comparison.csv"
)

colors = [
    "#94a3b8",
    "#3b82f6",
    "#eab308",
    "#22c55e"
]

metrics = {
    "roc_auc": "ROC-AUC Comparison",
    "precision_at_5": "Precision@5 Comparison",
    "recall_at_5": "Recall@5 Comparison",
    "ndcg_at_5": "NDCG@5 Comparison",
    "scoring_latency_ms": "Scoring Latency (ms)"
}

for metric, title in metrics.items():

    fig, ax = plt.subplots(
        figsize=(10, 6)
    )

    bars = ax.bar(
        df["model"],
        df[metric],
        color=colors
    )

    ax.set_title(
        title,
        fontsize=17,
        fontweight="bold"
    )

    ax.set_ylabel(metric)

    ax.tick_params(
        axis="x",
        rotation=15
    )

    ax.grid(
        axis="y",
        alpha=0.2
    )

    ax.set_axisbelow(True)

    ax.bar_label(
        bars,
        fmt="%.4f",
        padding=5
    )

    if metric != "scoring_latency_ms":
        ax.set_ylim(0, 1.1)

    else:
        ax.margins(y=0.2)

    plt.tight_layout()

    plt.savefig(
        OUTPUT_DIR / f"{metric}.png",
        dpi=300,
        bbox_inches="tight"
    )

    plt.close()

print("All evaluation graphs saved!")
