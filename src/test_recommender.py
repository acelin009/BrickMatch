
from recommender import LegoRecommender

model = LegoRecommender()

print("\n===== BRICKMATCH =====")

while True:

    query = input("\nSearch for a LEGO set (or exit): ")

    if query.lower() == "exit":
        break

    results = model.search(query)

    if results.empty:
        print("No sets found.")
        continue

    print("\nMatching LEGO sets:")
    print(results.head(15).to_string(index=False))

    set_num = input("\nEnter the set number: ").strip()

    try:

        recommendations = model.recommend(
            set_num,
            top_n=10
        )

        print("\n===== RECOMMENDED FOR YOU =====")

        print(
            recommendations.drop(
                columns=["img_url"]
            ).to_string(index=False)
        )

    except ValueError as error:
        print(error)
