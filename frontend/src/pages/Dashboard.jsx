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
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-2">
        <div className="h-8 w-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-500 text-xs font-semibold">Analyzing account data...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm">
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
      iconColor: "text-linkedin-blue",
      iconBgClass: "bg-linkedin-blue-light border border-blue-100",
      borderClass: "border-l-linkedin-blue",
    },
    {
      title: "Scheduled",
      value: status_counts.scheduled,
      icon: Clock,
      iconColor: "text-slate-600",
      iconBgClass: "bg-slate-100 border border-slate-200",
      borderClass: "border-l-slate-400",
    },
    {
      title: "Published",
      value: status_counts.posted,
      icon: CheckCircle2,
      iconColor: "text-linkedin-success",
      iconBgClass: "bg-linkedin-success-bg border border-green-100",
      borderClass: "border-l-linkedin-success",
    },
    {
      title: "Failed Jobs",
      value: status_counts.failed,
      icon: XCircle,
      iconColor: "text-linkedin-error",
      iconBgClass: "bg-linkedin-error-bg border border-red-100",
      borderClass: "border-l-linkedin-error",
    },
  ];

  const engMetrics = [
    { label: "Likes", value: engagement_summary.total_likes || 0, icon: ThumbsUp, color: "text-[#0229bf]", bgClass: "bg-blue-50/30 border-blue-100 hover:bg-blue-50/70" },
    { label: "Comments", value: engagement_summary.total_comments || 0, icon: MessageSquare, color: "text-[#6366F1]", bgClass: "bg-indigo-50/30 border-indigo-100 hover:bg-indigo-50/70" },
    { label: "Shares", value: engagement_summary.total_shares || 0, icon: Share2, color: "text-[#10B981]", bgClass: "bg-emerald-50/30 border-emerald-100 hover:bg-emerald-50/70" },
    { label: "Impressions", value: engagement_summary.total_impressions || 0, icon: Eye, color: "text-[#64748B]", bgClass: "bg-slate-50/50 border-slate-200 hover:bg-slate-100/70" },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight m-0">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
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
              className={`bg-white border border-gray-200 border-l-4 rounded-xl p-5 flex items-center justify-between shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-default ${card.borderClass}`}
            >
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  {card.title}
                </span>
                <span className="text-2xl font-bold text-gray-900 mt-1 block tracking-tight">
                  {card.value}
                </span>
              </div>
              <div className={`p-2 rounded-lg ${card.iconBgClass}`}>
                <Icon size={18} className={card.iconColor} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Aggregate Engagement Section */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-sm font-bold text-gray-900 mb-6 flex items-center gap-2 uppercase tracking-wider">
          <TrendingUp size={16} className="text-linkedin-blue" />
          Lifetime Account Engagement
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {engMetrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className={`border p-4 rounded-xl flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${m.bgClass}`}
              >
                <div className="flex items-center gap-2 text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                  <Icon size={12} className={m.color} />
                  {m.label}
                </div>
                <span className="text-2xl font-bold text-gray-900 mt-3 block tracking-tight">
                  {m.value.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Posting Frequency Chart */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-xs font-bold text-gray-900 mb-6 uppercase tracking-wider">
            Weekly Posting Frequency
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly_frequency}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="week" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6B7280" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#E5E7EB",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px 0 rgba(0,0,0,0.1)",
                  }}
                  labelStyle={{ color: "#6B7280", fontSize: "11px", fontWeight: "bold" }}
                  itemStyle={{ color: "#111827", fontSize: "12px" }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar dataKey="posted" fill="#0229bf" name="Published" radius={[2, 2, 0, 0]} />
                <Bar dataKey="scheduled" fill="#5E5E5E" name="Scheduled" radius={[2, 2, 0, 0]} />
                <Bar dataKey="failed" fill="#CC1016" name="Failed" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Engagement Trend Chart */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-xs font-bold text-gray-900 mb-6 uppercase tracking-wider">
            Engagement Trend (Last 7 Days)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={engagement_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="name" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6B7280" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#E5E7EB",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px 0 rgba(0,0,0,0.1)",
                  }}
                  labelStyle={{ color: "#6B7280", fontSize: "11px", fontWeight: "bold" }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Area
                  type="monotone"
                  dataKey="likes"
                  stroke="#0229bf"
                  fillOpacity={0.08}
                  fill="#0229bf"
                  name="Likes"
                />
                <Area
                  type="monotone"
                  dataKey="comments"
                  stroke="#5E5E5E"
                  fillOpacity={0.08}
                  fill="#5E5E5E"
                  name="Comments"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Growth Insights */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h3 className="text-xs font-bold text-gray-900 mb-4 uppercase tracking-wider flex items-center gap-2">
          <Lightbulb className="text-neutral-800" size={14} />
          AI Creator Growth Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((insight, index) => (
            <div
              key={index}
              className="p-4 bg-gray-50 border border-gray-200 rounded-xl flex gap-3 text-sm text-gray-700"
            >
              <span className="text-black font-bold">{index + 1}.</span>
              <p className="m-0 leading-relaxed text-xs">{insight}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
