
import {
  useEffect,
  useState
} from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  LineChart,
  Line,
  Legend
} from "recharts";

import {
  Brain,
  Target,
  Sparkles,
  ChevronRight,
  RefreshCw
} from "lucide-react";

import {
  BrickIcon,
  BrickHeart,
  BrickChart
} from "./BrickIcons";

import BrickLoader from "./BrickLoader";

import {
  resolveImage,
  getAnalytics,
  getTopRecommendations
} from "../services/api";


const COLORS = [
  "#FFCF00",
  "#006DB7",
  "#D01012",
  "#00852B",
  "#F57C00",
  "#201D48"
];


function ChartCard({
  title,
  subtitle,
  color = "#006DB7",
  children
}) {

  return (

    <section className="bg-white border border-gray-200 rounded-md overflow-hidden min-w-0">

      <div
        className="h-1.5"
        style={{ backgroundColor: color }}
      />

      <div className="p-5 sm:p-6">

        <h2 className="text-xl font-bold">

          {title}

        </h2>

        <p className="text-sm text-gray-500 mt-2 mb-6">

          {subtitle}

        </p>

        {children}

      </div>

    </section>

  );

}


function EmptyChart() {

  return (

    <div className="h-64 flex flex-col items-center justify-center text-center">

      <BrickIcon size={65} color="#FFCF00" />

      <p className="text-gray-500 text-sm mt-4">

        Rate more LEGO sets to reveal your preferences.

      </p>

    </div>

  );

}


