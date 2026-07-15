import React, { useState, useEffect } from "react";
import { postService, analyticsService } from "../services/api";
import { BarChart3, TrendingUp, ThumbsUp, MessageSquare, Share2, Eye, Award, Edit3, X, Check } from "lucide-react";

export default function Analytics() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState(null);
  
  // Metric update fields
  const [likes, setLikes] = useState(0);
  const [comments, setComments] = useState(0);
  const [shares, setShares] = useState(0);
  const [impressions, setImpressions] = useState(0);
  const [updating, setUpdating] = useState(false);

  const fetchData = async () => {
    try {
      // Query published posts so they can enter engagement data
      const publishedPosts = await postService.getPosts("POSTED");
      // Load all analytics metrics
      const analyticsList = await analyticsService.getAnalytics();
      
      // Combine post info with their corresponding metrics
      const combined = publishedPosts.map((p) => {
        const metrics = analyticsList.find((a) => a.post_id === p.id) || {
          likes: 0,
          comments: 0,
          shares: 0,
          impressions: 0,
        };
        return { ...p, metrics };
      });
      
      setPosts(combined);
    } catch (err) {
      console.error("Failed to load analytics datasets:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openUpdateModal = (post) => {
    setSelectedPost(post);
    setLikes(post.metrics.likes);
    setComments(post.metrics.comments);
    setShares(post.metrics.shares);
    setImpressions(post.metrics.impressions);
  };

  const handleUpdateMetrics = async (e) => {
    e.preventDefault();
    if (!selectedPost) return;
    setUpdating(true);
    try {
      await analyticsService.updateAnalytics(selectedPost.id, {
        likes,
        comments,
        shares,
        impressions,
      });
      setSelectedPost(null);
      fetchData();
    } catch (err) {
      alert("Failed to update engagement metrics.");
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight m-0">Performance Analytics</h1>
        <p className="text-sm text-gray-400 mt-1">
          Review metrics, update engagement stats manually, and generate visual insights.
        </p>
      </div>

      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500">Retrieving engagement reports...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="glass-card p-12 text-center text-gray-500 flex flex-col items-center justify-center min-h-[300px]">
          <BarChart3 size={32} className="text-gray-600 mb-3" />
          <h3 className="text-base font-bold text-gray-400">No published posts</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-sm">
            Only posts that have been successfully published display performance analytics. Try publishing a post.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {/* Post performance comparison list */}
          <div className="glass-card border border-white/[0.08] p-6 space-y-6 overflow-hidden">
            <h2 className="text-md font-bold text-white flex items-center gap-2">
              <TrendingUp size={18} className="text-purple-400" />
              Published Publications Audit
            </h2>
            
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-gray-300">
                <thead>
                  <tr className="border-b border-white/5 text-gray-500 text-xs uppercase tracking-wider font-bold">
                    <th className="pb-3 pr-4">Post Title</th>
                    <th className="pb-3 px-4">Likes</th>
                    <th className="pb-3 px-4">Comments</th>
                    <th className="pb-3 px-4">Shares</th>
                    <th className="pb-3 px-4">Impressions</th>
                    <th className="pb-3 px-4 text-center">Engagement Rate</th>
                    <th className="pb-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-medium">
                  {posts.map((post) => {
                    const totalEng = post.metrics.likes + post.metrics.comments + post.metrics.shares;
                    const engRate = post.metrics.impressions > 0 
                      ? ((totalEng / post.metrics.impressions) * 100).toFixed(1) + "%"
                      : "0.0%";

                    return (
                      <tr key={post.id} className="hover:bg-white/[0.02] transition-all">
                        <td className="py-4 pr-4 max-w-xs truncate">
                          <span className="font-bold text-white block">{post.title}</span>
                          <span className="text-[10px] text-gray-550 block mt-0.5">
                            {new Date(post.scheduled_time).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-semibold">{post.metrics.likes}</td>
                        <td className="py-4 px-4 font-semibold">{post.metrics.comments}</td>
                        <td className="py-4 px-4 font-semibold">{post.metrics.shares}</td>
                        <td className="py-4 px-4 font-semibold">{post.metrics.impressions}</td>
                        <td className="py-4 px-4 text-center font-bold text-purple-400">{engRate}</td>
                        <td className="py-4 pl-4 text-right">
                          <button
                            onClick={() => openUpdateModal(post)}
                            className="p-1.5 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-all inline-flex items-center gap-1.5 text-xs"
                          >
                            <Edit3 size={12} />
                            Metrics
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Core Telemetry widgets */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card p-6 border border-white/[0.08] flex items-start gap-4">
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
                <Award size={20} />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Engagement Calculation Tip</h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Engagement rate is calculated by dividing total reactions (likes + comments + shares) by total impressions, then multiplying by 100. Average standard rates lie around 2.5% to 5.0%.
                </p>
              </div>
            </div>

            <div className="glass-card p-6 border border-white/[0.08] flex items-start gap-4">
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                <TrendingUp size={20} />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Reach & Impression Tracking</h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Impressions denote the number of times your post is displayed on a user feed. Optimizing title length and hook structure (first 2 lines) maximizes scroll-stopping actions.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Entry Sheet Modal */}
      {selectedPost && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSelectedPost(null)} />
          <div className="glass-card w-full max-w-md p-6 border border-white/10 shadow-2xl z-10 relative">
            <div className="flex justify-between items-center pb-3 border-b border-white/5 mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Edit3 size={16} className="text-purple-400" />
                Update Post Metrics
              </h3>
              <button onClick={() => setSelectedPost(null)} className="p-1 rounded-lg text-gray-500 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateMetrics} className="space-y-4">
              <div className="text-xs font-semibold text-gray-400 mb-2">
                Post: <span className="text-white font-bold">{selectedPost.title}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                    <ThumbsUp size={10} className="text-blue-400" />
                    Likes
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={likes}
                    onChange={(e) => setLikes(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                    <MessageSquare size={10} className="text-purple-400" />
                    Comments
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={comments}
                    onChange={(e) => setComments(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                    <Share2 size={10} className="text-pink-400" />
                    Shares
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={shares}
                    onChange={(e) => setShares(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                    <Eye size={10} className="text-teal-400" />
                    Impressions
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={impressions}
                    onChange={(e) => setImpressions(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  className="px-4 py-2 bg-white/5 border border-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-purple-600/10 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {updating ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Check size={14} />
                      <span>Save Metrics</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
