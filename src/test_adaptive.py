
import matplotlib.pyplot as plt

from matplotlib.widgets import Button
from PIL import Image
from adaptive_recommender import AdaptiveRecommender


engine = AdaptiveRecommender(
    exploration_rate=0.2
)

current_set = None

fig, ax = plt.subplots(figsize=(9, 8))

fig.patch.set_facecolor("#f5f5f5")

plt.subplots_adjust(
    bottom=0.23,
    top=0.80
)

fig.suptitle(
    "BRICKMATCH",
    fontsize=25,
    fontweight="bold",
    y=0.98
)

stats_text = fig.text(
    0.5, 0.91, "",
    ha="center",
    fontsize=11
)

strategy_text = fig.text(
    0.5, 0.19, "",
    ha="center",
    fontsize=11
)


def show_next():

    global current_set

    current_set = engine.next_set()

    ax.clear()
    ax.axis("off")

    if current_set is None:

        ax.set_title("All LEGO sets explored!")
        fig.canvas.draw_idle()
        return

    with Image.open(
        current_set["image_path"]
    ) as image:

        ax.imshow(image.convert("RGB"))

    ax.set_title(
        f"{current_set['name']}\n"
        f"{current_set['year']} | "
        f"{current_set['num_parts']} pieces",
        fontsize=15,
        pad=15
    )

    stats = engine.get_stats()

    stats_text.set_text(
        f"Likes: {stats['likes']}   |   "
        f"Dislikes: {stats['dislikes']}   |   "
        f"Remaining: {stats['remaining_sets']}"
    )

    strategy = current_set["strategy"]

    score = current_set["score"]

    if score is not None:

        strategy_text.set_text(
            f"{strategy} | Score: {score:.3f}"
        )

    else:

        strategy_text.set_text(strategy)

    print("\nShowing:", current_set["name"])
    print("Strategy:", strategy)
    print("Stats:", stats)

    fig.canvas.draw_idle()


def like(event=None):

    if current_set is not None:

        engine.add_feedback(
            current_set["set_num"],
            True
        )

        show_next()


def dislike(event=None):

    if current_set is not None:

        engine.add_feedback(
            current_set["set_num"],
            False
        )

        show_next()


def reset(event=None):

    engine.reset()
    show_next()


def on_key(event):

    if event.key == "right":
        like()

    elif event.key == "left":
        dislike()


dislike_ax = plt.axes(
    [0.15, 0.07, 0.30, 0.08]
)

like_ax = plt.axes(
    [0.55, 0.07, 0.30, 0.08]
)

reset_ax = plt.axes(
    [0.42, 0.01, 0.16, 0.04]
)

dislike_button = Button(
    dislike_ax,
    "DISLIKE",
    color="#ffb3b3",
    hovercolor="#ff6666"
)

like_button = Button(
    like_ax,
    "LIKE",
    color="#b3ffb3",
    hovercolor="#66dd66"
)

reset_button = Button(
    reset_ax,
    "Reset"
)

like_button.on_clicked(like)
dislike_button.on_clicked(dislike)
reset_button.on_clicked(reset)

fig.canvas.mpl_connect(
    "key_press_event",
    on_key
)

show_next()

plt.show()
