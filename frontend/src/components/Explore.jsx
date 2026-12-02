
import {
  useState,
  useEffect,
  useMemo,
  useRef
} from "react";

import {
  Search,
  Sparkles,
  Camera,
  Calendar,
  SlidersHorizontal,
  X,
  ExternalLink,
  ChevronRight,
  Heart
} from "lucide-react";

import {
  BrickIcon,
  BrickHeart,
  BrickSearch
} from "./BrickIcons";

import BrickLoader from "./BrickLoader";
import ImageSearch from "./ImageSearch";

import {
  resolveImage,
  searchSets,
  semanticSearch,
  getSimilarSets,
  getThemes,
  saveSet,
  removeSavedSet,
  getCollection
} from "../services/api";


function ProductImage({ item, className = "" }) {

  const [failed, setFailed] = useState(false);

  const url = resolveImage(item?.image_url);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!url || failed) {

    return (

      <div className="w-full h-full flex items-center justify-center">

        <BrickIcon size={80} color="#FFCF00" />

      </div>

    );

  }

  return (

    <img
      src={url}
      alt={item.name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />

  );

}


function SetCard({
  item,
  saved,
  saving,
  canSave,
  onSelect,
  onSave
}) {

  return (

    <article className="lego-product-card flex flex-col overflow-hidden">

      <div className="flex items-start justify-between gap-3 p-4">

        <span className="bg-[#FFCF00] text-xs font-bold px-3 py-2">

          {item.theme || "LEGO"}

        </span>

        <button
          type="button"
          disabled={saving || !canSave}
          onClick={() => onSave(item)}
          aria-label={saved ? "Remove bookmark" : "Save set"}
          aria-pressed={saved}
          className="p-2 hover:bg-gray-100 rounded-full"
        >

          {saved ? (

            <BrickHeart size={28} />

          ) : (

            <Heart size={26} className="text-[#006DB7]" />

          )}

        </button>

      </div>


      <button
        type="button"
        onClick={() => onSelect(item)}
        className="h-56 p-5 flex items-center justify-center"
      >

        <ProductImage
          item={item}
          className="max-w-full max-h-full object-contain"
        />

      </button>


      <div className="grid grid-cols-2 border-y border-gray-200 py-4">

        <div className="text-center border-r border-gray-200">

          <BrickIcon size={30} className="mx-auto" />

          <p className="font-bold mt-2">

            {Number(item.num_parts ?? 0).toLocaleString()}

          </p>

          <p className="text-xs text-gray-500">Pieces</p>

        </div>

        <div className="text-center">

          <Calendar
            size={28}
            className="mx-auto text-[#006DB7]"
          />

          <p className="font-bold mt-2">

            {item.year ?? "—"}

          </p>

          <p className="text-xs text-gray-500">Released</p>

        </div>

      </div>


      <div className="p-5 flex flex-col flex-1">

        <p className="text-xs text-gray-500">

          Set #{item.set_num}

        </p>

        <h2 className="font-bold text-lg mt-2">

          {item.name}

        </h2>

        <div className="mt-auto pt-5">

          <button
            type="button"
            onClick={() => onSelect(item)}
            className="lego-button w-full"
          >

            View set

            <ChevronRight size={18} />

          </button>

        </div>

      </div>

    </article>

  );

}


