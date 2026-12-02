
import { X, Heart, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";

export default function SwipeActions({
  onSwipe,
  onReset,
  disabled
}) {
  return (
    <div className="flex items-center justify-center
                    gap-7 mt-7">

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        disabled={disabled}
        onClick={() => onSwipe(false)}
        aria-label="Dislike"
        className="w-20 h-20 rounded-full bg-white
                   border-2 border-red-200
                   text-red-500 shadow-lg
                   flex items-center justify-center"
      >
        <X size={36} strokeWidth={3} />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        disabled={disabled}
        onClick={onReset}
        aria-label="Reset preferences"
        className="w-12 h-12 rounded-full bg-white
                   border border-gray-200
                   text-gray-500 shadow-md
                   flex items-center justify-center"
      >
        <RotateCcw size={21} />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        disabled={disabled}
        onClick={() => onSwipe(true)}
        aria-label="Like"
        className="w-20 h-20 rounded-full bg-green-500
                   text-white shadow-lg
                   flex items-center justify-center"
      >
        <Heart size={32} fill="currentColor" />
      </motion.button>

    </div>
  );
}
