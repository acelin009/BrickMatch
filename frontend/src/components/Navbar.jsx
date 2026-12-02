
import { useState } from "react";

import {
  Menu,
  X,
  ChevronRight
} from "lucide-react";

import {
  BrickIcon,
  BrickHeart,
  BrickSearch,
  BrickChart
} from "./BrickIcons";


export default function Navbar({
  activeTab,
  setActiveTab
}) {

  const [mobileMenu, setMobileMenu] = useState(false);

  const tabs = [
    {
      name: "Home",
      icon: BrickIcon
    },
    {
      name: "Discover",
      icon: BrickIcon
    },
    {
      name: "Explore",
      icon: BrickSearch
    },
    {
      name: "Collection",
      icon: BrickHeart
    },
    {
      name: "Insights",
      icon: BrickChart
    }
  ];

  const navigate = (tab) => {
    setActiveTab(tab);
    setMobileMenu(false);

    window.scrollTo({
      top: 0,
      behavior: "auto"
    });
  };

  return (
    <header className="sticky top-0 z-40">

      {/* Announcement strip */}

      <div className="bg-white text-center
                      text-xs sm:text-sm py-3 px-4">

        Discover your next favorite build with AI

      </div>


      {/* Main yellow navigation */}

      <div className="bg-[#FFCF00]">

        <div className="max-w-[1500px] mx-auto
                        px-5 lg:px-10 py-4
                        flex items-center
                        justify-between gap-8">

          <button
            onClick={() => navigate("Home")}
            className="flex items-center gap-3
                       shrink-0"
            aria-label="BrickMatch home"
          >

            <div className="bg-[#D01012]
                            rounded-md p-2
                            border-2 border-black">

              <BrickIcon
                size={38}
                color="#FFFFFF"
              />

            </div>

            <div className="text-left">

              <span className="block text-xl
                               sm:text-2xl
                               font-black
                               tracking-tight">
                BRICKMATCH
              </span>

              <span className="block text-[9px]
                               font-bold
                               tracking-[0.18em]">
                BUILD. DISCOVER. MATCH.
              </span>

            </div>

          </button>


          {/* Desktop navigation */}

          <nav className="hidden lg:flex
                          items-center gap-8">

            {tabs.map(({ name }) => (

              <button
                key={name}
                onClick={() => navigate(name)}
                className={`uppercase text-sm
                            font-bold py-3
                            border-b-4 transition ${
                  activeTab === name
                    ? "border-black"
                    : "border-transparent hover:border-black"
                }`}
              >
                {name}
              </button>

            ))}

          </nav>


          {/* Quick actions */}

          <div className="flex items-center gap-4">

            <button
              onClick={() => navigate("Explore")}
              aria-label="Search LEGO sets"
              className="hidden sm:flex bg-white
                         rounded-full w-12 h-12
                         items-center justify-center
                         hover:scale-105"
            >
              <BrickSearch size={28} />
            </button>

            <button
              onClick={() => navigate("Collection")}
              aria-label="Your collection"
              className="hidden sm:block
                         hover:scale-110"
            >
              <BrickHeart size={30} />
            </button>

            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="lg:hidden p-2"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenu}
            >
              {mobileMenu
                ? <X size={28} />
                : <Menu size={28} />
              }
            </button>

          </div>

        </div>

      </div>


      {/* Mobile navigation */}

      {mobileMenu && (

        <nav className="lg:hidden bg-white
                        border-b border-gray-200
                        shadow-lg">

          {tabs.map(({ name, icon: Icon }) => (

            <button
              key={name}
              onClick={() => navigate(name)}
              className={`w-full flex items-center
                          gap-4 px-6 py-4
                          border-b border-gray-100
                          text-left font-bold ${
                activeTab === name
                  ? "bg-yellow-50"
                  : "bg-white"
              }`}
            >

              <Icon size={28} />

              {name}

              <ChevronRight
                size={18}
                className="ml-auto"
              />

            </button>

          ))}

        </nav>

      )}

    </header>
  );
}
