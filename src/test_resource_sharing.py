
from src.adaptive_recommender import AdaptiveRecommender


def main():

    print("\n===== SHARED RESOURCE TEST =====")

    user_a = AdaptiveRecommender()

    user_b = AdaptiveRecommender()

    # Verify shared objects.

    assert user_a.df is user_b.df

    assert user_a.embeddings is user_b.embeddings

    assert user_a.index is user_b.index

    assert user_a.valid_indices is user_b.valid_indices

    print("PASS: Catalogue is shared")

    print("PASS: Embeddings are shared")

    print("PASS: FAISS index is shared")

    # Verify independent user state.

    assert user_a.feedback is not user_b.feedback

    assert user_a.seen is not user_b.seen

    print("PASS: Feedback dictionaries are independent")

    print("PASS: Seen sets are independent")

    assert len(user_a.valid_indices) >= 2

    first_idx = int(user_a.valid_indices[0])

    second_idx = int(user_a.valid_indices[1])

    first_set = str(

        user_a.df.iloc[first_idx]["set_num"]

    )

    second_set = str(

        user_a.df.iloc[second_idx]["set_num"]

    )

    # Recommendations must not consume unrated sets.

    remaining_before = user_a.get_stats()["remaining_sets"]

    user_a.next_set()

    user_a.next_set()

    assert (

        user_a.get_stats()["remaining_sets"]

        == remaining_before

    )

    print("PASS: Unrated recommendations are not consumed")

    # Train User A only.

    user_a.add_feedback(first_set, True)

    user_a.add_feedback(second_set, False)

    assert user_a.model is not None

    assert user_b.model is None

    assert len(user_a.feedback) == 2

    assert len(user_b.feedback) == 0

    print("PASS: User A model is trained")

    print("PASS: User B preferences are unaffected")

    # Train User B independently.

    user_b.add_feedback(first_set, False)

    user_b.add_feedback(second_set, True)

    assert user_b.model is not None

    assert user_a.model is not user_b.model

    print("PASS: Personalized models are independent")

    # Reset User A only.

    user_a.reset()

    assert len(user_a.feedback) == 0

    assert len(user_b.feedback) == 2

    assert user_b.model is not None

    print("PASS: Reset does not affect other users")

    print("\nALL RESOURCE SHARING TESTS PASSED!")


if __name__ == "__main__":

    main()
    