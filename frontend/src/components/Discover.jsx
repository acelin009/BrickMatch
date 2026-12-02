
import { AnimatePresence } from "framer-motion";

import { Sparkles } from "lucide-react";

import LegoCard from "./LegoCard";
import SwipeActions from "./SwipeActions";
import Stats from "./Stats";
import BrickLoader from "./BrickLoader";

import { BrickIcon } from "./BrickIcons";


export default function Discover({
  item,
  stats,
  loading,
  error,
  sessionId,
  onSwipe,
  onReset
}) {

  return (

    <main className="bg-[#F5F5F5]">


      {/* Blue promotional banner */}

      <section className="bg-[#006DB7]
                          brick-pattern
                          text-white">

        <div className="max-w-6xl mx-auto
                        px-6 py-10
                        flex items-center
                        justify-between gap-6">

          <div>

            <p className="flex items-center
                          gap-2 text-xs
                          font-bold
                          tracking-widest">

              <Sparkles size={18} />

              BUILT AROUND YOU

            </p>

            <h1 className="text-3xl sm:text-5xl
                           font-bold mt-4">

              Discover your next build.

            </h1>

            <p className="text-blue-100 mt-4">

              The more you explore, the better
              we understand your taste.

            </p>

          </div>

          <div className="hidden sm:block">

            <BrickIcon
              size={100}
              color="#FFCF00"
            />

          </div>

        </div>

      </section>


      {/* Recommendation area */}

      <section className="max-w-2xl mx-auto
                          px-5 py-10">

        <div className="flex items-center
                        justify-between mb-5">

          <h2 className="text-xl font-bold">

            Your next recommendation

          </h2>

          <span className="text-xs font-bold
                           text-[#006DB7]">

            AI POWERED

          </span>

        </div>


        <AnimatePresence mode="wait">

          {item && (

            <LegoCard

              key={item.set_num}

              item={item}

              onSwipe={onSwipe}

              disabled={loading}

            />

          )}

        </AnimatePresence>


        {/* Loading state */}

        {loading && !item && (

          <BrickLoader />

        )}


        {/* Empty catalogue */}

        {!item && !loading && !error && (

          <div className="bg-white border
                          border-gray-200
                          rounded-md
                          p-12 text-center">

            <BrickIcon
              size={80}
              color="#FFCF00"
              className="mx-auto"
            />

            <h2 className="text-2xl font-bold mt-5">

              You've explored every build!

            </h2>

            <p className="text-gray-500 mt-3">

              Reset your preferences to begin
              a new discovery journey.

            </p>

            <button

              onClick={onReset}

              disabled={!sessionId}

              className="lego-button mt-6"
            >

              Start again

            </button>

          </div>

        )}


        {item && (

          <>

            <SwipeActions

              onSwipe={onSwipe}

              onReset={onReset}

              disabled={loading || !sessionId}

            />

            <p className="text-center text-xs
                          text-gray-500 mt-5">

              Swipe left to pass · Swipe right to like
              · Arrow keys supported

            </p>

          </>

        )}


        <Stats stats={stats} />

      </section>


      {/* Recommendation technology */}

      <section className="bg-white
                          border-t border-gray-200
                          px-6 py-10">

        <div className="max-w-5xl mx-auto">

          <h2 className="text-2xl
                         font-bold text-center">

            How BrickMatch learns

          </h2>

          <div className="grid grid-cols-1
                          sm:grid-cols-3
                          gap-6 mt-8">

            {[

              {
                number: "01",
                title: "Explore builds",
                text: "Tell us which LEGO sets you love.",
                color: "#D01012"
              },

              {
                number: "02",
                title: "AI learns your taste",
                text: "CLIP and machine learning identify visual preferences.",
                color: "#006DB7"
              },

              {
                number: "03",
                title: "Find better matches",
                text: "Discover recommendations tailored to your feedback.",
                color: "#00852B"
              }

            ].map(step => (

              <div
                key={step.number}
                className="text-center p-5"
              >

                <BrickIcon

                  size={65}

                  color={step.color}

                  className="mx-auto"

                />

                <p className="text-xs
                              font-bold
                              text-gray-400 mt-3">

                  STEP {step.number}

                </p>

                <h3 className="font-bold
                               text-lg mt-2">

                  {step.title}

                </h3>

                <p className="text-sm
                              text-gray-600 mt-3">

                  {step.text}

                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

    </main>
  );
}
