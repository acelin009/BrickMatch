
import { useState, useEffect } from "react";
import ImageSearch from "./ImageSearch";
import {
  Search,
  Sparkles,
  Blocks,
  Calendar,
  SlidersHorizontal,
  LoaderCircle,
  X,
  ExternalLink,
  ArrowRight,
  Heart,
  ImagePlus
} from "lucide-react";

import {
  searchSets,
  semanticSearch,
  getSimilarSets,
  getThemes,
  saveSet,
  removeSavedSet,
  getCollection
} from "../services/api";


function SetCard({ item, onSelect }) {

  return (
    <button
      onClick={() => onSelect(item)}
      className="bg-white border border-gray-200
                 rounded-2xl p-4 text-left
                 hover:shadow-xl hover:-translate-y-1
                 transition-all w-full"
    >

      <div className="h-44 flex items-center
                      justify-center">

        <img
          src={item.image_url}
          alt={item.name}
          loading="lazy"
          className="max-h-full max-w-full
                     object-contain"
        />

      </div>

      <p className="text-xs text-gray-400 mt-4">
        #{item.set_num}
      </p>

      <h2 className="font-bold text-lg mt-1">
        {item.name}
      </h2>

      <p className="text-sm text-gray-500 mt-1">
        {item.theme}
      </p>

      <div className="flex flex-wrap gap-3
                      text-xs text-gray-500 mt-4">

        <span className="flex items-center gap-1">
          <Blocks size={14} />
          {item.num_parts} pieces
        </span>

        <span className="flex items-center gap-1">
          <Calendar size={14} />
          {item.year}
        </span>

      </div>

      <div className="flex justify-between items-center
                      border-t border-gray-100 mt-4 pt-3">

        <span className="text-xs font-semibold">
          View set
        </span>

        <ArrowRight size={16} />

      </div>

    </button>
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
  const [minParts, setMinParts] = useState("");

  const [showFilters, setShowFilters] = useState(false);

  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [similarLoading, setSimilarLoading] =
    useState(false);

  const [savedSets, setSavedSets] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {

    getThemes()
      .then(data => setThemes(data.themes))
      .catch(console.error);

  }, []);
  useEffect(() => {
    if (!sessionId) return;

    let active = true;

    getCollection(sessionId)
      .then(data => {
        if (active) {
          setSavedSets(data.saved_numbers);
        }
      })
      .catch(console.error);

    return () => {
      active = false;
    };

  }, [sessionId]);

  useEffect(() => {

    if (!initialQuery || initialMode !== "keyword") {
      return;
    }

    let active = true;

    setLoading(true);
    setSearched(true);
    setError("");

    searchSets(initialQuery, { limit: 60 })
      .then(data => {
        if (active) {
          setResults(data.results);
        }
      })
      .catch(() => {
        if (active) {
          setError("Unable to load LEGO sets.");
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

  }, [initialQuery, initialMode]);

  const handleSearch = async (event) => {

    event?.preventDefault();

    setLoading(true);
    setError("");
    setSearched(true);

    try {

      let data;

      if (mode === "semantic") {

        data = await semanticSearch(query);

      } else {

        data = await searchSets(query, {
          theme: theme || undefined,
          min_year: minYear || undefined,
          min_parts: minParts || undefined,
          limit: 60
        });

      }

      setResults(data.results);

    } catch {

      setResults([]);
      setError("Search failed. Please try again.");

    } finally {

      setLoading(false);

    }
  };



  const openSet = async (item) => {

    setSaveMessage("");
    setSelected(item);
    setSimilar([]);
    setSimilarLoading(true);

    try {

      const data = await getSimilarSets(
        item.set_num
      );

      setSimilar(data.results);

    } catch {

      setSimilar([]);

    } finally {

      setSimilarLoading(false);

    }
  };


  const toggleSave = async (item) => {

    if (!sessionId || saving) return;

    setSaving(true);
    setSaveMessage("");

    try {

      const alreadySaved = savedSets.includes(
        item.set_num
      );

      if (alreadySaved) {

        await removeSavedSet(
          sessionId,
          item.set_num
        );

        setSavedSets(previous =>
          previous.filter(
            id => id !== item.set_num
          )
        );

        setSaveMessage(
          "Removed from saved sets."
        );

      } else {

        const data = await saveSet(
          sessionId,
          item.set_num
        );

        setSavedSets(previous => [
          ...previous,
          item.set_num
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

    } catch {

      setSaveMessage(
        "Unable to update collection."
      );

    } finally {

      setSaving(false);

    }
  };


  return (

    <main className="max-w-7xl mx-auto px-5 py-10">

      <p className="text-xs font-bold uppercase
                    tracking-widest text-gray-500">
        Discover the catalogue
      </p>

      <h1 className="text-5xl font-black
                     tracking-tighter mt-3">
        Explore.
      </h1>

      <p className="text-gray-500 mt-2 mb-8">
        Find the LEGO set you've been looking for.
      </p>


      {/* Search mode */}

      <div className="flex flex-wrap gap-3 mb-5">

        <button
          onClick={() => {
            setMode("keyword");
            setResults([]);
            setSearched(false);
            setError("");
          }}
          disabled={loading}
        >
          <Search size={18} />
          Catalogue Search
        </button>

        <button
          onClick={() => {
            setMode("semantic");
            setResults([]);
            setSearched(false);
            setError("");
          }}
          disabled={loading}
          className={`flex items-center gap-2
                      px-5 py-3 rounded-xl
                      font-semibold transition ${
            mode === "semantic"
              ? "bg-yellow-400 text-black"
              : "bg-white border border-gray-200"
          }`}
        >
          <Sparkles size={18} />
          AI Search
        </button>

        <button
          onClick={() => {
            setMode("image");
            setResults([]);
            setSearched(false);
            setError("");
          }}
          disabled={loading}
          className={`flex items-center gap-2
                      px-5 py-3 rounded-xl
                      font-semibold transition ${
            mode === "image"
              ? "bg-yellow-400 text-black"
              : "bg-white border border-gray-200"
          }`}
        >
          <ImagePlus size={18} />
          Image Search
        </button>

      </div>


      {/* Search bar */}
      {mode !== "image" && (
        <form
          onSubmit={handleSearch}
          className="flex flex-wrap gap-3"
        >
        
        <div className="flex-1 min-w-60 flex items-center
                        gap-3 bg-white border
                        border-gray-200 rounded-2xl px-5">

          <Search size={22} className="text-gray-400" />

          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={
              mode === "keyword"
                ? "Search name, theme or set number..."
                : "Describe your ideal LEGO set..."
            }
            className="w-full py-5 outline-none
                       bg-transparent"
          />

          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
            >
              <X size={18} />
            </button>
          )}

        </div>

        {mode === "keyword" && (

          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="bg-white border border-gray-200
                       rounded-2xl px-5"
          >
            <SlidersHorizontal size={22} />
          </button>

        )}

        <button
          type="submit"
          disabled={
            loading ||
            (mode === "semantic" && !query.trim())
          }
          className="bg-black text-white rounded-2xl
                     px-8 py-4 font-bold"
        >
          Search
        </button>

      </form>
      )}


      {mode === "image" && (

        <ImageSearch

          onResults={(items) => {

            setResults(items);

            setSearched(items.length > 0);

            setError("");

          }}

        />

      )}

      {/* Filters */}

      {showFilters && mode === "keyword" && (

        <div className="grid grid-cols-1 sm:grid-cols-3
                        gap-4 bg-white border
                        border-gray-200 rounded-2xl
                        p-5 mt-4">

          <div>

            <label className="text-sm font-semibold">
              Theme
            </label>

            <select
              value={theme}
              onChange={e => setTheme(e.target.value)}
              className="w-full border border-gray-200
                         rounded-xl p-3 mt-2"
            >

              <option value="">All themes</option>

              {themes.map(t => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}

            </select>

          </div>

          <div>

            <label className="text-sm font-semibold">
              Released after
            </label>

            <input
              type="number"
              value={minYear}
              onChange={e => setMinYear(e.target.value)}
              placeholder="2010"
              className="w-full border border-gray-200
                         rounded-xl p-3 mt-2"
            />

          </div>

          <div>

            <label className="text-sm font-semibold">
              Minimum pieces
            </label>

            <input
              type="number"
              min="0"
              value={minParts}
              onChange={e => setMinParts(e.target.value)}
              placeholder="500"
              className="w-full border border-gray-200
                         rounded-xl p-3 mt-2"
            />

          </div>

        </div>

      )}


      {/* Suggested searches */}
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
            onClick={() => setQuery(term)}
            className="bg-white border border-gray-200
                       rounded-full px-4 py-2
                       text-sm hover:bg-yellow-100"
          >
            {term}
          </button>

        ))}

      </div>
      )}

      {mode === "semantic" && (

        <div className="bg-yellow-50 border
                        border-yellow-200 rounded-xl
                        p-4 mt-5 text-sm">

          <Sparkles size={17} className="inline mr-2" />

          AI Search uses CLIP to match your description
          against indexed LEGO images.

        </div>

      )}


      {/* Results */}

      {loading ? (

        <div className="flex flex-col items-center
                        justify-center py-24 gap-4">

          <LoaderCircle
            size={36}
            className="animate-spin"
          />

          <p className="text-gray-500">
            Searching LEGO sets...
          </p>

        </div>

      ) : error ? (

        <p className="text-red-500 mt-8">
          {error}
        </p>

      ) : (

        <section className="mt-10">

          {searched && (

            <h2 className="font-bold text-xl mb-5">
              {results.length} results returned
            </h2>

          )}

          {searched && results.length === 0 && (

            <div className="bg-white rounded-2xl
                            border p-12 text-center">

              <Search
                size={40}
                className="mx-auto text-gray-300"
              />

              <h2 className="font-bold mt-4">
                No matching LEGO sets
              </h2>

              <p className="text-gray-500 mt-2">
                Try another name or set number.
              </p>

            </div>

          )}

          <div className="grid grid-cols-1 sm:grid-cols-2
                          lg:grid-cols-3 xl:grid-cols-4
                          gap-5">

            {results.map(item => (

              <SetCard
                key={item.set_num}
                item={item}
                onSelect={openSet}
              />

            ))}

          </div>

        </section>

      )}


      {/* Set details modal */}

      {selected && (

        <div
          className="fixed inset-0 z-50 bg-black/50
                     flex items-center justify-center p-5"
          onClick={() => setSelected(null)}
        >

          <div
            className="bg-white rounded-3xl max-w-4xl
                       w-full max-h-[90vh] overflow-y-auto
                       p-6 sm:p-8"
            onClick={e => e.stopPropagation()}
          >

            <div className="flex justify-end">

              <button
                onClick={() => setSelected(null)}
                className="bg-gray-100 rounded-full p-3"
              >
                <X size={22} />
              </button>

            </div>

            <img
              src={selected.image_url}
              alt={selected.name}
              className="w-full h-72 object-contain"
            />

            <p className="text-sm text-gray-400 mt-5">
              #{selected.set_num}
            </p>

            <h2 className="text-3xl font-black mt-2">
              {selected.name}
            </h2>

            <p className="text-gray-500 mt-3">
              {selected.theme} · {selected.year} ·{" "}
              {selected.num_parts} pieces
            </p>

            <a
              href={`https://rebrickable.com/sets/${selected.set_num}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2
                         bg-black text-white rounded-xl
                         px-5 py-3 mt-5 font-semibold"
            >
              View on Rebrickable
              <ExternalLink size={16} />
            </a>

            <button
              onClick={() => toggleSave(selected)}
              disabled={saving || !sessionId}
              className={`inline-flex items-center gap-2
                          rounded-xl px-5 py-3 mt-5 ml-2
                          font-semibold transition ${
                savedSets.includes(selected.set_num)
                  ? "bg-green-100 text-green-700"
                  : "bg-green-500 text-white"
              }`}
            >
              <Heart
                size={18}
                fill={
                  savedSets.includes(selected.set_num)
                    ? "currentColor"
                    : "none"
                }
              />

              {saving
                ? "Updating..."
                : savedSets.includes(selected.set_num)
                  ? "Remove saved set"
                  : "Save to collection"}

            </button>

            {saveMessage && (
              <p className="text-sm text-gray-600 mt-3">
                {saveMessage}
              </p>
            )}

            <h3 className="text-2xl font-black mt-10 mb-5">
              Visually similar sets
            </h3>

            {similarLoading ? (

              <LoaderCircle className="animate-spin" />

            ) : similar.length === 0 ? (

              <p className="text-gray-500">
                This set may not have a CLIP embedding yet.
              </p>

            ) : (

              <div className="grid grid-cols-1 sm:grid-cols-2
                              lg:grid-cols-3 gap-4">

                {similar.map(item => (

                  <SetCard
                    key={item.set_num}
                    item={item}
                    onSelect={openSet}
                  />

                ))}

              </div>

            )}

          </div>

        </div>

      )}

    </main>
  );
}