export default function Explore({
  sessionId,
  onStatsUpdate,
  initialQuery = "",
  initialMode = "keyword"
}) {

  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState(initialMode);

  const [results, setResults] = useState([]);
  const [themes, setThemes] = useState([]);

  const [theme, setTheme] = useState("");
  const [minYear, setMinYear] = useState("");
  const [maxYear, setMaxYear] = useState("");
  const [minParts, setMinParts] = useState("");
  const [maxParts, setMaxParts] = useState("");

  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState("relevance");

  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [similarError, setSimilarError] = useState("");

  const [savedSets, setSavedSets] = useState([]);
  const [saving, setSaving] = useState(false);
  const [collectionReady, setCollectionReady] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const searchRequest = useRef(0);
  const similarRequest = useRef(0);
  const saveBusy = useRef(false);
  const modeRef = useRef(initialMode);


  // Load themes

  useEffect(() => {

    let active = true;

    getThemes()

      .then(data => {

        if (active) {
          setThemes(data.themes ?? []);
        }

      })

      .catch(console.error);

    return () => {
      active = false;
    };

  }, []);


  // Load saved bookmarks

  useEffect(() => {

    if (!sessionId) return;

    let active = true;

    setCollectionReady(false);

    getCollection(sessionId)

      .then(data => {

        if (active) {

          setSavedSets(data.saved_numbers ?? []);
          setCollectionReady(true);

        }

      })

      .catch(err => {

        console.error(err);

        if (active) {
          setSaveMessage("Unable to load saved sets.");
        }

      });

    return () => {
      active = false;
    };

  }, [sessionId]);


  // Load initial catalogue results

  useEffect(() => {

    if (initialMode !== "keyword") return;

    let active = true;

    const requestId = ++searchRequest.current;

    setLoading(true);
    setSearched(true);

    searchSets(initialQuery, { limit: 60 })

      .then(data => {

        if (
          active &&
          requestId === searchRequest.current
        ) {
          setResults(data.results ?? []);
        }

      })

      .catch(err => {

        console.error(err);

        if (
          active &&
          requestId === searchRequest.current
        ) {
          setError("Unable to load LEGO sets.");
        }

      })

      .finally(() => {

        if (
          active &&
          requestId === searchRequest.current
        ) {
          setLoading(false);
        }

      });

    return () => {
      active = false;
    };

  }, [initialQuery, initialMode]);


  // Modal keyboard and scroll behavior

  useEffect(() => {

    if (!selected) return;

    const handleEscape = event => {

      if (event.key === "Escape") {

        similarRequest.current += 1;
        setSelected(null);

      }

    };

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleEscape);

    return () => {

      document.body.style.overflow = previousOverflow;

      window.removeEventListener(
        "keydown",
        handleEscape
      );

    };

  }, [selected]);


  const changeMode = nextMode => {

    if (nextMode === mode) return;

    searchRequest.current += 1;

    modeRef.current = nextMode;

    setMode(nextMode);
    setResults([]);
    setSearched(false);
    setLoading(false);
    setError("");
    setSortBy("relevance");

  };


  // Keyword and semantic search

  const handleSearch = async (
    event,
    overrideQuery,
    clear = false
  ) => {

    event?.preventDefault();

    const searchQuery = overrideQuery ?? query;

    if (mode === "semantic" && !searchQuery.trim()) {
      return;
    }

    if (
      !clear &&
      mode === "keyword" &&
      minYear &&
      maxYear &&
      Number(minYear) > Number(maxYear)
    ) {

      setError("Minimum year cannot exceed maximum year.");
      return;

    }

    if (
      !clear &&
      mode === "keyword" &&
      minParts &&
      maxParts &&
      Number(minParts) > Number(maxParts)
    ) {

      setError("Minimum pieces cannot exceed maximum pieces.");
      return;

    }

    const requestId = ++searchRequest.current;

    setLoading(true);
    setSearched(true);
    setError("");
    setResults([]);

    try {

      const data = mode === "semantic"

        ? await semanticSearch(searchQuery)

        : await searchSets(searchQuery, {

            theme: clear ? undefined : theme || undefined,

            min_year: clear ? undefined : minYear || undefined,

            max_year: clear ? undefined : maxYear || undefined,

            min_parts: clear ? undefined : minParts || undefined,

            max_parts: clear ? undefined : maxParts || undefined,

            limit: 60

          });

      if (requestId === searchRequest.current) {

        setResults(data.results ?? []);

      }

    } catch (err) {

      console.error("Search error:", err);

      if (requestId === searchRequest.current) {

        const detail = err.response?.data?.detail;

        setError(
          typeof detail === "string"
            ? detail
            : "Search failed. Please try again."
        );

      }

    } finally {

      if (requestId === searchRequest.current) {
        setLoading(false);
      }

    }

  };


  // Sort returned products

  const sortedResults = useMemo(() => {

    const items = [...results];

    switch (sortBy) {

      case "name":

        return items.sort(
          (a, b) => String(a.name).localeCompare(String(b.name))
        );

      case "newest":

        return items.sort(
          (a, b) => Number(b.year) - Number(a.year)
        );

      case "oldest":

        return items.sort(
          (a, b) => Number(a.year) - Number(b.year)
        );

      case "pieces-high":

        return items.sort(
          (a, b) => Number(b.num_parts) - Number(a.num_parts)
        );

      case "pieces-low":

        return items.sort(
          (a, b) => Number(a.num_parts) - Number(b.num_parts)
        );

      default:

        return items;

    }

  }, [results, sortBy]);


  // Open product details

  const openSet = async item => {

    const requestId = ++similarRequest.current;

    setSelected(item);
    setSimilar([]);
    setSimilarError("");
    setSimilarLoading(true);
    setSaveMessage("");

    try {

      const data = await getSimilarSets(item.set_num);

      if (requestId === similarRequest.current) {
        setSimilar(data.results ?? []);
      }

    } catch (err) {

      console.error(err);

      if (requestId === similarRequest.current) {
        setSimilarError("Unable to load similar sets.");
      }

    } finally {

      if (requestId === similarRequest.current) {
        setSimilarLoading(false);
      }

    }

  };


  const closeSet = () => {

    similarRequest.current += 1;

    setSelected(null);
    setSimilar([]);
    setSaveMessage("");

  };


  // Wishlist actions

  const toggleSave = async item => {

    if (
      !sessionId ||
      !collectionReady ||
      saveBusy.current
    ) {
      return;
    }

    saveBusy.current = true;

    setSaving(true);
    setSaveMessage("");

    try {

      if (savedSets.includes(item.set_num)) {

        await removeSavedSet(
          sessionId,
          item.set_num
        );

        setSavedSets(previous =>
          previous.filter(id => id !== item.set_num)
        );

        setSaveMessage("Bookmark removed.");

      } else {

        const data = await saveSet(
          sessionId,
          item.set_num
        );

        setSavedSets(previous => [
          ...new Set([...previous, item.set_num])
        ]);

        if (data.stats) {
          onStatsUpdate?.(data.stats);
        }

        setSaveMessage(
          data.learned
            ? "Saved! Your AI preferences have been updated."
            : "Added to your collection!"
        );

      }

    } catch (err) {

      console.error(err);

      setSaveMessage("Unable to update collection.");

    } finally {

      saveBusy.current = false;
      setSaving(false);

    }

  };


  const clearFilters = () => {

    setTheme("");
    setMinYear("");
    setMaxYear("");
    setMinParts("");
    setMaxParts("");

    handleSearch(null, query, true);

  };


  const modes = [

    {
      id: "keyword",
      title: "Catalogue Search",
      description: "Name, theme or set number",
      icon: BrickSearch,
      color: "#FFF5CC"
    },

    {
      id: "semantic",
      title: "AI Search",
      description: "Describe your ideal build",
      icon: Sparkles,
      color: "#E5F3FF"
    },

    {
      id: "image",
      title: "Image Search",
      description: "Search with a photograph",
      icon: Camera,
      color: "#FDE8E8"
    }

  ];


  const canSave = Boolean(sessionId && collectionReady);


  return (

    <main className="bg-white">

      {/* Page banner */}

      <section className="bg-[#006DB7] text-white brick-pattern">

        <div className="max-w-7xl mx-auto px-6 py-12 flex items-center justify-between gap-6">

          <div>

            <p className="text-xs font-bold tracking-widest">

              A WORLD OF POSSIBILITIES

            </p>

            <h1 className="text-4xl sm:text-5xl font-bold mt-4">

              Explore LEGO sets.

            </h1>

            <p className="text-blue-100 mt-4">

              Find something extraordinary to build.

            </p>

          </div>

          <div className="hidden sm:block">

            <BrickIcon size={110} color="#FFCF00" />

          </div>

        </div>

      </section>


      <section className="max-w-7xl mx-auto px-5 py-10">

        {/* Search modes */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

          {modes.map(({
            id,
            title,
            description,
            icon: Icon,
            color
          }) => (

            <button
              key={id}
              type="button"
              onClick={() => changeMode(id)}
              aria-pressed={mode === id}
              style={{ backgroundColor: color }}
              className={`text-left p-5 rounded-md border-2 ${
                mode === id
                  ? "border-[#006DB7]"
                  : "border-transparent hover:border-gray-300"
              }`}
            >

              <Icon size={36} />

              <h2 className="font-bold text-lg mt-3">

                {title}

              </h2>

              <p className="text-xs text-gray-600 mt-2">

                {description}

              </p>

            </button>

          ))}

        </div>


        {/* Text search */}

        {mode !== "image" && (

          <form
            onSubmit={handleSearch}
            className="flex flex-wrap gap-3"
          >

            <div className="flex-1 min-w-[220px] flex items-center gap-3 border border-gray-300 rounded-md px-4">

              <Search size={22} className="text-gray-500" />

              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={
                  mode === "keyword"
                    ? "Search name, theme or set number..."
                    : "Describe your ideal LEGO set..."
                }
                className="w-full py-4 outline-none bg-transparent"
              />

              {query && (

                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >

                  <X size={20} />

                </button>

              )}

            </div>

            <button
              type="submit"
              disabled={
                loading ||
                (mode === "semantic" && !query.trim())
              }
              className="lego-button"
            >

              Search

            </button>

          </form>

        )}


        {/* Image search */}

        {mode === "image" && (

          <ImageSearch
            onResults={items => {

              if (modeRef.current !== "image") return;

              setResults(items ?? []);
              setSearched(Boolean(items?.length));
              setError("");

            }}
          />

        )}


        {/* Search suggestions */}

        {mode !== "image" && (

          <div className="flex flex-wrap gap-2 mt-5">

            {[
              "Oscar Piastri",
              "Formula 1",
              "Ferrari",
              "Helmet",
              "Botanical",
              "Star Wars"
            ].map(term => (

              <button
                key={term}
                type="button"
                disabled={loading}
                onClick={() => {

                  setQuery(term);
                  handleSearch(null, term);

                }}
                className="border border-gray-300 rounded-full px-4 py-2 text-sm hover:bg-[#FFCF00]"
              >

                {term}

              </button>

            ))}

          </div>

        )}


        {mode === "semantic" && (

          <div className="bg-[#E5F3FF] border-l-4 border-[#006DB7] p-5 mt-6">

            <div className="flex items-center gap-2 font-bold text-[#006DB7]">

              <Sparkles size={20} />

              Powered by CLIP

            </div>

            <p className="text-sm text-gray-700 mt-2">

              Describe a build in your own words.
              BrickMatch compares your description
              with indexed LEGO images.

            </p>

          </div>

        )}


        {/* Filters and sorting */}

        <div className="flex flex-wrap items-center justify-between gap-4 mt-8">

          {mode === "keyword" ? (

            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
              className="flex items-center gap-3 border border-gray-300 rounded-md px-5 py-3 font-bold"
            >

              <SlidersHorizontal size={20} />

              {showFilters ? "Hide filters" : "Filters"}

            </button>

          ) : <div />}

          <select
            value={sortBy}
            aria-label="Sort search results"
            onChange={e => setSortBy(e.target.value)}
            className="border border-gray-300 rounded-md px-4 py-3 bg-white text-sm"
          >

            <option value="relevance">Sort: Relevance</option>
            <option value="name">Name: A to Z</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="pieces-high">Most pieces</option>
            <option value="pieces-low">Fewest pieces</option>

          </select>

        </div>


        {showFilters && mode === "keyword" && (

          <div className="bg-[#F5F5F5] border border-gray-200 rounded-md p-6 mt-4">

            <h2 className="font-bold text-xl mb-5">

              Refine your search

            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">

              <label className="text-sm font-bold">

                Theme

                <select
                  value={theme}
                  onChange={e => setTheme(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-md p-3 mt-2 font-normal"
                >

                  <option value="">All themes</option>

                  {themes.map(value => (

                    <option key={value} value={value}>

                      {value}

                    </option>

                  ))}

                </select>

              </label>

              {[
                ["Minimum year", minYear, setMinYear],
                ["Maximum year", maxYear, setMaxYear],
                ["Minimum pieces", minParts, setMinParts],
                ["Maximum pieces", maxParts, setMaxParts]
              ].map(([label, value, setter]) => (

                <label
                  key={label}
                  className="text-sm font-bold"
                >

                  {label}

                  <input
                    type="number"
                    min="0"
                    value={value}
                    onChange={e => setter(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-md p-3 mt-2 font-normal"
                  />

                </label>

              ))}

            </div>

            <div className="flex flex-wrap gap-3 mt-6">

              <button
                type="button"
                onClick={() => handleSearch()}
                disabled={loading}
                className="lego-button"
              >

                Apply filters

              </button>

              <button
                type="button"
                onClick={clearFilters}
                disabled={loading}
                className="border border-gray-300 bg-white rounded-md px-5 py-3 font-bold"
              >

                Clear filters

              </button>

            </div>

          </div>

        )}


        {/* Save notification */}

        {saveMessage && !selected && (

          <div
            role="status"
            className="bg-gray-100 border-l-4 border-[#006DB7] p-4 mt-5 flex justify-between items-center"
          >

            <span>{saveMessage}</span>

            <button
              onClick={() => setSaveMessage("")}
              aria-label="Dismiss notification"
            >

              <X size={18} />

            </button>

          </div>

        )}


        {/* Results */}

        {loading ? (

          <BrickLoader message="Finding matching LEGO sets..." />

        ) : error ? (

          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 p-5 mt-8 rounded-md"
          >

            {error}

          </div>

        ) : (

          <section className="mt-10">

            {searched && (

              <div className="flex justify-between items-center gap-4 mb-6">

                <h2 className="text-2xl font-bold">

                  Search results

                </h2>

                <p className="text-sm text-gray-500">

                  {results.length} sets returned

                </p>

              </div>

            )}


            {!searched && mode !== "image" && (

              <div className="bg-gray-100 text-center p-12 rounded-md">

                <div className="flex justify-center">

                  <BrickSearch size={85} />

                </div>

                <h2 className="text-2xl font-bold mt-5">

                  Find your next favorite build.

                </h2>

                <p className="text-gray-600 mt-3">

                  Search by name, theme or set number,
                  or describe your ideal LEGO set.

                </p>

              </div>

            )}


            {searched && results.length === 0 && (

              <div className="text-center py-16">

                <BrickIcon
                  size={85}
                  color="#FFCF00"
                  className="mx-auto"
                />

                <h2 className="text-2xl font-bold mt-5">

                  No matching LEGO sets.

                </h2>

                <p className="text-gray-500 mt-3">

                  Try another search or adjust your filters.

                </p>

              </div>

            )}


            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

              {sortedResults.map(item => (

                <SetCard
                  key={item.set_num}
                  item={item}
                  saved={savedSets.includes(item.set_num)}
                  saving={saving}
                  canSave={canSave}
                  onSelect={openSet}
                  onSave={toggleSave}
                />

              ))}

            </div>

          </section>

        )}

      </section>


      {/* Product details modal */}

      {selected && (

        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={closeSet}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.name}
            className="bg-white w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-md"
            onClick={e => e.stopPropagation()}
          >

            <div className="bg-[#FFCF00] px-6 py-4 flex justify-between items-center">

              <div className="flex items-center gap-3">

                <BrickIcon size={36} />

                <span className="font-bold">

                  Explore this build

                </span>

              </div>

              <button
                onClick={closeSet}
                aria-label="Close details"
                className="bg-white rounded-full p-2"
              >

                <X size={24} />

              </button>

            </div>


            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 md:p-10">

              <div className="min-h-64 flex items-center justify-center">

                <ProductImage
                  item={selected}
                  className="w-full max-h-96 object-contain"
                />

              </div>


              <div>

                <p className="text-xs font-bold uppercase text-[#006DB7]">

                  {selected.theme}

                </p>

                <h2 className="text-3xl font-bold mt-3">

                  {selected.name}

                </h2>

                <p className="text-sm text-gray-500 mt-3">

                  Set #{selected.set_num}

                </p>


                <div className="grid grid-cols-2 border-y border-gray-200 py-5 mt-6">

                  <div className="text-center border-r border-gray-200">

                    <BrickIcon size={35} className="mx-auto" />

                    <p className="font-bold text-xl mt-2">

                      {Number(selected.num_parts ?? 0).toLocaleString()}

                    </p>

                    <p className="text-xs text-gray-500">

                      Pieces

                    </p>

                  </div>

                  <div className="text-center">

                    <Calendar
                      size={32}
                      className="mx-auto text-[#006DB7]"
                    />

                    <p className="font-bold text-xl mt-2">

                      {selected.year}

                    </p>

                    <p className="text-xs text-gray-500">

                      Released

                    </p>

                  </div>

                </div>


                <button
                  onClick={() => toggleSave(selected)}
                  disabled={saving || !canSave}
                  className="lego-button w-full mt-6"
                >

                  <BrickHeart size={25} />

                  {saving
                    ? "Updating..."
                    : savedSets.includes(selected.set_num)
                      ? "Remove bookmark"
                      : "Save to collection"}

                </button>


                <a
                  href={`https://rebrickable.com/sets/${selected.set_num}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lego-button lego-button-blue w-full mt-3"
                >

                  View on Rebrickable

                  <ExternalLink size={17} />

                </a>


                {saveMessage && (

                  <p role="status" className="text-sm text-gray-700 mt-4">

                    {saveMessage}

                  </p>

                )}

              </div>

            </div>


            {/* Similar products */}

            <section className="border-t border-gray-200 bg-[#F5F5F5] p-6 md:p-10">

              <div className="flex items-center gap-3">

                <Sparkles size={24} className="text-[#006DB7]" />

                <h3 className="text-2xl font-bold">

                  You might also like

                </h3>

              </div>

              <p className="text-sm text-gray-600 mt-3 mb-6">

                Visually similar builds discovered using CLIP and FAISS.

              </p>

              {similarLoading ? (

                <BrickLoader message="Finding similar builds..." />

              ) : similarError ? (

                <p className="text-red-700">

                  {similarError}

                </p>

              ) : similar.length === 0 ? (

                <p className="text-gray-600">

                  No visual matches available for this set.

                </p>

              ) : (

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

                  {similar.map(item => (

                    <SetCard
                      key={item.set_num}
                      item={item}
                      saved={savedSets.includes(item.set_num)}
                      saving={saving}
                      canSave={canSave}
                      onSelect={openSet}
                      onSave={toggleSave}
                    />

                  ))}

                </div>

              )}

            </section>

          </div>

        </div>

      )}

    </main>

  );

}
