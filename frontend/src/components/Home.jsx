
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

import { API_URL } from "../services/api";


export default function Home({
  onNavigate,
  onExplore,
  featuredSet
}) {

  const categories = [
    {
      name: "Technic",
      color: "#FFCF00",
      query: "Technic"
    },
    {
      name: "Speed Champions",
      color: "#D01012",
      query: "Speed Champions"
    },
    {
      name: "Star Wars",
      color: "#201D48",
      query: "Star Wars"
    },
    {
      name: "Botanicals",
      color: "#00852B",
      query: "Botanical"
    },
    {
      name: "Architecture",
      color: "#006DB7",
      query: "Architecture"
    },
    {
      name: "Creator",
      color: "#F57C00",
      query: "Creator"
    }
  ];

  const features = [
    {
      title: "Discover your taste",
      description:
        "Swipe through LEGO sets and let AI learn what you love.",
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
      color: "#E5F3FF"
    },
    {
      title: "Search with a photo",
      description:
        "Upload an image to discover visually similar LEGO sets.",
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

  const imageUrl = featuredSet?.image_url
    ? featuredSet.image_url.startsWith("http")
      ? featuredSet.image_url
      : `${API_URL}${featuredSet.image_url}`
    : null;

  return (
    <main>

      {/* Hero banner */}

      <section className="bg-[#006DB7]
                          text-white brick-pattern">

        <div className="max-w-[1400px] mx-auto
                        grid grid-cols-1 lg:grid-cols-2
                        items-center gap-10
                        px-8 lg:px-16 py-16">

          <div>

            <div className="inline-flex items-center
                            gap-2 bg-white/15
                            px-4 py-2 rounded-full
                            text-xs font-bold mb-6">

              <Sparkles size={16} />

              AI-POWERED LEGO DISCOVERY

            </div>

            <h1 className="text-4xl sm:text-5xl
                           lg:text-6xl font-bold
                           leading-tight">

              Your next great build awaits.

            </h1>

            <p className="text-lg text-blue-100
                          mt-6 max-w-lg">

              Discover thousands of possibilities.
              Find LEGO sets that match your interests
              with the power of artificial intelligence.

            </p>

            <div className="flex flex-wrap
                            gap-4 mt-8">

              <button
                onClick={() => onNavigate("Discover")}
                className="lego-button"
              >
                Start discovering
                <ChevronRight size={20} />
              </button>

              <button
                onClick={() => onExplore("")}
                className="bg-white text-black
                           px-6 py-4 rounded-md
                           font-bold hover:bg-gray-100"
              >
                Explore sets
              </button>

            </div>

          </div>


          {/* Featured LEGO set */}

          <div className="relative">

            <div className="bg-white rounded-lg
                            p-6 text-black">

              {imageUrl ? (

                <img
                  src={imageUrl}
                  alt={featuredSet.name}
                  className="w-full h-72 lg:h-96
                             object-contain"
                />

              ) : (

                <div className="h-72 flex
                                items-center
                                justify-center">

                  <BrickIcon
                    size={180}
                    color="#FFCF00"
                  />

                </div>

              )}

              <div className="border-t
                              border-gray-200 pt-4">

                <p className="text-xs font-bold
                              text-[#006DB7]">

                  FEATURED BUILD

                </p>

                <h2 className="text-xl font-bold mt-2">

                  {featuredSet?.name ||
                    "Discover something amazing"}

                </h2>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* Popular themes */}

      <section className="max-w-[1400px]
                          mx-auto px-6 py-12">

        <h2 className="text-3xl font-bold mb-8">
          Explore by theme
        </h2>

        <div className="grid grid-cols-2
                        sm:grid-cols-3
                        lg:grid-cols-6 gap-5">

          {categories.map(category => (

            <button
              key={category.name}
              onClick={() => onExplore(category.query)}
              className="group text-center"
            >

              <div
                style={{
                  backgroundColor: category.color
                }}
                className="aspect-square rounded-lg
                           flex items-center
                           justify-center
                           brick-pattern
                           group-hover:scale-105
                           transition-transform"
              >

                <BrickIcon
                  size={80}
                  color="#FFFFFF"
                />

              </div>

              <p className="font-bold mt-4
                            group-hover:underline">

                {category.name}

              </p>

            </button>

          ))}

        </div>

      </section>


      {/* AI feature cards */}

      <section className="bg-[#F5F5F5]">

        <div className="max-w-[1400px]
                        mx-auto px-6 py-12">

          <h2 className="text-3xl font-bold mb-8">
            A smarter way to discover LEGO
          </h2>

          <div className="grid grid-cols-1
                          sm:grid-cols-2
                          lg:grid-cols-4 gap-5">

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
                style={{
                  backgroundColor: color
                }}
                className="rounded-lg p-6
                           text-left
                           hover:-translate-y-1
                           hover:shadow-lg
                           transition-all"
              >

                <Icon size={48} />

                <h3 className="text-xl font-bold mt-5">
                  {title}
                </h3>

                <p className="text-sm
                              text-gray-700
                              mt-3 leading-relaxed">
                  {description}
                </p>

                <div className="flex items-center
                                gap-2 mt-6 font-bold">

                  Explore feature

                  <ArrowRight size={18} />

                </div>

              </button>

            ))}

          </div>

        </div>

      </section>


      {/* Call to action */}

      <section className="bg-[#FFCF00]
                          brick-pattern
                          text-center px-6 py-16">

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
          className="bg-black text-white
                     rounded-md px-8 py-4
                     font-bold mt-7
                     hover:bg-gray-800"
        >

          Find my next build

        </button>

      </section>

    </main>
  );
}
