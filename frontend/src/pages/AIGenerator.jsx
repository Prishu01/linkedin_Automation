import React, { useState } from "react";
import { aiService, postService } from "../services/api";
import {
  Sparkles,
  Copy,
  Calendar,
  AlertCircle,
  Check,
  Image as ImageIcon,
  Flame,
  BookOpen,
  Award,
  Link,
} from "lucide-react";

export default function AIGenerator() {
  // Input fields
  const [topic, setTopic] = useState("");
  const [industry, setIndustry] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("professional");
  const [wordCount, setWordCount] = useState(150);
  const [includeEmojis, setIncludeEmojis] = useState(true);
  const [includeHashtags, setIncludeHashtags] = useState(true);
  const [includeCTA, setIncludeCTA] = useState(true);
  const [includeImage, setIncludeImage] = useState(true);
  const [includeCaption, setIncludeCaption] = useState(true);

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedPost, setGeneratedPost] = useState(null);
  const [copied, setCopied] = useState(false);

  // Scheduling dialog states
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleTitle, setScheduleTitle] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduling, setScheduling] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setGeneratedPost(null);
    try {
      const data = await aiService.generatePost({
        topic,
        industry,
        audience,
        tone,
        word_count: wordCount,
        include_emojis: includeEmojis,
        include_hashtags: includeHashtags,
        include_cta: includeCTA,
        include_image: includeImage,
        include_caption: includeCaption,
      });
      setGeneratedPost(data);
      setScheduleTitle(`AI Post: ${topic}`);
    } catch (err) {
      setError("AI generation failed. Please check backend config or Groq key.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!generatedPost) return;
    navigator.clipboard.writeText(generatedPost.full_content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSchedulePost = async (e) => {
    e.preventDefault();
    if (!generatedPost || !scheduleTime) return;
    setScheduling(true);
    try {
      // Send to backend schedule endpoint
      await postService.schedulePost(
        scheduleTitle,
        generatedPost.full_content,
        scheduleTime,
        generatedPost.image_url
      );
      setScheduleSuccess(true);
      setTimeout(() => {
        setScheduleModalOpen(false);
        setScheduleSuccess(false);
        setScheduleTime("");
      }, 1500);
    } catch (err) {
      setError("Failed to schedule post.");
      console.error(err);
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight m-0">AI Content Generator</h1>
        <p className="text-sm text-gray-400 mt-1">
          Draft high-impact copy tailored to your professional audience in seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form controls (5 columns on desktop) */}
        <form onSubmit={handleGenerate} className="lg:col-span-5 glass-card p-6 border border-white/[0.08] space-y-5">
          <h2 className="text-md font-bold text-white mb-4 flex items-center gap-2">
            <Sparkles size={16} className="text-purple-400" />
            Parameters
          </h2>

          {/* Topic */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Topic</label>
            <input
              type="text"
              required
              placeholder="e.g., Remote Engineering Practices"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-4 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/60 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Industry */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Industry</label>
              <input
                type="text"
                required
                placeholder="e.g., Software Dev"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-4 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/60 text-sm"
              />
            </div>

            {/* Target Audience */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Audience</label>
              <input
                type="text"
                required
                placeholder="e.g., Tech Leads"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full px-4 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/60 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Tone */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-4 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/60 text-sm"
              >
                <option value="professional" className="bg-[#12131a]">Professional</option>
                <option value="casual" className="bg-[#12131a]">Casual</option>
                <option value="bold" className="bg-[#12131a]">Bold / Edgy</option>
                <option value="storyteller" className="bg-[#12131a]">Storyteller</option>
                <option value="educational" className="bg-[#12131a]">Educational</option>
              </select>
            </div>

            {/* Word Count */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Word Count</label>
              <input
                type="number"
                min={50}
                max={1000}
                value={wordCount}
                onChange={(e) => setWordCount(parseInt(e.target.value))}
                className="w-full px-4 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/60 text-sm"
              />
            </div>
          </div>

          {/* Checkbox Options */}
          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeEmojis}
                onChange={(e) => setIncludeEmojis(e.target.checked)}
                className="rounded border-white/10 text-purple-600 focus:ring-purple-500/40 bg-black/30 h-4 w-4"
              />
              <span>Include Emojis</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHashtags}
                onChange={(e) => setIncludeHashtags(e.target.checked)}
                className="rounded border-white/10 text-purple-600 focus:ring-purple-500/40 bg-black/30 h-4 w-4"
              />
              <span>Include Hashtags</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCTA}
                onChange={(e) => setIncludeCTA(e.target.checked)}
                className="rounded border-white/10 text-purple-600 focus:ring-purple-500/40 bg-black/30 h-4 w-4"
              />
              <span>Include Call to Action (CTA)</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeImage}
                onChange={(e) => setIncludeImage(e.target.checked)}
                className="rounded border-white/10 text-purple-600 focus:ring-purple-500/40 bg-black/30 h-4 w-4"
              />
              <span>Generate AI Image Banner</span>
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCaption}
                onChange={(e) => setIncludeCaption(e.target.checked)}
                className="rounded border-white/10 text-purple-600 focus:ring-purple-500/40 bg-black/30 h-4 w-4"
              />
              <span>Generate Image Caption</span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-[0.98] text-white font-semibold rounded-xl transition-all shadow-lg shadow-purple-600/20 hover:shadow-purple-600/35 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            {loading ? (
              <>
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Writing Content...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Generate Draft</span>
              </>
            )}
          </button>
        </form>

        {/* Content Preview (7 columns on desktop) */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {!generatedPost && !loading && (
            <div className="glass-card p-12 border border-white/[0.08] text-center text-gray-500 flex flex-col items-center justify-center min-h-[400px]">
              <div className="p-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl mb-4">
                <Sparkles size={32} className="text-gray-600" />
              </div>
              <h3 className="text-base font-bold text-gray-400">No content generated yet</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-sm">
                Fill in the topic and configurations on the left, then click "Generate Draft" to write a LinkedIn post.
              </p>
            </div>
          )}

          {loading && (
            <div className="glass-card p-12 border border-white/[0.08] text-center text-gray-500 flex flex-col items-center justify-center min-h-[400px] animate-pulse">
              <Sparkles size={32} className="text-purple-500/50 animate-bounce mb-4" />
              <h3 className="text-base font-bold text-gray-400">Writing draft...</h3>
              <p className="text-xs text-gray-500 mt-1">
                Our model is structuring your hook, narrative story, value takeaways, and CTA.
              </p>
            </div>
          )}

          {generatedPost && (
            <div className="glass-card border border-white/[0.08] overflow-hidden shadow-2xl space-y-6 p-6">
              {/* Preview header */}
              <div className="flex justify-between items-center pb-4 border-b border-white/5">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Post Preview
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleCopy}
                    className="p-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
                  >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? "Copied!" : "Copy Post"}
                  </button>
                  <button
                    onClick={() => setScheduleModalOpen(true)}
                    className="p-2 bg-purple-600/20 border border-purple-500/20 hover:bg-purple-600/30 rounded-xl text-purple-300 hover:text-purple-200 transition-all flex items-center gap-1.5 text-xs font-semibold"
                  >
                    <Calendar size={14} />
                    Schedule Post
                  </button>
                </div>
              </div>

              {/* Segmented output blocks */}
              <div className="space-y-4">
                {/* Hook */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-purple-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Flame size={12} />
                    Hook
                  </div>
                  <p className="text-sm text-white font-medium italic bg-white/[0.01] p-3 rounded-lg border border-white/[0.03]">
                    {generatedPost.hook}
                  </p>
                </div>

                {/* Story */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
                    <BookOpen size={12} />
                    Narrative Story
                  </div>
                  <p className="text-sm text-gray-300 whitespace-pre-wrap bg-white/[0.01] p-3 rounded-lg border border-white/[0.03]">
                    {generatedPost.story}
                  </p>
                </div>

                {/* Value */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-green-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Award size={12} />
                    Value Takeaway
                  </div>
                  <p className="text-sm text-gray-300 whitespace-pre-wrap bg-white/[0.01] p-3 rounded-lg border border-white/[0.03]">
                    {generatedPost.value}
                  </p>
                </div>

                {/* CTA / Hashtags */}
                {(generatedPost.cta || generatedPost.hashtags) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {generatedPost.cta && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">CTA</div>
                        <p className="text-xs text-gray-300 bg-white/[0.01] p-3 rounded-lg border border-white/[0.03]">
                          {generatedPost.cta}
                        </p>
                      </div>
                    )}
                    {generatedPost.hashtags && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold text-pink-400 uppercase tracking-widest">Hashtags</div>
                        <p className="text-xs text-purple-300 bg-white/[0.01] p-3 rounded-lg border border-white/[0.03] tracking-wide">
                          {generatedPost.hashtags}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Image Banner Preview */}
                {generatedPost.image_url && (
                  <div className="space-y-1 pt-2">
                    <div className="text-[10px] font-bold text-teal-400 uppercase tracking-widest flex items-center gap-1.5">
                      <ImageIcon size={12} />
                      AI Generated Banner Image
                    </div>
                    <div className="border border-white/10 rounded-xl overflow-hidden shadow-lg mt-1 relative group">
                      <img
                        src={generatedPost.image_url}
                        alt="AI Generation Banner"
                        className="w-full object-cover max-h-64 filter brightness-95"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-xs font-semibold text-white bg-black/60 px-3 py-1.5 rounded-full flex items-center gap-1.5">
                          <Link size={12} />
                          AI Generated Image
                        </span>
                      </div>
                    </div>
                    {generatedPost.caption && (
                      <p className="text-xs text-gray-400 mt-2 italic bg-white/[0.02] border border-white/[0.04] p-3 rounded-lg">
                        <span className="font-semibold text-teal-400 block not-italic text-[10px] uppercase tracking-wider mb-1">Image Caption / Alt Text</span>
                        "{generatedPost.caption}"
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Scheduling Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setScheduleModalOpen(false)}
          />
          {/* Form */}
          <div className="glass-card w-full max-w-md p-6 border border-white/10 shadow-2xl z-10 relative">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Calendar size={18} className="text-purple-400" />
              Schedule this Post
            </h3>

            {scheduleSuccess ? (
              <div className="text-center py-6 space-y-3">
                <Check size={28} className="text-green-400 mx-auto" />
                <h4 className="text-white font-bold">Successfully Scheduled!</h4>
                <p className="text-xs text-gray-400">
                  This post has been saved and will publish automatically.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSchedulePost} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Post Title
                  </label>
                  <input
                    type="text"
                    required
                    value={scheduleTitle}
                    onChange={(e) => setScheduleTitle(e.target.value)}
                    className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Scheduled Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full px-4 py-2 bg-black/40 border border-white/[0.08] rounded-xl text-white text-sm cursor-pointer"
                  />
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setScheduleModalOpen(false)}
                    className="px-4 py-2 bg-white/5 border border-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-semibold transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={scheduling}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-purple-600/10 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {scheduling ? (
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      "Save Schedule"
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
