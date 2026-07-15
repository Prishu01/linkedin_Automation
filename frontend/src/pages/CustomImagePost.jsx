import React, { useState, useRef, useCallback, useEffect } from "react";
import { aiService, postService } from "../services/api";
import {
  Upload,
  Image as ImageIcon,
  Sparkles,
  Calendar,
  Copy,
  Check,
  AlertCircle,
  X,
  FileImage,
  Tag,
  MessageSquare,
  FileText,
  Search,
  Award,
} from "lucide-react";

export default function CustomImagePost() {
  // Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Options
  const [tone, setTone] = useState("professional");
  const [industry, setIndustry] = useState("");
  const [audience, setAudience] = useState("");

  // Generation state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedPost, setGeneratedPost] = useState(null);
  const [copied, setCopied] = useState(false);

  // Editing state
  const [selectedStyle, setSelectedStyle] = useState("professional");
  const [editedContent, setEditedContent] = useState("");

  // Schedule modal state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleTitle, setScheduleTitle] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduling, setScheduling] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);

  // Initialize and update the editable content text area when selected style changes
  useEffect(() => {
    if (generatedPost && generatedPost.captions) {
      const captionText = generatedPost.captions[selectedStyle] || "";
      const ctaText = generatedPost.cta ? `\n\n${generatedPost.cta}` : "";
      const hashtagsText = generatedPost.hashtags ? `\n\n${generatedPost.hashtags}` : "";
      setEditedContent(`${captionText}${ctaText}${hashtagsText}`);
    }
  }, [generatedPost, selectedStyle]);

  // --- File Handling ---
  const handleFileSelect = (file) => {
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      setError("Unsupported file type. Please upload a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File too large. Maximum size is 10 MB.");
      return;
    }
    setError("");
    setSelectedFile(file);
    setGeneratedPost(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreviewUrl(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e) => handleFileSelect(e.target.files[0]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files[0]);
  }, []);

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);

  const clearImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setGeneratedPost(null);
    setEditedContent("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // --- Generate ---
  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFile) { setError("Please upload an image first."); return; }
    setError("");
    setLoading(true);
    setGeneratedPost(null);
    try {
      const data = await aiService.analyzeImage(selectedFile, {
        tone,
        industry: industry || "Technology",
        audience: audience || "professionals",
      });
      setGeneratedPost(data);
      setSelectedStyle("professional");
      setScheduleTitle("Custom Image Post");
    } catch (err) {
      setError(err?.response?.data?.detail || "Vision analysis failed. Please check your API keys or try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // --- Copy ---
  const handleCopy = () => {
    if (!editedContent) return;
    navigator.clipboard.writeText(editedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- Schedule ---
  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!editedContent || !scheduleTime) return;
    setScheduling(true);
    try {
      await postService.schedulePost(
        scheduleTitle,
        editedContent,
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
        <h1 className="text-3xl font-extrabold text-white tracking-tight m-0">
          Custom Image Post
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Upload your photo — our Vision AI will analyze object features, text, and achievements to write tailored captions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Panel — Upload + Options */}
        <form onSubmit={handleAnalyze} className="lg:col-span-5 space-y-5">

          {/* Drop Zone */}
          <div
            className={`glass-card border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
              isDragging
                ? "border-purple-400 bg-purple-500/10 scale-[1.01]"
                : previewUrl
                ? "border-white/20 bg-white/[0.02]"
                : "border-white/10 hover:border-purple-500/40 hover:bg-white/[0.03]"
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => !previewUrl && fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleInputChange}
            />

            {previewUrl ? (
              <div className="relative group">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full max-h-72 object-cover rounded-xl shadow-lg"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                    className="px-4 py-2 bg-white/10 backdrop-blur border border-white/20 rounded-xl text-white text-sm font-semibold hover:bg-white/20 transition-all flex items-center gap-2"
                  >
                    <FileImage size={14} /> Change
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); clearImage(); }}
                    className="px-4 py-2 bg-red-500/20 backdrop-blur border border-red-500/30 rounded-xl text-red-300 text-sm font-semibold hover:bg-red-500/30 transition-all flex items-center gap-2"
                  >
                    <X size={14} /> Remove
                  </button>
                </div>
                <div className="mt-3 text-xs text-gray-400 truncate">{selectedFile?.name}</div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 py-4">
                <div className="h-16 w-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                  <Upload size={28} className="text-purple-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-200">
                    Drop your photo here or{" "}
                    <span className="text-purple-400 underline underline-offset-2">browse</span>
                  </p>
                  <p className="text-xs text-gray-500 mt-1">JPEG, PNG, WebP, GIF · Max 10 MB</p>
                </div>
              </div>
            )}
          </div>

          {/* Options */}
          <div className="glass-card p-5 border border-white/[0.08] space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles size={14} className="text-purple-400" />
              Post Options
            </h2>

            {/* Tone */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Default Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-4 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/60 text-sm"
              >
                <option value="professional" className="bg-[#12131a]">Professional</option>
                <option value="casual" className="bg-[#12131a]">Casual</option>
                <option value="bold" className="bg-[#12131a]">Bold / Edgy</option>
                <option value="storyteller" className="bg-[#12131a]">Storyteller</option>
                <option value="educational" className="bg-[#12131a]">Educational</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Industry */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Industry</label>
                <input
                  type="text"
                  placeholder="e.g., Technology"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/60 text-sm"
                />
              </div>
              {/* Audience */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Audience</label>
                <input
                  type="text"
                  placeholder="e.g., Tech Leads"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/60 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Analyze Button */}
          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-[0.98] text-white font-semibold rounded-xl transition-all shadow-lg shadow-purple-600/20 hover:shadow-purple-600/35 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            {loading ? (
              <>
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Running Vision AI Pipeline...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Analyze & Generate Post</span>
              </>
            )}
          </button>
        </form>

        {/* Right Panel — Result */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {!generatedPost && !loading && (
            <div className="glass-card p-12 border border-white/[0.08] text-center flex flex-col items-center justify-center min-h-[450px]">
              <div className="p-5 bg-white/[0.02] border border-white/[0.05] rounded-2xl mb-5">
                <ImageIcon size={36} className="text-gray-600" />
              </div>
              <h3 className="text-base font-bold text-gray-400">Vision Analysis System</h3>
              <p className="text-xs text-gray-500 mt-2 max-w-xs leading-relaxed">
                Upload your achievement certificate, launch photo, or office team picture to extract metrics, identify context, and generate creative copies.
              </p>
            </div>
          )}

          {loading && (
            <div className="glass-card p-12 border border-white/[0.08] text-center flex flex-col items-center justify-center min-h-[450px] space-y-4">
              <Sparkles size={36} className="text-purple-500/50 animate-bounce" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-gray-400">Processing Pipeline...</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  Running object scanners, transcribing text patterns, analyzing context settings, and framing copywriting options.
                </p>
              </div>
              <div className="w-full max-w-xs bg-white/5 h-1 rounded-full overflow-hidden">
                <div className="bg-purple-500 h-full rounded-full animate-pulse" style={{ width: "70%" }}></div>
              </div>
            </div>
          )}

          {generatedPost && (
            <div className="space-y-6">

              {/* Vision AI Scanned Analysis Cards */}
              <div className="glass-card border border-white/[0.08] p-5 space-y-4">
                <h3 className="text-xs font-bold text-purple-400 uppercase tracking-widest flex items-center gap-2">
                  <Search size={14} /> Scanned Vision Metrics
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Detected Objects */}
                  <div className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Detected Objects</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {generatedPost.vision_analysis?.detected_objects?.length > 0 ? (
                        generatedPost.vision_analysis.detected_objects.map((obj, i) => (
                          <span key={i} className="text-[11px] bg-purple-500/10 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/20 font-medium capitalize">
                            {obj}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-gray-500 italic">No specific objects isolated</span>
                      )}
                    </div>
                  </div>

                  {/* OCR Text */}
                  <div className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block flex items-center gap-1">
                      <FileText size={10} /> Extracted Text (OCR)
                    </span>
                    <p className="text-xs text-gray-200 mt-1 truncate">
                      {generatedPost.vision_analysis?.ocr_text || (
                        <span className="text-gray-500 italic">No text found in photo</span>
                      )}
                    </p>
                  </div>

                  {/* Context setting */}
                  <div className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Environment & Context</span>
                    <p className="text-xs text-gray-200 mt-1 font-medium capitalize">
                      {generatedPost.vision_analysis?.context || "Professional scene"}
                    </p>
                  </div>

                  {/* Achievement / Event recognized */}
                  <div className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block flex items-center gap-1">
                      <Award size={10} /> Recognized Event/milestone
                    </span>
                    <p className="text-xs text-gray-200 mt-1 font-medium">
                      {generatedPost.vision_analysis?.achievement_or_event || "General Career update"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Main Copywriting Panel */}
              <div className="glass-card border border-white/[0.08] overflow-hidden shadow-2xl p-6 space-y-6">
                
                {/* Style Tabs */}
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-white/5">
                  <div className="flex flex-wrap gap-1 bg-black/40 p-1 rounded-xl border border-white/5">
                    {["professional", "storytelling", "short", "viral"].map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setSelectedStyle(style)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all capitalize ${
                          selectedStyle === style
                            ? "bg-purple-600 text-white shadow-md"
                            : "text-gray-400 hover:text-gray-200"
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="p-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-gray-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
                    >
                      {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                      {copied ? "Copied!" : "Copy Post"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleModalOpen(true)}
                      className="p-2 bg-purple-600/20 border border-purple-500/20 hover:bg-purple-600/30 rounded-xl text-purple-300 hover:text-purple-200 transition-all flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Calendar size={14} />
                      Schedule Post
                    </button>
                  </div>
                </div>

                {/* Edit Area */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block flex items-center gap-1.5">
                    <FileText size={12} /> Post Content Editor (Editable)
                  </label>
                  <textarea
                    value={editedContent}
                    onChange={(e) => setEditedContent(e.target.value)}
                    rows={12}
                    className="w-full p-4 bg-black/40 border border-white/[0.08] focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/60 rounded-xl text-sm text-gray-200 focus:outline-none font-sans leading-relaxed resize-y"
                    placeholder="AI generated text goes here..."
                  />
                  <div className="flex justify-between items-center text-[10px] text-gray-500 px-1">
                    <span>Includes CTA & Hashtags automatically</span>
                    <span>{editedContent?.length || 0} characters</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Schedule Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setScheduleModalOpen(false)}
          />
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
                  Your post with the uploaded image will publish automatically.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSchedule} className="space-y-4">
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
