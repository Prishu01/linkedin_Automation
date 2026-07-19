import React, { useState, useEffect, useCallback, useRef } from "react";
import { postService, analyticsService } from "../services/api";
import { TrendingUp, ThumbsUp, MessageSquare, Share2, Eye, Award, Edit3, X, Check, RefreshCw } from "lucide-react";

const AUTO_REFRESH_INTERVAL_MS = 60 * 1000;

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

  // Live LinkedIn sync state
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [lastSynced, setLastSynced] = useState(null);
  const fetchDataRef = useRef(null);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const publishedPosts = await postService.getPosts("POSTED");
      const analyticsList = await analyticsService.getAnalytics();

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
  }, []);
  fetchDataRef.current = fetchData;

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage("");
    try {
      const result = await analyticsService.syncAnalytics();
      await fetchData(true);
      setLastSynced(new Date());
      if (result.synced > 0) {
        setSyncMessage(`Updated live metrics for ${result.synced} post${result.synced === 1 ? "" : "s"}.`);
      } else if (result.unavailable > 0) {
        setSyncMessage("LinkedIn didn't return engagement data for these posts yet — this can happen if your app's LinkedIn API access doesn't include social actions, or the posts are too new.");
      } else {
        setSyncMessage("No published posts to sync yet.");
      }
    } catch (err) {
      setSyncMessage(err?.response?.data?.detail || "Sync failed. Make sure your LinkedIn account is connected in Settings.");
      console.error(err);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Keep the dashboard feeling live: quietly re-fetch on an interval so
    // metrics picked up by the backend's own periodic sync show up here
    // without the user needing to reload the page.
    const interval = setInterval(() => {
      fetchDataRef.current?.(true);
    }, AUTO_REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchData]);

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
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-linkedin-text-primary tracking-tight m-0">Performance Analytics</h1>
          <p className="text-sm text-linkedin-text-secondary mt-1">
            Review metrics, sync live counts from LinkedIn, and generate visual insights.
          </p>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="btn-secondary px-3 py-2 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw size={12} className={syncing ? "animate-spin" : ""} />
            {syncing ? "Syncing with LinkedIn..." : "Sync with LinkedIn"}
          </button>
          {lastSynced && (
            <span className="text-[10px] text-linkedin-text-secondary">
              Last synced {lastSynced.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {syncMessage && (
        <div className="text-xs text-linkedin-text-secondary bg-linkedin-bg border border-linkedin-border-light rounded-lg px-4 py-2.5">
          {syncMessage}
        </div>
      )}

      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2">
          <div className="h-8 w-8 border-2 border-linkedin-blue border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-linkedin-text-secondary">Retrieving engagement reports...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-linkedin-border-light rounded-xl p-12 text-center text-linkedin-text-secondary flex flex-col items-center justify-center min-h-[300px] shadow-sm">
          <TrendingUp size={28} className="text-linkedin-text-secondary mb-3" />
          <h3 className="text-sm font-bold text-linkedin-text-primary">No published posts</h3>
          <p className="text-xs text-linkedin-text-secondary mt-1.5 max-w-sm leading-relaxed">
            Only posts that have been successfully published display performance analytics. Try publishing a post.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {/* Post performance comparison list */}
          <div className="bg-white border border-linkedin-border-light rounded-xl p-6 space-y-6 overflow-hidden shadow-sm">
            <h2 className="text-xs font-bold text-linkedin-text-primary flex items-center gap-2 uppercase tracking-wider border-b border-linkedin-border-light pb-2">
              <TrendingUp size={14} className="text-linkedin-blue" />
              Published Publications Audit
            </h2>
            
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-linkedin-text-primary">
                <thead>
                  <tr className="border-b border-linkedin-border-light text-linkedin-text-secondary text-[10px] uppercase tracking-wider font-bold">
                    <th className="pb-3 pr-4">Post Title</th>
                    <th className="pb-3 px-4">Likes</th>
                    <th className="pb-3 px-4">Comments</th>
                    <th className="pb-3 px-4">Shares</th>
                    <th className="pb-3 px-4">Impressions</th>
                    <th className="pb-3 px-4 text-center">Engagement Rate</th>
                    <th className="pb-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linkedin-border-light font-medium">
                  {posts.map((post) => {
                    const totalEng = post.metrics.likes + post.metrics.comments + post.metrics.shares;
                    const engRate = post.metrics.impressions > 0 
                      ? ((totalEng / post.metrics.impressions) * 100).toFixed(1) + "%"
                      : "0.0%";

                    return (
                      <tr key={post.id} className="hover:bg-linkedin-bg/30 transition-all">
                        <td className="py-4 pr-4 max-w-xs truncate">
                          <span className="font-semibold text-linkedin-text-primary block">{post.title}</span>
                          <span className="text-[10px] text-linkedin-text-secondary block mt-0.5 font-normal">
                            {new Date(post.scheduled_time).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-linkedin-text-primary">{post.metrics.likes}</td>
                        <td className="py-4 px-4 text-linkedin-text-primary">{post.metrics.comments}</td>
                        <td className="py-4 px-4 text-linkedin-text-primary">{post.metrics.shares}</td>
                        <td className="py-4 px-4 text-linkedin-text-primary">{post.metrics.impressions}</td>
                        <td className="py-4 px-4 text-center font-bold text-linkedin-text-primary">{engRate}</td>
                        <td className="py-4 pl-4 text-right">
                          <button
                            onClick={() => openUpdateModal(post)}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            <Edit3 size={11} className="text-linkedin-text-secondary" />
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
            <div className="bg-white p-6 border border-linkedin-border-light rounded-xl flex items-start gap-4 shadow-sm">
              <div className="p-2.5 bg-linkedin-bg border border-linkedin-border-light rounded-lg text-linkedin-text-secondary">
                <Award size={18} />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-linkedin-text-primary uppercase tracking-wider">Engagement Calculation</h3>
                <p className="text-xs text-linkedin-text-secondary leading-relaxed">
                  Engagement rate is calculated by dividing total reactions (likes + comments + shares) by total impressions, then multiplying by 100. Average standard rates lie around 2.5% to 5.0%.
                </p>
              </div>
            </div>

            <div className="bg-white p-6 border border-linkedin-border-light rounded-xl flex items-start gap-4 shadow-sm">
              <div className="p-2.5 bg-linkedin-bg border border-linkedin-border-light rounded-lg text-linkedin-text-secondary">
                <TrendingUp size={18} />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-linkedin-text-primary uppercase tracking-wider">Reach & Impression Tracking</h3>
                <p className="text-xs text-linkedin-text-secondary leading-relaxed">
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
          <div className="fixed inset-0 bg-black/30 backdrop-blur-none" onClick={() => setSelectedPost(null)} />
          <div className="bg-white w-full max-w-md p-6 border border-linkedin-border-light rounded-xl shadow-lg z-10 relative">
            <div className="flex justify-between items-center pb-3 border-b border-linkedin-border-light mb-4">
              <h3 className="text-xs font-bold text-linkedin-text-primary uppercase tracking-wider flex items-center gap-2">
                <Edit3 size={14} className="text-linkedin-blue" />
                Update Post Metrics
              </h3>
              <button onClick={() => setSelectedPost(null)} className="p-1 rounded-lg text-linkedin-text-secondary hover:text-linkedin-text-primary">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdateMetrics} className="space-y-4">
              <div className="text-xs font-semibold text-linkedin-text-secondary mb-2">
                Post: <span className="text-linkedin-text-primary font-bold">{selectedPost.title}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-wider flex items-center gap-1">
                    <ThumbsUp size={10} className="text-linkedin-text-secondary" />
                    Likes
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={likes}
                    onChange={(e) => setLikes(parseInt(e.target.value) || 0)}
                    className="input-minimal px-3 py-2"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-wider flex items-center gap-1">
                    <MessageSquare size={10} className="text-linkedin-text-secondary" />
                    Comments
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={comments}
                    onChange={(e) => setComments(parseInt(e.target.value) || 0)}
                    className="input-minimal px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-wider flex items-center gap-1">
                    <Share2 size={10} className="text-linkedin-text-secondary" />
                    Shares
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={shares}
                    onChange={(e) => setShares(parseInt(e.target.value) || 0)}
                    className="input-minimal px-3 py-2"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-wider flex items-center gap-1">
                    <Eye size={10} className="text-linkedin-text-secondary" />
                    Impressions
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={impressions}
                    onChange={(e) => setImpressions(parseInt(e.target.value) || 0)}
                    className="input-minimal px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-linkedin-border-light">
                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  className="btn-secondary py-2 px-4 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="btn-primary py-2 px-4 text-xs font-semibold"
                >
                  {updating ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Check size={12} />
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
