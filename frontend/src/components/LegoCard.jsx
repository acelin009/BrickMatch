
import { useState } from "react";

import {
  motion,
  useMotionValue,
  useTransform
} from "framer-motion";

import {
  Sparkles,
  Calendar,
  Hash
} from "lucide-react";

import {
  BrickIcon,
  BrickHeart
} from "./BrickIcons";

import { resolveImage } from "../services/api";


export default function LegoCard({
  item,
  onSwipe,
  disabled
}) {

  const [imageFailed, setImageFailed] = useState(false);

  const x = useMotionValue(0);

  const rotate = useTransform(
    x,
    [-250, 250],
    [-12, 12]
  );

  const likeOpacity = useTransform(
    x,
    [20, 130],
    [0, 1]
  );

  const dislikeOpacity = useTransform(
    x,
    [-130, -20],
    [1, 0]
  );

  if (!item) return null;

  const imageUrl = resolveImage(item.image_url);

  const exploring = /exploration|random/i.test(
    item.strategy || ""
  );


  return (

    <motion.article
      style={{ x, rotate }}
      drag={disabled ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.8}
      dragSnapToOrigin
      onDragEnd={(_, info) => {

        if (disabled) return;

        if (info.offset.x > 120) {
          onSwipe(true);
        } else if (info.offset.x < -120) {
          onSwipe(false);
        }

      }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="relative bg-white border border-gray-200 rounded-md shadow-sm overflow-hidden select-none cursor-grab active:cursor-grabbing touch-pan-y"
    >

      {/* Swipe indicators */}

      <motion.div
        style={{ opacity: likeOpacity }}
        className="absolute top-24 left-6 z-20 bg-[#FFCF00] border-4 border-black px-5 py-3 font-black text-3xl -rotate-12 rounded-md pointer-events-none"
      >

        LOVE IT!

      </motion.div>

      <motion.div
        style={{ opacity: dislikeOpacity }}
        className="absolute top-24 right-6 z-20 bg-white border-4 border-[#D01012] text-[#D01012] px-5 py-3 font-black text-3xl rotate-12 rounded-md pointer-events-none"
      >

        PASS

      </motion.div>


      {/* Product header */}

      <div className="flex justify-between items-center p-5 gap-3">

        <div className="inline-flex items-center gap-2 bg-[#FFCF00] px-3 py-2 text-xs font-bold">

          <Sparkles size={16} />

          {exploring
            ? "DISCOVER SOMETHING NEW"
            : "AI RECOMMENDED"}

        </div>

        <BrickHeart size={30} />

      </div>


      {/* Product image */}

      <div className="h-72 sm:h-96 flex items-center justify-center bg-white p-6">

        {imageUrl && !imageFailed ? (

          <img
            src={imageUrl}
            alt={item.name}
            draggable={false}
            onError={() => setImageFailed(true)}
            className="max-w-full max-h-full object-contain pointer-events-none"
          />

        ) : (

          <div className="text-center">

            <BrickIcon
              size={120}
              color="#FFCF00"
              className="mx-auto"
            />

            <p className="text-sm text-gray-500 mt-4">

              Product image unavailable

            </p>

          </div>

        )}

      </div>


      {/* Product specifications */}

      <div className="grid grid-cols-3 border-y border-gray-200 py-5">

        <div className="flex flex-col items-center gap-2 border-r border-gray-200">

          <BrickIcon size={32} />

          <span className="font-bold text-lg">

            {Number(item.num_parts ?? 0).toLocaleString()}

          </span>

          <span className="text-xs text-gray-500">

            Pieces

          </span>

        </div>


        <div className="flex flex-col items-center gap-2 border-r border-gray-200">

          <Calendar
            size={30}
            className="text-[#006DB7]"
          />

          <span className="font-bold text-lg">

            {item.year ?? "—"}

          </span>

          <span className="text-xs text-gray-500">

            Released

          </span>

        </div>


        <div className="flex flex-col items-center gap-2">

          <Hash
            size={30}
            className="text-[#00852B]"
          />

          <span className="font-bold text-lg">

            {item.set_num}

          </span>

          <span className="text-xs text-gray-500">

            Set number

          </span>

        </div>

      </div>


      {/* Product information */}

      <div className="p-6">

        <p className="uppercase tracking-widest text-xs font-bold text-[#006DB7]">

          {item.theme || "LEGO"}

        </p>

        <h2 className="text-2xl sm:text-3xl font-bold mt-3">

          {item.name}

        </h2>


        {/* AI explanation */}

        <div className="bg-[#E5F3FF] rounded-md p-4 mt-5">

          <div className="flex items-center gap-2 font-bold text-sm text-[#006DB7]">

            <Sparkles size={18} />

            {exploring
              ? "Exploring your interests"
              : "Selected for your preferences"}

          </div>

          <p className="text-sm text-gray-600 mt-2">

            {exploring
              ? "Discover new themes and help BrickMatch understand your taste."
              : "This build was selected using your previous feedback and visual features."}

          </p>

          <div className="flex flex-wrap justify-between gap-2 text-xs text-gray-500 mt-4">

            <span>

              {item.strategy}

            </span>

            {item.score != null && (

              <span>

                Model score: {Number(item.score).toFixed(3)}

              </span>

            )}

          </div>

        </div>

      </div>

    </motion.article>

  );

}
