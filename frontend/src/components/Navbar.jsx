
import {
  Blocks,
  Compass,
  Search,
  Heart,
  BarChart3
} from "lucide-react";

export default function Navbar({
  activeTab,
  setActiveTab
}) {

  const tabs = [
    { name: "Discover", icon: Compass },
    { name: "Explore", icon: Search },
    { name: "Collection", icon: Heart },
    { name: "Insights", icon: BarChart3 },
  ];

  return (

    <header className="bg-white border-b border-gray-200">

      <div className="max-w-6xl mx-auto px-5 py-5
                      flex flex-wrap items-center
                      justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="bg-yellow-400 p-2.5 rounded-xl">
            <Blocks size={27} />
          </div>

          <span className="text-2xl font-black tracking-tight">
            brickmatch.
          </span>

        </div>

        <nav className="flex items-center gap-2">

          {tabs.map(({ name, icon: Icon }) => (

            <button
              key={name}
              aria-label={name}
              onClick={() => setActiveTab(name)}
              className={`flex items-center gap-2
                          px-4 py-2 rounded-xl
                          text-sm font-semibold transition ${
                activeTab === name
                  ? "bg-black text-white"
                  : "text-gray-500 hover:bg-gray-100"
              }`}
            >

              <Icon size={18} />

              <span className="hidden sm:inline">
                {name}
              </span>

            </button>

          ))}

        </nav>

      </div>

    </header>
  );
}
