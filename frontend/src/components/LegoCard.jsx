
import {
  motion,
  useMotionValue,
  useTransform
} from "framer-motion";

import {
  Sparkles,
  Blocks,
  Calendar,
  Tag
} from "lucide-react";

import { API_URL } from "../services/api";

export default function LegoCard({
  item,
  onSwipe,
  disabled
}) {
  const x = useMotionValue(0);

  const rotate = useTransform(
    x,
    [-250, 250],
    [-15, 15]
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

  return (
    <motion.div
      style={{ x, rotate }}
      drag={disabled ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.8}
      dragSnapToOrigin
      onDragEnd={(_, info) => {
        if (info.offset.x > 120) {
          onSwipe(true);
        } else if (info.offset.x < -120) {
          onSwipe(false);
        }
      }}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="relative bg-white rounded-3xl
                 border border-gray-200 shadow-xl
                 overflow-hidden cursor-grab
                 active:cursor-grabbing select-none
                 touch-pan-y"
    >

      <motion.div
        style={{ opacity: likeOpacity }}
        className="absolute top-20 left-6 z-20
                   border-4 border-green-500
                   text-green-500 font-black
                   text-3xl rounded-xl px-5 py-2
                   -rotate-12"
      >
        LIKE
      </motion.div>

      <motion.div
        style={{ opacity: dislikeOpacity }}
        className="absolute top-20 right-6 z-20
                   border-4 border-red-500
                   text-red-500 font-black
                   text-3xl rounded-xl px-5 py-2
                   rotate-12"
      >
        NOPE
      </motion.div>

      <div className="p-5 flex justify-between items-center">
        <div className="flex items-center gap-2
                        bg-yellow-100 text-yellow-800
                        px-3 py-2 rounded-full
                        text-xs font-bold">
          <Sparkles size={15} />
          {item.strategy === "Exploration"
            ? "Discover something new"
            : "Personalized for you"}
        </div>

        <span className="text-xs text-gray-400">
          #{item.set_num}
        </span>
      </div>

      <div className="h-72 sm:h-80 bg-white
                      flex items-center justify-center p-6">
        <img
          src={`${API_URL}${item.image_url}`}
          alt={item.name}
          draggable={false}
          className="max-w-full max-h-full
                     object-contain pointer-events-none"
        />
      </div>

      <div className="p-6 border-t border-gray-100">
        <h2 className="text-2xl font-black tracking-tight">
          {item.name}
        </h2>

        <div className="flex flex-wrap gap-3 mt-4
                        text-sm text-gray-500">

          <span className="flex items-center gap-1">
            <Blocks size={16} />
            {item.num_parts.toLocaleString()} pieces
          </span>

          <span className="flex items-center gap-1">
            <Calendar size={16} />
            {item.year}
          </span>

          <span className="flex items-center gap-1">
            <Tag size={16} />
            {item.theme}
          </span>

        </div>

        <div className="mt-5 pt-4 border-t
                        border-gray-100 flex
                        justify-between text-xs
                        text-gray-500">
          <span>{item.strategy}</span>

          {item.score != null && (
            <span>
              Model score: {item.score.toFixed(3)}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
