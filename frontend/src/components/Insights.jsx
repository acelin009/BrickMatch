
import { useEffect, useState } from "react";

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
  Heart,
  Blocks,
  Target,
  LoaderCircle
} from "lucide-react";

import {
  API_URL,
  getAnalytics,
  getTopRecommendations
} from "../services/api";


function ChartCard({ title, subtitle, children }) {
  return (
    <section className="bg-white rounded-3xl border
                        border-gray-200 p-6 min-w-0">

      <h2 className="text-xl font-bold">
        {title}
      </h2>

      <p className="text-sm text-gray-500 mt-1 mb-6">
        {subtitle}
      </p>

      {children}
    </section>
  );
}


export default function Insights({ sessionId }) {

  const [data, setData] = useState(null);
  const [recommendations, setRecommendations] =
    useState([]);

  const [error, setError] = useState("");

  useEffect(() => {

    if (!sessionId) return;

    let active = true;

    Promise.all([
      getAnalytics(sessionId),
      getTopRecommendations(sessionId)
    ])
      .then(([analytics, top]) => {

        if (!active) return;

        setData(analytics);
        setRecommendations(top.recommendations);

      })
      .catch(() => {

        if (active) {
          setError("Unable to load analytics.");
        }

      });

    return () => {
      active = false;
    };

  }, [sessionId]);


  if (error) {
    return (
      <div className="p-10 text-center text-red-500">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex justify-center p-20">
        <LoaderCircle className="animate-spin" />
      </div>
    );
  }


  const metrics = [
    {
      label: "Sets rated",
      value: data.total_feedback,
      icon: Target
    },
    {
      label: "Acceptance rate",
      value: `${data.acceptance_rate}%`,
      icon: Heart
    },
    {
      label: "Average pieces liked",
      value: data.average_pieces,
      icon: Blocks
    },
    {
      label: "Favorite theme",
      value: data.favorite_theme,
      icon: Brain
    }
  ];


  const feedbackData = [
    { name: "Liked", value: data.likes },
    { name: "Disliked", value: data.dislikes }
  ];


  const likedPoints = data.embedding_points.filter(
    p => p.status === "Liked"
  );

  const dislikedPoints = data.embedding_points.filter(
    p => p.status === "Disliked"
  );

  const unratedPoints = data.embedding_points.filter(
    p => p.status === "Unrated"
  );


  return (
    <main className="max-w-7xl mx-auto px-5 py-10">

      <p className="text-xs font-bold tracking-widest
                    text-gray-500 uppercase">
        Your personal AI
      </p>

      <h1 className="text-5xl font-black
                     tracking-tighter mt-3">
        Insights.
      </h1>

      <p className="text-gray-500 mt-2 mb-8">
        Explore the data behind your LEGO preferences.
      </p>


      {/* KPI cards */}

      <div className="grid grid-cols-2 lg:grid-cols-4
                      gap-4 mb-8">

        {metrics.map(({ label, value, icon: Icon }) => (

          <div
            key={label}
            className="bg-white rounded-2xl p-5
                       border border-gray-200"
          >
            <Icon size={22} />

            <h2 className="text-2xl font-black mt-4">
              {value}
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              {label}
            </p>
          </div>

        ))}

      </div>


      <div className="grid grid-cols-1 lg:grid-cols-2
                      gap-6">


        {/* Favorite themes */}

        <ChartCard
          title="Favorite themes"
          subtitle="LEGO categories you like the most"
        >

          <ResponsiveContainer width="100%" height={300}>

            <BarChart data={data.favorite_themes}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="theme"
                tick={{ fontSize: 10 }}
                angle={-25}
                textAnchor="end"
                height={70}
              />

              <YAxis allowDecimals={false} />

              <Tooltip />

              <Bar
                dataKey="likes"
                fill="#eab308"
                radius={[6, 6, 0, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </ChartCard>


        {/* Feedback distribution */}

        <ChartCard
          title="Swipe distribution"
          subtitle="Your likes versus dislikes"
        >

          {data.total_feedback === 0 ? (

            <p className="text-center text-gray-500 py-20">
              Rate some LEGO sets to see your distribution.
            </p>

          ) : (

            <ResponsiveContainer width="100%" height={300}>

              <PieChart>

                <Pie
                  data={feedbackData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={105}
                  paddingAngle={4}
                >
                  <Cell fill="#22c55e" />
                  <Cell fill="#ef4444" />
                </Pie>

                <Tooltip />
                <Legend />

              </PieChart>

            </ResponsiveContainer>

          )}

        </ChartCard>


        {/* Piece count preferences */}

        <ChartCard
          title="Preferred build size"
          subtitle="Piece counts of your liked LEGO sets"
        >

          <ResponsiveContainer width="100%" height={280}>

            <BarChart data={data.piece_preferences}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="range"
                tick={{ fontSize: 11 }}
              />

              <YAxis allowDecimals={false} />

              <Tooltip />

              <Bar
                dataKey="likes"
                fill="#6366f1"
                radius={[6, 6, 0, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </ChartCard>


        {/* Release year preferences */}

        <ChartCard
          title="Release year preferences"
          subtitle="Release years of your favorite builds"
        >

          <ResponsiveContainer width="100%" height={280}>

            <LineChart data={data.year_preferences}>

              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="year" />

              <YAxis allowDecimals={false} />

              <Tooltip />

              <Line
                type="linear"
                dataKey="likes"
                stroke="#2563eb"
                strokeWidth={3}
                dot={{ r: 4 }}
              />

            </LineChart>

          </ResponsiveContainer>

        </ChartCard>

      </div>


      {/* PCA visualization */}

      <div className="mt-6">

        <ChartCard
          title="Your visual taste profile"
          subtitle={`CLIP embedding space projected using PCA.
          Explained variance: ${data.explained_variance}%`}
        >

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
                    <div className="bg-white border
                                    rounded-xl shadow-lg p-3">

                      <p className="font-bold">
                        {point.name}
                      </p>

                      <p className="text-sm text-gray-500">
                        {point.theme}
                      </p>

                      <p className="text-sm">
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
                fill="#d1d5db"
                opacity={0.5}
              />

              <Scatter
                name="Disliked"
                data={dislikedPoints}
                fill="#ef4444"
              />

              <Scatter
                name="Liked"
                data={likedPoints}
                fill="#22c55e"
              />

            </ScatterChart>

          </ResponsiveContainer>

        </ChartCard>

      </div>


      {/* Personalized recommendations */}

      <section className="mt-10">

        <h2 className="text-3xl font-black">
          {data.model_trained
            ? "Top matches for you."
            : "Discover more builds."}
        </h2>

        <p className="text-gray-500 mt-2 mb-6">
          {data.model_trained
            ? "Ranked by your personalized preference model."
            : "Keep rating sets to improve personalization."}
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3
                        lg:grid-cols-5 gap-4">

          {recommendations.map((item) => (

            <div
              key={item.set_num}
              className="bg-white border border-gray-200
                         rounded-2xl p-4"
            >

              <img
                src={`${API_URL}${item.image_url}`}
                alt={item.name}
                loading="lazy"
                className="w-full h-36 object-contain"
              />

              <h3 className="font-bold mt-3">
                {item.name}
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                {item.theme}
              </p>

              {item.score != null &&
                item.strategy !== "Random Exploration" && (

                  <p className="text-sm font-semibold
                                text-green-600 mt-3">
                    Score: {item.score.toFixed(3)}
                  </p>

              )}

            </div>

          ))}

        </div>

      </section>

    </main>
  );
}
