
import {
  X,
  RotateCcw
} from "lucide-react";

import { motion } from "framer-motion";

import { BrickHeart } from "./BrickIcons";


export default function SwipeActions({
  onSwipe,
  onReset,
  disabled
}) {

  return (

    <div className="mt-6">

      <div className="grid grid-cols-2 gap-4">

        {/* Dislike button */}

        <motion.button

          whileHover={{ scale: 1.02 }}

          whileTap={{ scale: 0.95 }}

          disabled={disabled}

          onClick={() => onSwipe(false)}

          className="flex flex-col sm:flex-row
                     items-center justify-center
                     gap-3 border-2
                     border-[#D01012]
                     text-[#D01012]
                     rounded-md py-4 px-3
                     font-bold
                     hover:bg-red-50"
        >

          <X size={30} strokeWidth={3} />

          Not my build

        </motion.button>


        {/* Like button */}

        <motion.button

          whileHover={{ scale: 1.02 }}

          whileTap={{ scale: 0.95 }}

          disabled={disabled}

          onClick={() => onSwipe(true)}

          className="flex flex-col sm:flex-row
                     items-center justify-center
                     gap-3 bg-[#FFCF00]
                     border-2 border-[#FFCF00]
                     rounded-md py-4 px-3
                     font-bold
                     hover:bg-yellow-300"
        >

          <BrickHeart size={30} />

          Love this build

        </motion.button>

      </div>


      {/* Reset preferences */}

      <div className="flex justify-center mt-5">

        <button

          onClick={onReset}

          disabled={disabled}

          className="flex items-center gap-2
                     text-sm text-gray-500
                     hover:text-[#D01012]"
        >

          <RotateCcw size={16} />

          Reset preferences

        </button>

      </div>

    </div>
  );
}
