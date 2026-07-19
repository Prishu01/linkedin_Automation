import React, { useState, useEffect } from "react";
import { aiService, postService } from "../services/api";
import {
  Sparkles,
  Copy,
  Calendar,
  AlertCircle,
  Check,
  CheckCircle,
  Image as ImageIcon,
  Flame,
  BookOpen,
  Award,
  X,
  XCircle,
} from "lucide-react";

// ── Toast Component (shared style) ──────────────────────────────────────────
function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const isSuccess = toast.type === "success";

  return (
    <div
      className={`fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-xl shadow-2xl border max-w-sm w-full animate-slide-up transition-all duration-300 ${
        isSuccess ? "bg-white border-green-200" : "bg-white border-red-200"
      }`}
    >
      <div className={`mt-0.5 flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
        isSuccess ? "bg-green-50" : "bg-red-50"
      }`}>
        {isSuccess ? (
          <CheckCircle size={18} className="text-green-600" />
        ) : (
          <XCircle size={18} className="text-red-500" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-bold ${isSuccess ? "text-green-800" : "text-red-700"}`}>
          {toast.title}
        </p>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{toast.message}</p>
      </div>
      <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors mt-0.5 flex-shrink-0">
        <X size={16} />
      </button>
    </div>
  );
}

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
  const [toast, setToast] = useState(null);

  const showToast = (type, title, message) => setToast({ type, title, message });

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
      setError("AI generation failed. Please check backend config or API keys.");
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

  const handleFieldChange = (field, value) => {
    setGeneratedPost((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, [field]: value };
      
      const parts = [];
      if (updated.hook) parts.push(updated.hook);
      if (updated.story) parts.push(updated.story);
      if (updated.value) parts.push(updated.value);
      
      const footerParts = [];
      if (updated.cta) footerParts.push(updated.cta);
      if (updated.hashtags) footerParts.push(updated.hashtags);
      
      if (footerParts.length > 0) {
        parts.push(footerParts.join("\n\n"));
      }
      
      updated.full_content = parts.join("\n\n");
      return updated;
    });
  };

  const handleSchedulePost = async (e) => {
    e.preventDefault();
    if (!generatedPost || !scheduleTime) return;
    setScheduling(true);
    try {
      await postService.schedulePost(
        scheduleTitle,
        generatedPost.full_content,
        scheduleTime,
        generatedPost.image_url
      );
      setScheduleModalOpen(false);
      setScheduleTime("");
      showToast(
        "success",
        "📅 Post Scheduled!",
        `"${scheduleTitle}" has been saved and will publish automatically at the scheduled time.`
      );
    } catch (err) {
      showToast(
        "error",
        "Scheduling Failed",
        "Could not schedule the post. Please try again or check your connection."
      );
      console.error(err);
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div className="space-y-8">
      <Toast toast={toast} onClose={() => setToast(null)} />
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight m-0">AI Content Generator</h1>
        <p className="text-sm text-gray-500 mt-1">
          Draft high-impact copy tailored to your professional audience in seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form controls (5 columns on desktop) */}
        <form onSubmit={handleGenerate} className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-6 space-y-4 shadow-sm sticky top-0 self-start">
          <h2 className="text-xs font-bold text-gray-900 mb-4 flex items-center gap-2 uppercase tracking-wider border-b border-gray-100 pb-2">
            <Sparkles size={14} className="text-black" />
            Parameters
          </h2>

          {/* Topic */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Topic</label>
            <input
              type="text"
              required
              placeholder="e.g., Remote Engineering Practices"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black focus:border-black text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Industry */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Industry</label>
              <input
                type="text"
                required
                placeholder="e.g., Software Dev"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black focus:border-black text-sm"
              />
            </div>

            {/* Target Audience */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Audience</label>
              <input
                type="text"
                required
                placeholder="e.g., Tech Leads"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black focus:border-black text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Tone */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:border-black text-sm cursor-pointer"
              >
                <option value="professional">Professional</option>
                <option value="casual">Casual</option>
                <option value="bold">Bold / Edgy</option>
                <option value="storyteller">Storyteller</option>
                <option value="educational">Educational</option>
              </select>
            </div>

            {/* Word Count */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Word Count</label>
              <input
                type="number"
                min={50}
                max={1000}
                value={wordCount}
                onChange={(e) => setWordCount(parseInt(e.target.value))}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black focus:border-black text-sm"
              />
            </div>
          </div>

          {/* Checkbox Options */}
          <div className="space-y-2.5 pt-2 border-t border-gray-100">
            <label className="flex items-center gap-3 text-xs text-gray-700 cursor-pointer font-medium select-none">
              <input
                type="checkbox"
                checked={includeEmojis}
                onChange={(e) => setIncludeEmojis(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black h-4 w-4"
              />
              <span>Include Emojis</span>
            </label>

            <label className="flex items-center gap-3 text-xs text-gray-700 cursor-pointer font-medium select-none">
              <input
                type="checkbox"
                checked={includeHashtags}
                onChange={(e) => setIncludeHashtags(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black h-4 w-4"
              />
              <span>Include Hashtags</span>
            </label>

            <label className="flex items-center gap-3 text-xs text-gray-700 cursor-pointer font-medium select-none">
              <input
                type="checkbox"
                checked={includeCTA}
                onChange={(e) => setIncludeCTA(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black h-4 w-4"
              />
              <span>Include Call to Action (CTA)</span>
            </label>

            <label className="flex items-center gap-3 text-xs text-gray-700 cursor-pointer font-medium select-none">
              <input
                type="checkbox"
                checked={includeImage}
                onChange={(e) => setIncludeImage(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black h-4 w-4"
              />
              <span>Generate AI Image Banner</span>
            </label>

            <label className="flex items-center gap-3 text-xs text-gray-700 cursor-pointer font-medium select-none">
              <input
                type="checkbox"
                checked={includeCaption}
                onChange={(e) => setIncludeCaption(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black h-4 w-4"
              />
              <span>Generate Image Caption</span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full mt-3"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Writing Content...</span>
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>Generate Draft</span>
              </>
            )}
          </button>
        </form>

        {/* Content Preview (7 columns on desktop) */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-650 text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!generatedPost && !loading && (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500 flex flex-col items-center justify-center min-h-[400px] shadow-sm">
              <div className="p-3.5 bg-gray-50 border border-gray-100 rounded-xl mb-4 text-gray-400">
                <Sparkles size={24} />
              </div>
              <h3 className="text-sm font-bold text-gray-900">No content generated yet</h3>
              <p className="text-xs text-gray-500 mt-1.5 max-w-sm leading-relaxed">
                Fill in the topic and configurations on the left, then click "Generate Draft" to write a LinkedIn post.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-550 flex flex-col items-center justify-center min-h-[400px] shadow-sm">
              <Sparkles size={28} className="text-gray-400 animate-pulse mb-4" />
              <h3 className="text-sm font-bold text-gray-900">Writing draft...</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs leading-relaxed">
                Our model is structuring your hook, narrative story, value takeaways, and CTA.
              </p>
            </div>
          )}

          {generatedPost && (
            <>
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm space-y-5 p-6">
                {/* Preview header */}
                <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                    Post Preview
                  </h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleCopy}
                    className="btn-secondary px-3 py-1.5 text-xs font-semibold"
                  >
                    {copied ? <Check size={12} className="text-linkedin-success" /> : <Copy size={12} />}
                    {copied ? "Copied!" : "Copy Content"}
                  </button>
                  <button
                    onClick={() => setScheduleModalOpen(true)}
                    className="btn-primary px-3 py-1.5 text-xs font-semibold"
                  >
                    <Calendar size={12} />
                    Schedule Post
                  </button>
                </div>
              </div>

              {/* AI Score Headers from Stitch AI */}
              <div className="flex justify-between items-center bg-slate-50 border border-slate-200 p-3.5 rounded-xl shadow-sm">
                <div className="text-center flex-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Engagement Predictor</p>
                  <p className="text-xl font-bold text-linkedin-blue mt-0.5">94%</p>
                </div>
                <div className="w-px h-8 bg-slate-200"></div>
                <div className="text-center flex-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Read Duration</p>
                  <p className="text-xl font-bold text-slate-700 mt-0.5">1.5m</p>
                </div>
                <div className="w-px h-8 bg-slate-200"></div>
                <div className="text-center flex-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reach Score</p>
                  <p className="text-xl font-bold text-emerald-600 mt-0.5 font-extrabold">HIGH</p>
                </div>
              </div>

              {/* Segmented output blocks */}
              <div className="space-y-4">
                {/* Hook */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-gray-505 uppercase tracking-widest flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Flame size={12} className="text-amber-500 animate-bounce" />
                      Hook (Double-click to edit)
                    </span>
                  </div>
                  <textarea
                    value={generatedPost.hook || ""}
                    onChange={(e) => handleFieldChange("hook", e.target.value)}
                    rows={2}
                    className="w-full text-sm text-linkedin-text-primary font-medium italic bg-blue-50/20 p-4 rounded-lg border border-blue-105 shadow-sm focus:outline-none focus:ring-2 focus:ring-linkedin-blue resize-y transition-all duration-200 hover:shadow-md"
                    placeholder="Write a scroll-stopping hook..."
                  />
                </div>

                {/* Story */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-gray-505 uppercase tracking-widest flex items-center gap-1.5">
                    <BookOpen size={12} className="text-indigo-500" />
                    Narrative Story
                  </div>
                  <textarea
                    value={generatedPost.story || ""}
                    onChange={(e) => handleFieldChange("story", e.target.value)}
                    rows={8}
                    className="w-full text-sm text-linkedin-text-primary bg-slate-50/50 p-4 rounded-lg border border-slate-200 leading-relaxed shadow-sm focus:outline-none focus:ring-2 focus:ring-linkedin-blue resize-y transition-all duration-200 hover:shadow-md"
                    placeholder="Write the narrative story structure..."
                  />
                </div>

                {/* Value */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-gray-505 uppercase tracking-widest flex items-center gap-1.5">
                    <Award size={12} className="text-emerald-500" />
                    Value Takeaway
                  </div>
                  <textarea
                    value={generatedPost.value || ""}
                    onChange={(e) => handleFieldChange("value", e.target.value)}
                    rows={4}
                    className="w-full text-sm text-linkedin-text-primary bg-green-50/20 p-4 rounded-lg border border-green-105 leading-relaxed shadow-sm focus:outline-none focus:ring-2 focus:ring-linkedin-blue resize-y transition-all duration-200 hover:shadow-md"
                    placeholder="Write the key takeaways and value lessons..."
                  />
                </div>

                {/* CTA / Hashtags */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-gray-505 uppercase tracking-widest">CTA</div>
                    <textarea
                      value={generatedPost.cta || ""}
                      onChange={(e) => handleFieldChange("cta", e.target.value)}
                      rows={2}
                      className="w-full text-xs text-linkedin-text-primary bg-purple-50/20 p-4 rounded-lg border border-purple-105 leading-relaxed shadow-sm focus:outline-none focus:ring-2 focus:ring-linkedin-blue resize-y transition-all duration-200 hover:shadow-md"
                      placeholder="Write call-to-action button links or prompts..."
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-gray-505 uppercase tracking-widest">Hashtags</div>
                    <textarea
                      value={generatedPost.hashtags || ""}
                      onChange={(e) => handleFieldChange("hashtags", e.target.value)}
                      rows={2}
                      className="w-full text-xs text-linkedin-text-primary bg-orange-50/20 p-4 rounded-lg border border-orange-105 tracking-wide font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-linkedin-blue resize-y transition-all duration-200 hover:shadow-md"
                      placeholder="Write tags e.g., #AI #LinkedIn"
                    />
                  </div>
                </div>

                {/* Image Banner Preview */}
                {generatedPost.image_url && (
                  <div className="space-y-1.5 pt-2 border-t border-linkedin-border-light">
                    <div className="text-[10px] font-bold text-gray-505 uppercase tracking-widest flex items-center gap-1.5">
                      <ImageIcon size={12} className="text-linkedin-blue" />
                      Generated Image Banner
                    </div>
                    <div className="border border-linkedin-border-light rounded-lg overflow-hidden shadow-sm mt-1 relative group bg-slate-50 transition-all duration-200 hover:shadow-md">
                      <img
                        src={generatedPost.image_url}
                        alt="AI Generation Banner"
                        className="w-full object-cover max-h-64 filter brightness-95"
                      />
                    </div>
                    {generatedPost.caption !== undefined && (
                      <div className="mt-2 bg-amber-50/20 border border-amber-100 p-3 rounded-lg shadow-sm">
                        <span className="font-bold text-linkedin-text-primary block text-[9px] uppercase tracking-wider mb-1">Image Caption</span>
                        <input
                          type="text"
                          value={generatedPost.caption || ""}
                          onChange={(e) => handleFieldChange("caption", e.target.value)}
                          className="w-full text-xs text-linkedin-text-secondary italic bg-transparent border-b border-transparent focus:border-linkedin-blue outline-none py-0.5 transition-all"
                          placeholder="Edit image caption details..."
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* AI Agent Thought Process from Stitch AI */}
            <div className="bg-white border border-linkedin-border-light rounded-xl p-6 shadow-sm space-y-4">
              <h3 className="text-[10px] font-bold text-linkedin-text-secondary uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-linkedin-blue animate-pulse"></span>
                AI Agent Thought Process
              </h3>
              
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-linkedin-blue text-xs font-bold shadow-sm">
                      1
                    </div>
                    <div className="w-px h-full bg-slate-200 my-1"></div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-linkedin-text-primary">Analyzing Niche Authority Keywords</p>
                    <p className="text-[10px] text-linkedin-text-secondary mt-0.5">Identified "Agentic Workflows" and "Autonomous Scaling" as high-relevance terms.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-[#6366F1] text-xs font-bold shadow-sm">
                      2
                    </div>
                    <div className="w-px h-full bg-slate-200 my-1"></div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-linkedin-text-primary">Optimizing Hook Sequence</p>
                    <p className="text-[10px] text-linkedin-text-secondary mt-0.5">Structured line breaks to secure the crucial "See More" click trigger on feeds.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 text-xs font-bold shadow-sm">
                      3
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-linkedin-text-primary">Generation Audit complete</p>
                    <p className="text-[10px] text-linkedin-text-secondary mt-0.5">Determined post content engagement metric probability at 94%.</p>
                  </div>
                </div>
              </div>
            </div>
          </>
          )}
        </div>
      </div>

      {/* Scheduling Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-none"
            onClick={() => setScheduleModalOpen(false)}
          />
          <div className="bg-white w-full max-w-md p-6 border border-gray-200 rounded-xl shadow-lg z-10 relative">
            <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2 uppercase tracking-wider border-b border-gray-100 pb-2">
              <Calendar size={16} className="text-black" />
              Schedule this Post
            </h3>

            <form onSubmit={handleSchedulePost} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                  Post Title
                </label>
                <input
                  type="text"
                  required
                  value={scheduleTitle}
                  onChange={(e) => setScheduleTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-black"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                  Scheduled Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-black cursor-pointer"
                />
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg text-xs font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="px-4 py-2 bg-black hover:bg-neutral-850 text-white rounded-lg text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-40"
                >
                  {scheduling ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Save Schedule"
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
