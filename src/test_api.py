
import requests

BASE_URL = "http://127.0.0.1:8000"


def get_json(response):

    response.raise_for_status()

    return response.json()


# Create session
session = get_json(
    requests.post(f"{BASE_URL}/session")
)

session_id = session["session_id"]

print("Session:", session_id)


# Get first recommendation
data = get_json(
    requests.get(
        f"{BASE_URL}/recommend/{session_id}"
    )
)


# Simulate 10 swipes
for i in range(10):

    item = data["recommendation"]

    if item is None:
        break

    # Alternate likes and dislikes
    liked = i % 2 == 0

    print(
        f"\nSwipe {i + 1}:",
        item["name"]
    )

    print(
        "Action:",
        "LIKE" if liked else "DISLIKE"
    )

    data = get_json(
        requests.post(
            f"{BASE_URL}/feedback",
            json={
                "session_id": session_id,
                "set_num": item["set_num"],
                "liked": liked
            }
        )
    )

    print("Stats:", data["stats"])


# Final statistics
stats = get_json(
    requests.get(
        f"{BASE_URL}/stats/{session_id}"
    )
)

print("\nFINAL STATS")
print(stats)

print("\nAPI test completed successfully!")
