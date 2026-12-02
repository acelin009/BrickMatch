
import {
  Github,
  ExternalLink
} from "lucide-react";

import { BrickIcon } from "./BrickIcons";


export default function Footer({
  onNavigate
}) {

  return (
    <footer className="bg-[#201D48]
                       text-white">

      <div className="max-w-[1400px] mx-auto
                      px-6 lg:px-12 py-12">

        <div className="grid grid-cols-1
                        sm:grid-cols-2
                        lg:grid-cols-4 gap-10">

          <div>

            <div className="flex items-center gap-3">

              <div className="bg-[#D01012]
                              p-2 rounded-md">

                <BrickIcon
                  size={38}
                  color="#FFFFFF"
                />

              </div>

              <h2 className="text-xl font-black">
                BRICKMATCH
              </h2>

            </div>

            <p className="text-sm text-gray-300
                          leading-relaxed mt-5">

              An AI-powered discovery platform
              built for brick enthusiasts.

            </p>

          </div>


          <div>

            <h3 className="font-bold mb-5">
              DISCOVER
            </h3>

            <div className="flex flex-col
                            items-start gap-4
                            text-sm">

              {[
                "Home",
                "Discover",
                "Explore",
                "Collection",
                "Insights"
              ].map(tab => (

                <button
                  key={tab}
                  onClick={() => onNavigate(tab)}
                  className="hover:underline"
                >
                  {tab}
                </button>

              ))}

            </div>

          </div>


          <div>

            <h3 className="font-bold mb-5">
              TECHNOLOGY
            </h3>

            <div className="space-y-4
                            text-sm text-gray-300">

              <p>OpenAI CLIP</p>
              <p>FAISS Vector Search</p>
              <p>Logistic Regression</p>
              <p>FastAPI & PostgreSQL</p>
              <p>React & Tailwind CSS</p>

            </div>

          </div>


          <div>

            <h3 className="font-bold mb-5">
              PROJECT
            </h3>

            <a
              href="https://github.com/acelin009/BrickMatch"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center
                         gap-3 text-sm
                         hover:underline"
            >

              <Github size={20} />

              GitHub repository

            </a>

            <a
              href="https://rebrickable.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center
                         gap-3 text-sm mt-5
                         hover:underline"
            >

              <ExternalLink size={18} />

              Rebrickable catalogue

            </a>

          </div>

        </div>


        <div className="border-t border-white/20
                        mt-10 pt-6 text-xs
                        text-gray-300
                        leading-relaxed">

          <p>
            © {new Date().getFullYear()} BrickMatch.
            Independent educational fan project.
          </p>

          <p className="mt-3">

            LEGO is a trademark of the LEGO Group.
            BrickMatch is not affiliated with,
            sponsored by, or endorsed by the LEGO Group.

          </p>

        </div>

      </div>

    </footer>
  );
}
