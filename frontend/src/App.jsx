
import {
  useState,
  useEffect,
  useCallback,
  useRef
} from "react";
import Home from "./components/Home";
import Footer from "./components/Footer";
import { AnimatePresence } from "framer-motion";
import { LoaderCircle, Sparkles } from "lucide-react";
import Insights from "./components/Insights";
import Navbar from "./components/Navbar";
import LegoCard from "./components/LegoCard";
import SwipeActions from "./components/SwipeActions";
import Stats from "./components/Stats";
import Explore from "./components/Explore";
import {
  API_URL,
  createSession,
  getRecommendation,
  sendFeedback,
  getCollection,
  resetPreferences
} from "./services/api";

export default function App() {
  const [sessionId, setSessionId] = useState(null);
  const [item, setItem] = useState(null);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState("Home");
  const [exploreQuery, setExploreQuery] = useState("");
  const [exploreMode, setExploreMode] = useState("keyword");
  const [collection, setCollection] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const busy = useRef(false);
  const initialization = useRef(null);
  const openExplore = (query = "", mode = "keyword") => {
    setExploreQuery(query);
    setExploreMode(mode);
    setActiveTab("Explore");

    window.scrollTo({
      top: 0,
      behavior: "auto"
    });
  };
  useEffect(() => {
    let active = true;

    if (!initialization.current) {
      
      initialization.current = (async () => {

        let savedSessionId = localStorage.getItem(
          "brickmatch_session"
        );

        if (savedSessionId) {

          try {

            const data = await getRecommendation(
              savedSessionId
            );

            return {
              sessionId: savedSessionId,
              data,
            };

          } catch (error) {

            if (error.response?.status !== 404) {
              throw error;
            }

            localStorage.removeItem(
              "brickmatch_session"
            );
          }
        }

        const session = await createSession();

        localStorage.setItem(
          "brickmatch_session",
          session.session_id
        );

        const data = await getRecommendation(
          session.session_id
        );

        return {
          sessionId: session.session_id,
          data,
        };

      })();
    }

    initialization.current
      .then(({ sessionId, data }) => {
        if (!active) return;

        setSessionId(sessionId);
        setItem(data.recommendation);
        setStats(data.stats);
      })
      .catch(() => {
        if (active) {
          setError("Cannot connect to BrickMatch API.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSwipe = useCallback(async (liked) => {
    if (!item || !sessionId || busy.current) return;

    busy.current = true;
    setLoading(true);
    setError("");

    try {
      const data = await sendFeedback(
        sessionId,
        item.set_num,
        liked
      );

      setItem(data.recommendation);
      setStats(data.stats);

    } catch {
      setError("Failed to submit feedback.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [item, sessionId]);

  useEffect(() => {
    const handleKey = (event) => {
      if (activeTab !== "Discover" || event.repeat) {
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleSwipe(true);
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handleSwipe(false);
      }
    };

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [handleSwipe, activeTab]);


  useEffect(() => {

    if (activeTab !== "Collection" || !sessionId) {
      return;
    }

    let active = true;

    getCollection(sessionId)
      .then(data => {

        if (active) {
          setCollection(data.collection);
        }

      })
      .catch(() => {

        if (active) {
          setError("Unable to load collection.");
        }

      });

    return () => {
      active = false;
    };

  }, [activeTab, sessionId]);


  const handleReset = async () => {
    if (!sessionId || busy.current) return;

    if (!window.confirm("Reset all your preferences?")) {
      return;
    }

    busy.current = true;
    setLoading(true);
    setError("");

    try {
      await resetPreferences(sessionId);

      const data = await getRecommendation(sessionId);

      setItem(data.recommendation);
      setStats(data.stats);
      setCollection([]);

    } catch {
      setError("Unable to reset preferences.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {error && (
        <div className="max-w-xl mx-auto mt-5
                        bg-red-100 text-red-700
                        rounded-xl p-4">
          {error}
          {!sessionId && (
            <button
              className="ml-3 underline"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {activeTab === "Home" && (
        <Home
          onNavigate={setActiveTab}
          onExplore={openExplore}
          featuredSet={item}
        />
      )}

      {activeTab === "Discover" && (
        <main className="max-w-xl mx-auto px-5 py-8">

          <div className="flex items-center gap-2
                          text-xs font-bold tracking-widest
                          text-gray-500 uppercase">
            <Sparkles size={16} />
            AI-powered discovery
          </div>

          <h1 className="text-5xl font-black
                         tracking-tighter mt-3">
            Discover.
          </h1>

          <p className="text-gray-500 mt-2 mb-7">
            Find your next favorite build.
          </p>

          <AnimatePresence mode="wait">
            {item && (
              <LegoCard
                key={item.set_num}
                item={item}
                onSwipe={handleSwipe}
                disabled={loading}
              />
            )}
          </AnimatePresence>

          {loading && !item && (
            <div className="h-96 flex items-center
                            justify-center">
              <LoaderCircle
                className="animate-spin"
                size={36}
              />
            </div>
          )}

          {!item && !loading && !error && (
            <div className="bg-white rounded-3xl
                            p-10 text-center">
              You've explored every LEGO set!
            </div>
          )}

          <SwipeActions
            onSwipe={handleSwipe}
            onReset={handleReset}
            disabled={loading || !sessionId}
          />

          <p className="text-center text-xs
                        text-gray-400 mt-5">
            Drag the card or use your arrow keys
          </p>

          <Stats stats={stats} />

        </main>
      )}

      {activeTab === "Collection" && (
        <main className="max-w-6xl mx-auto px-5 py-10">

          <h1 className="text-5xl font-black
                         tracking-tighter">
            Collection.
          </h1>

          <p className="text-gray-500 mt-2 mb-8">
            Your favorite LEGO sets.
          </p>

          {collection.length === 0 && (
            <p className="text-gray-500">
              Like some LEGO sets to start your collection.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2
                          lg:grid-cols-3 gap-5">

            {collection.map((lego) => (
              <div
                key={lego.set_num}
                className="bg-white rounded-2xl
                           border border-gray-200 p-5"
              >
                <img
                  src={
                    lego.image_url.startsWith("http")
                      ? lego.image_url
                      : `${API_URL}${lego.image_url}`
                  }
                  alt={lego.name}
                  className="w-full h-48 object-contain"
                />

                <h2 className="font-bold text-lg mt-4">
                  {lego.name}
                </h2>

                <p className="text-sm text-gray-500">
                  {lego.theme} · {lego.num_parts} pieces
                </p>
              </div>
            ))}

          </div>
        </main>
      )}

      {activeTab === "Explore" && (
        <Explore
          key={`${exploreQuery}-${exploreMode}`}
          sessionId={sessionId}
          onStatsUpdate={setStats}
          initialQuery={exploreQuery}
          initialMode={exploreMode}
        />
      )}

      {activeTab === "Insights" && (
        <Insights sessionId={sessionId} />
      )}

      <Footer onNavigate={setActiveTab} />

    </div>
  );
}
