
import { X } from "lucide-react";

import {
  BrickIcon,
  BrickHeart,
  BrickChart
} from "./BrickIcons";


export default function Stats({ stats }) {

  if (!stats) return null;

  const items = [

    {
      label: "Loved builds",
      value: stats.likes,
      icon: BrickHeart,
      color: "#D01012"
    },

    {
      label: "Passed builds",
      value: stats.dislikes,
      icon: X,
      color: "#006DB7"
    },

    {
      label: "Still to discover",
      value: stats.remaining_sets,
      icon: BrickIcon,
      color: "#F57C00"
    },

    {
      label: "Your AI model",
      value: stats.model_trained
        ? "Active"
        : "Learning",
      icon: BrickChart,
      color: "#00852B"
    }

  ];

  return (

    <div className="grid grid-cols-2
                    sm:grid-cols-4
                    gap-3 mt-8">

      {items.map(({
        label,
        value,
        icon: Icon,
        color
      }) => (

        <div

          key={label}

          className="bg-[#F5F5F5]
                     border border-gray-200
                     rounded-md overflow-hidden"
        >

          <div
            style={{
              backgroundColor: color
            }}
            className="h-1.5"
          />

          <div className="p-4 text-center">

            <div className="flex justify-center">

              <Icon
                size={30}
                color={color}
              />

            </div>

            <p className="text-xl font-bold mt-3">

              {typeof value === "number"
                ? value.toLocaleString()
                : value}

            </p>

            <p className="text-xs
                          text-gray-600 mt-2">

              {label}

            </p>

          </div>

        </div>

      ))}

    </div>
  );
}
