import React, { useState, useEffect } from "react";
import { analyticsService } from "../services/api";
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  MessageSquare,
  ThumbsUp,
  Share2,
  Eye,
  Lightbulb,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await analyticsService.getDashboard();
        setData(res);
      } catch (err) {
        setError("Failed to load dashboard statistics.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="h-10 w-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-400 text-sm font-semibold">Analyzing account data...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400">
        {error || "Something went wrong loading your dashboard."}
      </div>
    );
  }

  const { status_counts, engagement_summary, weekly_frequency, engagement_trend, insights } = data;

  const statCards = [
    {
      title: "Total Posts",
      value: status_counts.total,
      icon: FileText,
      color: "from-blue-600/20 to-blue-500/10 text-blue-400 border-blue-500/20",
    },
    {
      title: "Scheduled",
      value: status_counts.scheduled,
      icon: Clock,
      color: "from-amber-600/20 to-amber-500/10 text-amber-400 border-amber-500/20",
    },
    {
      title: "Published",
      value: status_counts.posted,
      icon: CheckCircle2,
      color: "from-green-600/20 to-green-500/10 text-green-400 border-green-500/20",
    },
    {
      title: "Failed Jobs",
      value: status_counts.failed,
      icon: XCircle,
      color: "from-red-600/20 to-red-500/10 text-red-400 border-red-500/20",
    },
  ];

  const engMetrics = [
    { label: "Likes", value: engagement_summary.total_likes || 0, icon: ThumbsUp, color: "text-blue-400" },
    { label: "Comments", value: engagement_summary.total_comments || 0, icon: MessageSquare, color: "text-purple-400" },
    { label: "Shares", value: engagement_summary.total_shares || 0, icon: Share2, color: "text-pink-400" },
    { label: "Impressions", value: engagement_summary.total_impressions || 0, icon: Eye, color: "text-teal-400" },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight m-0">SaaS Agent Dashboard</h1>
        <p className="text-sm text-gray-400 mt-1">
          Monitor your scheduled posts, AI generation status, and overall post engagement metrics.
        </p>
      </div>

      {/* Numerical Stats Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`glass-card p-5 border flex items-center justify-between bg-gradient-to-br ${card.color}`}
            >
              <div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                  {card.title}
                </span>
                <span className="text-3xl font-extrabold text-white mt-1 block tracking-tight">
                  {card.value}
                </span>
              </div>
              <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Aggregate Engagement Section */}
      <div className="glass-card p-6 border border-white/[0.08]">
        <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <TrendingUp size={20} className="text-purple-400" />
          Lifetime Account Engagement
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {engMetrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className="bg-white/[0.01] border border-white/[0.04] p-4 rounded-xl flex flex-col justify-between"
              >
                <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold uppercase tracking-wider">
                  <Icon size={14} className={m.color} />
                  {m.label}
                </div>
                <span className="text-2xl font-extrabold text-white mt-3 block tracking-tight">
                  {m.value.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Posting Frequency Chart */}
        <div className="glass-card p-6 border border-white/[0.08]">
          <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">
            Weekly Posting Frequency
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly_frequency}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" />
                <XAxis dataKey="week" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#16171d",
                    borderColor: "rgba(255,255,255,0.08)",
                    borderRadius: "8px",
                  }}
                  itemStyle={{ color: "#fff" }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="posted" fill="#10b981" name="Published" radius={[4, 4, 0, 0]} />
                <Bar dataKey="scheduled" fill="#f59e0b" name="Scheduled" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed" fill="#ef4444" name="Failed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Engagement Trend Chart */}
        <div className="glass-card p-6 border border-white/[0.08]">
          <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">
            Engagement Trend (Last 7 Days)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={engagement_trend}>
                <defs>
                  <linearGradient id="colorLikes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorComments" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#16171d",
                    borderColor: "rgba(255,255,255,0.08)",
                    borderRadius: "8px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="likes"
                  stroke="#3b82f6"
                  fillOpacity={1}
                  fill="url(#colorLikes)"
                  name="Likes"
                />
                <Area
                  type="monotone"
                  dataKey="comments"
                  stroke="#a855f7"
                  fillOpacity={1}
                  fill="url(#colorComments)"
                  name="Comments"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Growth Insights */}
      <div className="glass-card p-6 border border-white/[0.08]">
        <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
          <Lightbulb className="text-yellow-400" size={16} />
          AI Creator Growth Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((insight, index) => (
            <div
              key={index}
              className="p-4 bg-purple-500/[0.02] border border-purple-500/10 rounded-xl flex gap-3 text-sm text-gray-300"
            >
              <span className="text-purple-400 font-extrabold">{index + 1}.</span>
              <p>{insight}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