function RecommendationImage({ item }) {

  const [failed, setFailed] = useState(false);

  const url = resolveImage(item.image_url);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  return (

    <div className="h-44 flex items-center justify-center">

      {url && !failed ? (

        <img
          src={url}
          alt={item.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="max-w-full max-h-full object-contain"
        />

      ) : (

        <BrickIcon size={75} color="#FFCF00" />

      )}

    </div>

  );

}


export default function Insights({
  sessionId,
  onExplore,
  onNavigate
}) {

  const [data, setData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);

  const [error, setError] = useState("");
  const [recommendationError, setRecommendationError] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);


  // Load real analytics from FastAPI

  useEffect(() => {

    if (!sessionId) return;

    let active = true;

    setLoading(true);
    setError("");
    setRecommendationError("");

    Promise.allSettled([

      getAnalytics(sessionId),

      getTopRecommendations(sessionId)

    ])

      .then(([analytics, top]) => {

        if (!active) return;

        if (analytics.status === "fulfilled") {

          setData(analytics.value);

        } else {

          console.error(
            "Analytics error:",
            analytics.reason
          );

          setError("Unable to load analytics.");

        }

        if (top.status === "fulfilled") {

          setRecommendations(
            top.value.recommendations ?? []
          );

        } else {

          setRecommendations([]);

          setRecommendationError(
            "Unable to load personalized recommendations."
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

  }, [sessionId, refreshKey]);


  if (loading) {

    return (

      <BrickLoader message="Building your AI insights..." />

    );

  }


  if (error || !data) {

    return (

      <div className="text-center py-20 px-6">

        <BrickIcon
          size={80}
          color="#D01012"
          className="mx-auto"
        />

        <h2 className="text-2xl font-bold mt-5">

          {error || "Analytics unavailable"}

        </h2>

        <button
          onClick={() => setRefreshKey(previous => previous + 1)}
          className="lego-button mt-6"
        >

          <RefreshCw size={18} />

          Try again

        </button>

      </div>

    );

  }


  const metrics = [

    {
      label: "Sets rated",
      value: data.total_feedback ?? 0,
      icon: Target,
      color: "#006DB7",
      background: "#E5F3FF"
    },

    {
      label: "Acceptance rate",
      value: `${data.acceptance_rate ?? 0}%`,
      icon: BrickHeart,
      color: "#D01012",
      background: "#FDE8E8"
    },

    {
      label: "Average pieces liked",
      value: Number(data.average_pieces ?? 0).toLocaleString(),
      icon: BrickIcon,
      color: "#F57C00",
      background: "#FFF5CC"
    },

    {
      label: "Favorite theme",
      value: data.favorite_theme || "Not enough data",
      icon: BrickChart,
      color: "#00852B",
      background: "#E5F5E9"
    }

  ];


  const feedbackData = [

    {
      name: "Liked",
      value: data.likes ?? 0
    },

    {
      name: "Disliked",
      value: data.dislikes ?? 0
    }

  ];


  const points = data.embedding_points ?? [];

  const likedPoints = points.filter(
    point => point.status === "Liked"
  );

  const dislikedPoints = points.filter(
    point => point.status === "Disliked"
  );

  const unratedPoints = points.filter(
    point => point.status === "Unrated"
  );


  const favoriteThemes = data.favorite_themes ?? [];
  const piecePreferences = data.piece_preferences ?? [];
  const yearPreferences = data.year_preferences ?? [];


  return (

    <main className="bg-[#F5F5F5]">

      {/* Dashboard banner */}

      <section className="bg-[#00852B] text-white brick-pattern">

        <div className="max-w-7xl mx-auto px-6 py-12 flex items-center justify-between gap-6">

          <div>

            <p className="text-xs font-bold tracking-widest flex items-center gap-2">

              <Sparkles size={18} />

              YOUR PERSONAL AI

            </p>

            <h1 className="text-4xl sm:text-5xl font-bold mt-4">

              Your building personality.

            </h1>

            <p className="text-green-100 mt-4">

              Explore the data behind your LEGO preferences.

            </p>

          </div>

          <div className="hidden sm:block bg-white rounded-md p-4">

            <BrickChart size={90} />

          </div>

        </div>

      </section>


      <section className="max-w-7xl mx-auto px-5 py-10">

        {/* Dashboard controls */}

        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

          <div>

            <h2 className="text-2xl font-bold">

              Your preference overview

            </h2>

            <p className="text-sm text-gray-500 mt-2">

              Based on your recorded likes and dislikes.

            </p>

          </div>

          <button
            onClick={() => setRefreshKey(previous => previous + 1)}
            className="lego-button"
          >

            <RefreshCw size={18} />

            Refresh insights

          </button>

        </div>


        {/* KPI cards */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          {metrics.map(({
            label,
            value,
            icon: Icon,
            color,
            background
          }) => (

            <div
              key={label}
              className="rounded-md overflow-hidden border border-gray-200"
              style={{ backgroundColor: background }}
            >

              <div
                className="h-1.5"
                style={{ backgroundColor: color }}
              />

              <div className="p-5">

                <Icon size={36} color={color} />

                <h2 className="text-xl sm:text-2xl font-bold mt-4 break-words">

                  {value}

                </h2>

                <p className="text-sm text-gray-600 mt-2">

                  {label}

                </p>

              </div>

            </div>

          ))}

        </div>


        {/* Model status */}

        <div className="bg-white border border-gray-200 rounded-md p-6 mb-8 flex flex-wrap items-center gap-5">

          <div className="bg-[#E5F3FF] p-4 rounded-md">

            <Brain size={35} className="text-[#006DB7]" />

          </div>

          <div className="flex-1">

            <h2 className="text-lg font-bold">

              {data.model_trained
                ? "Your personalized AI model is active"
                : "Your AI is still learning"}

            </h2>

            <p className="text-sm text-gray-600 mt-2">

              {data.model_trained
                ? "Logistic regression uses your feedback and CLIP visual embeddings to rank LEGO builds."
                : "Rate both liked and disliked builds to train your personalized preference model."}

            </p>

          </div>

          <button
            onClick={() => onNavigate?.("Discover")}
            className="lego-button"
          >

            Keep discovering

          </button>

        </div>


        {/* Analytics charts */}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Favorite themes */}

          <ChartCard
            title="Favorite themes"
            subtitle="LEGO categories with the most positive feedback"
            color="#FFCF00"
          >

            {favoriteThemes.length === 0 ? (

              <EmptyChart />

            ) : (

              <ResponsiveContainer width="100%" height={320}>

                <BarChart data={favoriteThemes}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="theme"
                    tick={{ fontSize: 10 }}
                    angle={-25}
                    textAnchor="end"
                    height={80}
                  />

                  <YAxis allowDecimals={false} />

                  <Tooltip />

                  <Bar
                    dataKey="likes"
                    name="Liked sets"
                    radius={[3, 3, 0, 0]}
                  >

                    {favoriteThemes.map((entry, index) => (

                      <Cell
                        key={entry.theme}
                        fill={COLORS[index % COLORS.length]}
                      />

                    ))}

                  </Bar>

                </BarChart>

              </ResponsiveContainer>

            )}

          </ChartCard>


          {/* Swipe distribution */}

          <ChartCard
            title="Swipe distribution"
            subtitle="Your likes versus dislikes"
            color="#D01012"
          >

            {!data.total_feedback ? (

              <EmptyChart />

            ) : (

              <ResponsiveContainer width="100%" height={320}>

                <PieChart>

                  <Pie
                    data={feedbackData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={65}
                    outerRadius={105}
                    paddingAngle={3}
                  >

                    <Cell fill="#00852B" />

                    <Cell fill="#D01012" />

                  </Pie>

                  <Tooltip />

                  <Legend />

                </PieChart>

              </ResponsiveContainer>

            )}

          </ChartCard>


          {/* Build size */}

          <ChartCard
            title="Preferred build size"
            subtitle="Piece-count distribution of your liked LEGO sets"
            color="#006DB7"
          >

            {!data.likes ? (

              <EmptyChart />

            ) : (

              <ResponsiveContainer width="100%" height={300}>

                <BarChart data={piecePreferences}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 10 }}
                  />

                  <YAxis allowDecimals={false} />

                  <Tooltip />

                  <Bar
                    dataKey="likes"
                    name="Liked sets"
                    fill="#006DB7"
                    radius={[3, 3, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            )}

          </ChartCard>


          {/* Release years */}

          <ChartCard
            title="Release year preferences"
            subtitle="Release years of your favorite builds"
            color="#00852B"
          >

            {yearPreferences.length === 0 ? (

              <EmptyChart />

            ) : (

              <ResponsiveContainer width="100%" height={300}>

                <LineChart data={yearPreferences}>

                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="year" />

                  <YAxis allowDecimals={false} />

                  <Tooltip />

                  <Line
                    type="linear"
                    dataKey="likes"
                    name="Liked sets"
                    stroke="#00852B"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />

                </LineChart>

              </ResponsiveContainer>

            )}

          </ChartCard>

        </div>


        {/* PCA visualization */}

        <div className="mt-6">

          <ChartCard
            title="Your visual taste profile"
            subtitle={`CLIP embeddings projected into two dimensions using PCA. Explained variance: ${data.explained_variance ?? 0}%`}
            color="#201D48"
          >

            <div className="bg-[#E5F3FF] border-l-4 border-[#006DB7] p-4 mb-6 text-sm text-gray-700">

              Each dot represents a LEGO set.
              Nearby points can have similar visual features.
              PCA preserves only part of the original embedding information.

            </div>

            {points.length === 0 ? (

              <EmptyChart />

            ) : (

              <ResponsiveContainer width="100%" height={450}>

                <ScatterChart>

                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    type="number"
                    dataKey="x"
                    name="PC1"
                    tick={{ fontSize: 10 }}
                  />

                  <YAxis
                    type="number"
                    dataKey="y"
                    name="PC2"
                    tick={{ fontSize: 10 }}
                  />

                  <Tooltip
                    content={({ active, payload }) => {

                      if (!active || !payload?.length) {
                        return null;
                      }

                      const point = payload[0].payload;

                      return (

                        <div className="bg-white border rounded-md shadow-lg p-3 max-w-64">

                          <p className="font-bold">

                            {point.name}

                          </p>

                          <p className="text-sm text-gray-500 mt-1">

                            {point.theme}

                          </p>

                          <p className="text-sm mt-2">

                            {point.status}

                          </p>

                        </div>

                      );

                    }}
                  />

                  <Legend />

                  <Scatter
                    name="Unrated"
                    data={unratedPoints}
                    fill="#CBD5E1"
                    opacity={0.5}
                  />

                  <Scatter
                    name="Disliked"
                    data={dislikedPoints}
                    fill="#D01012"
                  />

                  <Scatter
                    name="Liked"
                    data={likedPoints}
                    fill="#00852B"
                  />

                </ScatterChart>

              </ResponsiveContainer>

            )}

          </ChartCard>

        </div>


        {/* Personalized recommendations */}

        <section className="mt-12">

          <h2 className="text-3xl font-bold">

            {data.model_trained
              ? "Top matches for you"
              : "Discover more builds"}

          </h2>

          <p className="text-gray-500 mt-3 mb-8">

            {data.model_trained
              ? "Ranked by your personalized preference model."
              : "Keep rating LEGO sets to improve personalization."}

          </p>


          {recommendationError && (

            <p className="text-red-700 bg-red-50 p-4 mb-6">

              {recommendationError}

            </p>

          )}


          {recommendations.length === 0 && !recommendationError && (

            <div className="bg-white p-10 rounded-md text-center">

              <BrickIcon
                size={70}
                color="#FFCF00"
                className="mx-auto"
              />

              <p className="text-gray-600 mt-4">

                No additional recommendations available.

              </p>

            </div>

          )}


          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">

            {recommendations.map(item => (

              <article
                key={item.set_num}
                className="lego-product-card p-4 flex flex-col"
              >

                <div className="flex items-center justify-between mb-3">

                  <span className="bg-[#FFCF00] px-2 py-1 text-xs font-bold">

                    AI PICK

                  </span>

                  <Sparkles size={18} className="text-[#006DB7]" />

                </div>


                <RecommendationImage item={item} />


                <p className="text-xs font-bold text-[#006DB7] uppercase mt-4">

                  {item.theme}

                </p>

                <h3 className="font-bold mt-2">

                  {item.name}

                </h3>

                <p className="text-xs text-gray-500 mt-2">

                  {Number(item.num_parts ?? 0).toLocaleString()} pieces

                </p>


                {item.score != null &&
                  !/random|exploration/i.test(item.strategy || "") && (

                    <div className="bg-[#E5F5E9] text-[#00852B] text-xs font-bold p-3 mt-4">

                      Model score: {Number(item.score).toFixed(3)}

                    </div>

                  )}


                <div className="mt-auto pt-5">

                  <button
                    onClick={() => onExplore?.(item.set_num)}
                    className="lego-button w-full"
                  >

                    View set

                    <ChevronRight size={17} />

                  </button>

                </div>

              </article>

            ))}

          </div>

        </section>

      </section>

    </main>

  );

}
