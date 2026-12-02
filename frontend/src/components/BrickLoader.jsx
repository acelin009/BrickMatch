
import { BrickIcon } from "./BrickIcons";

export default function BrickLoader({
  message = "Finding your next build..."
}) {

  const colors = [
    "#D01012",
    "#FFCF00",
    "#006DB7",
    "#00852B"
  ];

  return (
    <div
      role="status"
      className="flex flex-col items-center
                 justify-center py-24 gap-6"
    >

      <div className="flex items-center gap-2">

        {colors.map((color, index) => (

          <div
            key={color}
            className="brick-loading"
            style={{
              animationDelay: `${index * 0.15}s`
            }}
          >

            <BrickIcon
              size={45}
              color={color}
            />

          </div>

        ))}

      </div>

      <p className="font-bold text-gray-700">
        {message}
      </p>

      <p className="text-sm text-gray-500">
        Building your personalized experience
      </p>

    </div>
  );
}
