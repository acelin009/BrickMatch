
import random
import os
import logging

from pathlib import Path

from locust import HttpUser, task, between
from locust.exception import StopUser


logger = logging.getLogger(__name__)

PROJECT_ROOT = Path(__file__).resolve().parents[1]

IMAGE_PATH = (
    PROJECT_ROOT / "data/images/42234-1.jpg"
)

TEST_QUERIES = [
    "Ferrari",
    "McLaren",
    "Oscar Piastri",
    "Formula 1",
    "Star Wars",
    "Technic",
    "Porsche",
    "Helmet",
    "Botanical",
    "Architecture"
]

SEMANTIC_QUERIES = [
    "white Formula 1 race car",
    "red sports car",
    "large spaceship",
    "colorful flowers",
    "modern architectural building",
    "black racing helmet",
    "yellow supercar",
    "medieval castle"
]


class BrickMatchUser(HttpUser):

    wait_time = between(1, 3)

    host = "http://127.0.0.1:8000"

    def on_start(self):

        self.session_id = None
        self.current_set = None
        self.saved_sets = set()

        with self.client.post(
            "/session",
            name="/session",
            catch_response=True
        ) as response:

            if response.status_code != 200:

                response.failure(
                    "Session creation failed"
                )

                raise StopUser()

            try:

                self.session_id = (
                    response.json()["session_id"]
                )

            except (ValueError, KeyError):

                response.failure(
                    "Invalid session response"
                )

                raise StopUser()

        self.get_next_recommendation()


    def get_next_recommendation(self):

        with self.client.get(
            f"/recommend/{self.session_id}",
            name="/recommend/[session_id]",
            catch_response=True
        ) as response:

            if response.status_code != 200:

                response.failure(
                    "Recommendation failed"
                )

                return

            try:

                data = response.json()

                self.current_set = data.get(
                    "recommendation"
                )

            except ValueError:

                response.failure(
                    "Invalid recommendation response"
                )


    @task(5)
    def catalogue_search(self):

        query = random.choice(TEST_QUERIES)

        self.client.get(
            "/search",
            params={
                "q": query,
                "limit": 20
            },
            name="/search"
        )


    @task(4)
    def swipe_recommendation(self):

        if not self.current_set:

            self.get_next_recommendation()

            return

        set_num = self.current_set["set_num"]

        liked = random.random() < 0.65

        with self.client.post(
            "/feedback",
            json={
                "session_id": self.session_id,
                "set_num": set_num,
                "liked": liked
            },
            name="/feedback",
            catch_response=True
        ) as response:

            if response.status_code != 200:

                response.failure(
                    "Feedback submission failed"
                )

                return

            try:

                data = response.json()

                self.current_set = data.get(
                    "recommendation"
                )

            except ValueError:

                response.failure(
                    "Invalid feedback response"
                )


    @task(3)
    def semantic_search(self):

        query = random.choice(
            SEMANTIC_QUERIES
        )

        self.client.get(
            "/search/semantic",
            params={
                "q": query,
                "limit": 20
            },
            name="/search/semantic",
            timeout=60
        )


    @task(3)
    def get_statistics(self):

        self.client.get(
            f"/stats/{self.session_id}",
            name="/stats/[session_id]"
        )


    @task(2)
    def similar_sets(self):

        set_num = (
            self.current_set["set_num"]
            if self.current_set
            else "42234-1"
        )

        self.client.get(
            f"/similar/{set_num}",
            name="/similar/[set_num]"
        )


    @task(2)
    def get_collection(self):

        self.client.get(
            f"/collection/{self.session_id}",
            name="/collection/[session_id]"
        )


    @task(2)
    def save_set(self):

        if not self.current_set:

            return

        set_num = self.current_set["set_num"]

        with self.client.post(
            "/collection/save",
            json={
                "session_id": self.session_id,
                "set_num": set_num
            },
            name="/collection/save",
            catch_response=True
        ) as response:

            if response.status_code == 200:

                self.saved_sets.add(set_num)

            else:

                response.failure(
                    "Unable to save set"
                )


    @task(1)
    def remove_saved_set(self):

        if not self.saved_sets:

            return

        set_num = random.choice(
            list(self.saved_sets)
        )

        with self.client.post(
            "/collection/remove",
            json={
                "session_id": self.session_id,
                "set_num": set_num
            },
            name="/collection/remove",
            catch_response=True
        ) as response:

            if response.status_code == 200:

                self.saved_sets.discard(set_num)

            else:

                response.failure(
                    "Unable to remove saved set"
                )


    @task(1)
    def get_analytics(self):

        self.client.get(
            f"/analytics/{self.session_id}",
            name="/analytics/[session_id]",
            timeout=60
        )


    @task(1)
    def top_recommendations(self):

        self.client.get(
            f"/top/{self.session_id}",
            name="/top/[session_id]"
        )


    @task(1)
    def image_search(self):

        if not IMAGE_PATH.is_file():

            return

        with open(IMAGE_PATH, "rb") as image:

            self.client.post(
                "/search/image",
                files={
                    "file": (
                        IMAGE_PATH.name,
                        image,
                        "image/jpeg"
                    )
                },
                name="/search/image",
                timeout=60
            )


    @task(1)
    def get_themes(self):

        self.client.get(
            "/themes",
            name="/themes"
        )


    def on_stop(self):

        if not self.session_id:

            return

        # Optional cleanup using the existing
        # session deletion endpoint.
        # Enable only after verifying the route.

        if os.getenv(
            "BRICKMATCH_LOADTEST_CLEANUP"
        ) == "1":

            response = self.client.delete(
                f"/session/{self.session_id}",
                name="/session/[session_id] DELETE"
            )

            if response.status_code not in (
                200, 204
            ):

                logger.warning(
                    "Test session cleanup failed: %s",
                    self.session_id
                )

        else:

            logger.info(
                "Created test session: %s",
                self.session_id
            )
