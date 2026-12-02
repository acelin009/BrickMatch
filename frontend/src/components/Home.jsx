
import {
  useEffect,
  useState
} from "react";

import {
  ChevronRight,
  Sparkles,
  Camera,
  ArrowRight
} from "lucide-react";

import {
  BrickIcon,
  BrickHeart,
  BrickSearch,
  BrickChart
} from "./BrickIcons";

import {
  searchSets,
  resolveImage
} from "../services/api";


const categories = [
  {
    name: "Technic",
    query: "Technic",
    set: "42172",
    color: "#FFCF00"
  },
  {
    name: "Speed Champions",
    query: "Speed Champions",
    set: "77251",
    color: "#D01012"
  },
  {
    name: "Star Wars",
    query: "Star Wars",
    set: "75192",
    color: "#201D48"
  },
  {
    name: "Botanicals",
    query: "Botanical",
    set: "10311",
    color: "#00852B"
  },
  {
    name: "Architecture",
    query: "Architecture",
    set: "21060",
    color: "#006DB7"
  },
  {
    name: "Creator",
    query: "Creator",
    set: "31120",
    color: "#F57C00"
  }
];


function BuildImage({
  item,
  className = "",
  fallbackSize = 90
}) {

  const [failed, setFailed] = useState(false);

  const url = resolveImage(item?.image_url);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!url || failed) {

    return (

      <div className="w-full h-full flex items-center justify-center">

        <BrickIcon
          size={fallbackSize}
          color="#FFCF00"
        />

      </div>

    );

  }

  return (

    <img
      src={url}
      alt={item?.name || "LEGO build"}
      onError={() => setFailed(true)}
      className={className}
    />

  );

}


