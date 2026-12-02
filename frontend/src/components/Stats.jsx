
import { Heart, X, Layers, Brain } from "lucide-react";

export default function Stats({ stats }) {
  if (!stats) return null;

  const items = [
    {
      label: "Liked",
      value: stats.likes,
      icon: Heart,
      color: "text-green-600",
    },
    {
      label: "Passed",
      value: stats.dislikes,
      icon: X,
      color: "text-red-500",
    },
    {
      label: "Remaining",
      value: stats.remaining_sets,
      icon: Layers,
      color: "text-blue-600",
    },
    {
      label: "AI Model",
      value: stats.model_trained
        ? "Active"
        : "Learning",
      icon: Brain,
      color: "text-purple-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4
                    gap-3 mt-6">

      {items.map(({ label, value, icon: Icon, color }) => (
        <div
          key={label}
          className="bg-white rounded-2xl p-4
                     border border-gray-200"
        >
          <Icon size={19} className={color} />

          <p className="text-2xl font-bold mt-2">
            {value}
          </p>

          <p className="text-xs text-gray-500">
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}
