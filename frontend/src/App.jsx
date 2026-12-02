
import {
  useState,
  useEffect,
  useCallback,
  useRef
} from "react";

import Home from "./components/Home";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import Discover from "./components/Discover";
import Explore from "./components/Explore";
import Insights from "./components/Insights";
import BrickLoader from "./components/BrickLoader";

import {
  BrickIcon,
  BrickHeart
} from "./components/BrickIcons";

import {
  createSession,
  getRecommendation,
  sendFeedback,
  getCollection,
  resetPreferences,
  removeSavedSet,
  resolveImage
} from "./services/api";


export default function App() {

  const [sessionId, setSessionId] = useState(null);
  const [item, setItem] = useState(null);
  const [stats, setStats] = useState(null);

  const [activeTab, setActiveTab] = useState("Home");

  const [exploreQuery, setExploreQuery] = useState("");
  const [exploreMode, setExploreMode] = useState("keyword");
  const [exploreKey, setExploreKey] = useState(0);

  const [collection, setCollection] = useState([]);
  const [collectionLoading, setCollectionLoading] = useState(false);
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [collectionSort, setCollectionSort] = useState("name");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const busy = useRef(false);
  const initialization = useRef(null);


  const navigate = useCallback(tab => {

    if (tab === "Explore") {
      setExploreQuery("");
      setExploreMode("keyword");
      setExploreKey(previous => previous + 1);
    }

    setActiveTab(tab);

    window.scrollTo({
      top: 0,
      behavior: "instant"
    });

  }, []);


  const openExplore = useCallback((
    query = "",
    mode = "keyword"
  ) => {

    setExploreQuery(query);
    setExploreMode(mode);
    setExploreKey(previous => previous + 1);
    setActiveTab("Explore");

    window.scrollTo({
      top: 0,
      behavior: "instant"
    });

  }, []);


  // Restore persistent session

  useEffect(() => {

    let active = true;

    if (!initialization.current) {

      initialization.current = (async () => {

        const savedSessionId = localStorage.getItem(
          "brickmatch_session"
        );

        if (savedSessionId) {

          try {

            const data = await getRecommendation(
              savedSessionId
            );

            return {
              sessionId: savedSessionId,
              data
            };

          } catch (err) {

            if (err.response?.status !== 404) {
              throw err;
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
          data
        };

      })();

    }

    initialization.current

      .then(({ sessionId, data }) => {

        if (!active) return;

        console.log("BrickMatch initialized:", data);

        setSessionId(sessionId);
        setItem(data.recommendation ?? null);
        setStats(data.stats ?? null);
        setError("");

      })

      .catch(err => {

        console.error(
          "BrickMatch initialization failed:",
          err.response?.data || err.message
        );

        if (active) {

          const detail = err.response?.data?.detail;

          setError(
            typeof detail === "string"
              ? detail
              : "Cannot connect to BrickMatch API."
          );

        }

      })

      .finally(() => {

        if (active) {
          setLoading(false);
        }

      });

    return () => {
      active = false;
    };

  }, []);


  // Submit recommendation feedback

  const handleSwipe = useCallback(async liked => {

    if (!item || !sessionId || busy.current) {
      return;
    }

    busy.current = true;

    setLoading(true);
    setError("");

    try {

      const data = await sendFeedback(
        sessionId,
        item.set_num,
        liked
      );

      setItem(data.recommendation ?? null);
      setStats(data.stats ?? null);

    } catch (err) {

      console.error("Feedback failed:", err);

      setError("Failed to submit feedback.");

    } finally {

      busy.current = false;
      setLoading(false);

    }

  }, [item, sessionId]);


  // Keyboard controls

  useEffect(() => {

    const handleKey = event => {

      if (
        activeTab !== "Discover" ||
        event.repeat ||
        busy.current
      ) {
        return;
      }

      if (
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(
          event.target?.tagName
        ) ||
        event.target?.isContentEditable
      ) {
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


  // Load collection

  useEffect(() => {

    if (activeTab !== "Collection" || !sessionId) {
      return;
    }

    let active = true;

    setCollectionLoading(true);
    setError("");

    getCollection(sessionId)

      .then(data => {

        if (active) {
          setCollection(data.collection ?? []);
        }

      })

      .catch(err => {

        console.error("Collection failed:", err);

        if (active) {
          setError("Unable to load collection.");
        }

      })

      .finally(() => {

        if (active) {
          setCollectionLoading(false);
        }

      });

    return () => {
      active = false;
    };

  }, [activeTab, sessionId]);


  // Remove bookmark

  const handleRemoveSaved = async lego => {

    if (!sessionId || busy.current) return;

    busy.current = true;
    setCollectionLoading(true);

    try {

      await removeSavedSet(
        sessionId,
        lego.set_num
      );

      const data = await getCollection(sessionId);

      setCollection(data.collection ?? []);

    } catch (err) {

      console.error(err);
      setError("Unable to remove saved set.");

    } finally {

      busy.current = false;
      setCollectionLoading(false);

    }

  };


  // Reset learned preferences

  const handleReset = async () => {

    if (!sessionId || busy.current) return;

    if (!window.confirm(
      "Reset all learned preferences? Your swipe history will be cleared."
    )) {
      return;
    }

    busy.current = true;

    setLoading(true);
    setError("");

    try {

      await resetPreferences(sessionId);

      const data = await getRecommendation(sessionId);

      setItem(data.recommendation ?? null);
      setStats(data.stats ?? null);

      const saved = await getCollection(sessionId);

      setCollection(saved.collection ?? []);

    } catch (err) {

      console.error(err);
      setError("Unable to reset preferences.");

    } finally {

      busy.current = false;
      setLoading(false);

    }

  };


  // Filter and sort collection

  const visibleCollection = collection

    .filter(lego => {

      if (collectionFilter === "saved") {
        return lego.saved;
      }

      if (collectionFilter === "liked") {
        return lego.liked;
      }

      return true;

    })

    .sort((a, b) => {

      if (collectionSort === "newest") {
        return Number(b.year) - Number(a.year);
      }

      if (collectionSort === "pieces") {
        return Number(b.num_parts) - Number(a.num_parts);
      }

      return String(a.name).localeCompare(String(b.name));

    });


  return (

    <div className="min-h-screen flex flex-col bg-white">

      <Navbar
        activeTab={activeTab}
        setActiveTab={navigate}
      />

      {error && (

        <div className="max-w-7xl w-full mx-auto px-5 mt-5">

          <div
            role="alert"
            className="bg-red-50 border-l-4 border-[#D01012] text-red-700 p-4 flex justify-between items-center gap-4"
          >

            <span>{error}</span>

            <button
              className="font-bold underline"
              onClick={() => {

                if (!sessionId) {
                  window.location.reload();
                } else {
                  setError("");
                }

              }}
            >

              {!sessionId ? "Retry connection" : "Dismiss"}

            </button>

          </div>

        </div>

      )}


      <div className="flex-1">

        {activeTab === "Home" && (

          <Home
            onNavigate={navigate}
            onExplore={openExplore}
            featuredSet={item}
          />

        )}


        {activeTab === "Discover" && (

          <Discover
            item={item}
            stats={stats}
            loading={loading}
            error={error}
            sessionId={sessionId}
            onSwipe={handleSwipe}
            onReset={handleReset}
          />

        )}


        {activeTab === "Explore" && (

          <Explore
            key={exploreKey}
            sessionId={sessionId}
            onStatsUpdate={setStats}
            initialQuery={exploreQuery}
            initialMode={exploreMode}
          />

        )}


        {activeTab === "Collection" && (

          <main>

            <section className="bg-[#D01012] text-white brick-pattern">

              <div className="max-w-7xl mx-auto px-6 py-12 flex items-center justify-between gap-6">

                <div>

                  <p className="text-xs font-bold tracking-widest">
                    BUILDS YOU LOVE
                  </p>

                  <h1 className="text-4xl sm:text-5xl font-bold mt-4">
                    Your collection.
                  </h1>

                  <p className="text-red-100 mt-4">
                    All your favorite builds in one place.
                  </p>

                </div>

                <div className="hidden sm:block">
                  <BrickHeart size={100} color="#FFCF00" />
                </div>

              </div>

            </section>


            <section className="max-w-7xl mx-auto px-5 py-10">

              <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

                <h2 className="text-2xl font-bold">
                  My favorite builds
                </h2>

                <span className="text-gray-500 text-sm">
                  {visibleCollection.length} of {collection.length} sets
                </span>

              </div>


              <div className="flex flex-wrap gap-3 mb-8">

                {[
                  ["all", "All builds"],
                  ["saved", "Saved"],
                  ["liked", "Liked"]
                ].map(([value, label]) => (

                  <button
                    key={value}
                    onClick={() => setCollectionFilter(value)}
                    className={`px-5 py-3 rounded-md border font-bold ${
                      collectionFilter === value
                        ? "bg-[#FFCF00] border-[#FFCF00]"
                        : "bg-white border-gray-300"
                    }`}
                  >

                    {label}

                  </button>

                ))}

                <select
                  value={collectionSort}
                  onChange={e => setCollectionSort(e.target.value)}
                  className="ml-auto border border-gray-300 rounded-md px-4 py-3 bg-white"
                >

                  <option value="name">Name: A to Z</option>
                  <option value="newest">Newest first</option>
                  <option value="pieces">Most pieces</option>

                </select>

              </div>


              {(collectionLoading || (loading && !sessionId)) ? (

                <BrickLoader message="Loading your collection..." />

              ) : !sessionId ? (

                <p className="text-center py-16 text-gray-600">
                  Connect to BrickMatch to view your collection.
                </p>

              ) : visibleCollection.length === 0 ? (

                <div className="bg-gray-100 text-center rounded-md p-12">

                  <div className="flex justify-center">
                    <BrickHeart size={90} />
                  </div>

                  <h2 className="text-2xl font-bold mt-6">
                    No builds here yet.
                  </h2>

                  <p className="text-gray-600 mt-3">
                    Discover and save LEGO sets you love.
                  </p>

                  <button
                    onClick={() => navigate("Discover")}
                    className="lego-button mt-6"
                  >
                    Discover builds
                  </button>

                </div>

              ) : (

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

                  {visibleCollection.map(lego => (

                    <article
                      key={lego.set_num}
                      className="lego-product-card flex flex-col overflow-hidden"
                    >

                      <div className="flex items-center justify-between p-4">

                        <span className="bg-[#FFCF00] text-xs font-bold px-3 py-2">

                          {lego.saved ? "SAVED BUILD" : "LIKED BUILD"}

                        </span>

                        <BrickHeart size={28} />

                      </div>


                      <div className="h-56 p-5 flex items-center justify-center">

                        {resolveImage(lego.image_url) ? (

                          <img
                            src={resolveImage(lego.image_url)}
                            alt={lego.name}
                            loading="lazy"
                            className="max-w-full max-h-full object-contain"
                          />

                        ) : (

                          <BrickIcon size={80} color="#FFCF00" />

                        )}

                      </div>


                      <div className="grid grid-cols-2 border-y border-gray-200 py-4">

                        <div className="text-center border-r border-gray-200">

                          <BrickIcon size={28} className="mx-auto" />

                          <p className="font-bold mt-2">
                            {Number(lego.num_parts ?? 0).toLocaleString()}
                          </p>

                          <p className="text-xs text-gray-500">
                            Pieces
                          </p>

                        </div>

                        <div className="text-center">

                          <p className="text-xs text-gray-500 mt-2">
                            Released
                          </p>

                          <p className="font-bold mt-2">
                            {lego.year ?? "—"}
                          </p>

                        </div>

                      </div>


                      <div className="p-5 flex flex-col flex-1">

                        <p className="text-xs font-bold uppercase text-[#006DB7]">
                          {lego.theme}
                        </p>

                        <h3 className="text-lg font-bold mt-3">
                          {lego.name}
                        </h3>

                        <p className="text-xs text-gray-500 mt-2">
                          Set #{lego.set_num}
                        </p>

                        <div className="mt-auto pt-5">

                          <button
                            onClick={() => openExplore(lego.set_num)}
                            className="lego-button w-full"
                          >
                            Explore this set
                          </button>

                          {lego.saved && (

                            <button
                              onClick={() => handleRemoveSaved(lego)}
                              className="w-full text-sm text-[#D01012] font-bold mt-3 py-2"
                            >
                              Remove bookmark
                            </button>

                          )}

                        </div>

                      </div>

                    </article>

                  ))}

                </div>

              )}

            </section>

          </main>

        )}


        {activeTab === "Insights" && (

          sessionId ? (

            <Insights
              sessionId={sessionId}
              onExplore={openExplore}
              onNavigate={navigate}
            />

          ) : loading ? (

            <BrickLoader message="Preparing your AI insights..." />

          ) : (

            <p className="text-center py-20 text-gray-600">
              Connect to BrickMatch to view your insights.
            </p>

          )

        )}

      </div>

      <Footer onNavigate={navigate} />

    </div>

  );

}