export default function Home({
  onNavigate,
  onExplore,
  featuredSet
}) {

  const [fallbackSet, setFallbackSet] = useState(null);
  const [themeImages, setThemeImages] = useState({});
  const [newSets, setNewSets] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);


  // Load homepage products independently of user session

  useEffect(() => {

    let active = true;

    const loadHome = async () => {

      setCatalogLoading(true);
      setCatalogError(false);

      try {

        const [featured, latest] = await Promise.allSettled([

          searchSets("42172", { limit: 5 }),

          searchSets("", {
            min_parts: 300,
            limit: 8
          })

        ]);

        if (!active) return;

        const featuredItems =
          featured.status === "fulfilled"
            ? featured.value.results ?? []
            : [];

        const latestItems =
          latest.status === "fulfilled"
            ? latest.value.results ?? []
            : [];

        setFallbackSet(
          featuredItems.find(
            item => item.set_num === "42172-1"
          ) ||
          latestItems[0] ||
          null
        );

        setNewSets(latestItems);

        if (
          featured.status === "rejected" &&
          latest.status === "rejected"
        ) {
          setCatalogError(true);
        }


        // Load a real LEGO image for each category

        const themeResults = await Promise.allSettled(

          categories.map(async category => {

            const data = await searchSets(
              category.set,
              { limit: 5 }
            );

            let product = data.results?.find(
              item =>
                item.set_num.split("-")[0] === category.set
            );

            if (!product) {

              const fallback = await searchSets(
                category.query,
                { limit: 10 }
              );

              product = fallback.results?.find(
                item => item.image_url
              );

            }

            return {
              name: category.name,
              product
            };

          })

        );

        if (!active) return;

        const images = {};

        themeResults.forEach(result => {

          if (
            result.status === "fulfilled" &&
            result.value.product
          ) {

            images[result.value.name] =
              result.value.product;

          }

        });

        setThemeImages(images);

      } catch (err) {

        console.error("Homepage catalogue error:", err);

        if (active) {
          setCatalogError(true);
        }

      } finally {

        if (active) {
          setCatalogLoading(false);
        }

      }

    };

    loadHome();

    return () => {
      active = false;
    };

  }, []);


  const featured = featuredSet?.image_url
    ? featuredSet
    : fallbackSet;


  const features = [
    {
      title: "Discover your taste",
      description:
        "Rate LEGO sets and let AI learn what you love.",
      icon: BrickHeart,
      tab: "Discover",
      color: "#FFF5CC"
    },
    {
      title: "Find any build",
      description:
        "Search by name, set number or natural language.",
      icon: BrickSearch,
      tab: "Explore",
      mode: "keyword",
      color: "#E5F3FF"
    },
    {
      title: "Search with a photo",
      description:
        "Upload a picture to discover visually similar builds.",
      icon: Camera,
      tab: "Explore",
      mode: "image",
      color: "#FDE8E8"
    },
    {
      title: "Understand your taste",
      description:
        "Explore your personalized AI preference analytics.",
      icon: BrickChart,
      tab: "Insights",
      color: "#E5F5E9"
    }
  ];


  return (

    <main>

      {/* Hero banner */}

      <section className="bg-[#006DB7] text-white brick-pattern">

        <div className="max-w-[1500px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center gap-10 px-6 lg:px-16 py-14">

          <div>

            <div className="inline-flex items-center gap-2 bg-white/15 px-4 py-2 rounded-full text-xs font-bold mb-6">

              <Sparkles size={16} />

              AI-POWERED LEGO DISCOVERY

            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight">

              Your next great build awaits.

            </h1>

            <p className="text-lg text-blue-100 mt-6 max-w-lg">

              Discover thousands of possibilities.
              Find LEGO sets that match your interests
              with the power of artificial intelligence.

            </p>

            <div className="flex flex-wrap gap-4 mt-8">

              <button
                onClick={() => onNavigate("Discover")}
                className="lego-button"
              >

                Start discovering

                <ChevronRight size={20} />

              </button>

              <button
                onClick={() => onExplore("")}
                className="bg-white text-black px-6 py-4 rounded-md font-bold"
              >

                Explore sets

              </button>

            </div>

          </div>


          {/* Featured product */}

          <div className="bg-white rounded-md p-6 text-black">

            <div className="h-72 lg:h-96 flex items-center justify-center">

              <BuildImage
                item={featured}
                fallbackSize={150}
                className="max-w-full max-h-full object-contain"
              />

            </div>

            <div className="border-t border-gray-200 pt-4">

              <p className="text-xs font-bold text-[#006DB7]">

                {featuredSet?.image_url
                  ? "SELECTED FOR YOU"
                  : "FEATURED BUILD"}

              </p>

              <h2 className="text-xl font-bold mt-2">

                {featured?.name ||
                  (catalogLoading
                    ? "Loading featured build..."
                    : "Discover something amazing")}

              </h2>

              {featured && (

                <>

                  <p className="text-sm text-gray-500 mt-2">

                    {featured.theme} ·{" "}
                    {Number(featured.num_parts ?? 0).toLocaleString()} pieces

                  </p>

                  <button
                    onClick={() => onExplore(featured.set_num)}
                    className="lego-button mt-5"
                  >

                    View this build

                    <ChevronRight size={18} />

                  </button>

                </>

              )}

            </div>

          </div>

        </div>

      </section>


      {/* Theme categories */}

      <section className="max-w-[1400px] mx-auto px-6 py-12">

        <h2 className="text-3xl font-bold mb-8">

          Explore by theme

        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">

          {categories.map(category => (

            <button
              key={category.name}
              onClick={() => onExplore(category.query)}
              className="group text-center"
            >

              <div
                style={{
                  borderBottomColor: category.color
                }}
                className="aspect-square bg-gray-50 border border-gray-200 border-b-4 rounded-md p-4 flex items-center justify-center group-hover:shadow-lg transition-all"
              >

                <BuildImage
                  item={themeImages[category.name]}
                  fallbackSize={65}
                  className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
                />

              </div>

              <p className="font-bold mt-4 group-hover:underline">

                {category.name}

              </p>

            </button>

          ))}

        </div>

      </section>


      {/* Latest catalogue products */}

      {newSets.length > 0 && (

        <section className="bg-[#F5F5F5]">

          <div className="max-w-[1400px] mx-auto px-6 py-12">

            <div className="flex items-center justify-between gap-4 mb-8">

              <h2 className="text-3xl font-bold">

                Discover new builds

              </h2>

              <button
                onClick={() => onExplore("")}
                className="text-[#006DB7] font-bold flex items-center gap-2"
              >

                View all

                <ArrowRight size={18} />

              </button>

            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">

              {newSets.map(item => (

                <article
                  key={item.set_num}
                  className="lego-product-card flex flex-col p-4"
                >

                  <div className="flex justify-start">

                    <span className="bg-[#FFCF00] text-xs font-bold px-3 py-1">

                      {item.year}

                    </span>

                  </div>

                  <div className="h-44 sm:h-52 flex items-center justify-center py-4">

                    <BuildImage
                      item={item}
                      className="max-w-full max-h-full object-contain"
                    />

                  </div>

                  <p className="text-xs font-bold text-[#006DB7] uppercase">

                    {item.theme}

                  </p>

                  <h3 className="font-bold mt-2">

                    {item.name}

                  </h3>

                  <p className="text-sm text-gray-500 mt-2">

                    {Number(item.num_parts ?? 0).toLocaleString()} pieces

                  </p>

                  <div className="mt-auto pt-5">

                    <button
                      onClick={() => onExplore(item.set_num)}
                      className="lego-button w-full"
                    >

                      View set

                    </button>

                  </div>

                </article>

              ))}

            </div>

          </div>

        </section>

      )}


      {catalogError && (

        <p className="text-center text-gray-500 text-sm py-5">

          Catalogue products are temporarily unavailable.

        </p>

      )}


      {/* AI features */}

      <section className="max-w-[1400px] mx-auto px-6 py-12">

        <h2 className="text-3xl font-bold mb-8">

          A smarter way to discover LEGO

        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

          {features.map(({
            title,
            description,
            icon: Icon,
            tab,
            mode,
            color
          }) => (

            <button
              key={title}
              onClick={() => {

                if (tab === "Explore") {
                  onExplore("", mode);
                } else {
                  onNavigate(tab);
                }

              }}
              style={{ backgroundColor: color }}
              className="rounded-md p-6 text-left hover:-translate-y-1 hover:shadow-lg transition-all"
            >

              <Icon size={48} />

              <h3 className="text-xl font-bold mt-5">

                {title}

              </h3>

              <p className="text-sm text-gray-700 mt-3 leading-relaxed">

                {description}

              </p>

              <div className="flex items-center gap-2 mt-6 font-bold">

                Explore feature

                <ArrowRight size={18} />

              </div>

            </button>

          ))}

        </div>

      </section>


      {/* Call to action */}

      <section className="bg-[#FFCF00] brick-pattern text-center px-6 py-16">

        <BrickIcon
          size={72}
          color="#D01012"
          className="mx-auto"
        />

        <h2 className="text-3xl font-bold mt-5">

          Every brick tells a story.

        </h2>

        <p className="mt-4 text-gray-800">

          Let BrickMatch help you find yours.

        </p>

        <button
          onClick={() => onNavigate("Discover")}
          className="bg-black text-white rounded-md px-8 py-4 font-bold mt-7"
        >

          Find my next build

        </button>

      </section>

    </main>

  );

}
