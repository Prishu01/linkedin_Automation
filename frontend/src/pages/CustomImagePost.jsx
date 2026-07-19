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
  Search,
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
      setScheduleTitle(data?.topic || "Custom Image Post");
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
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight m-0">
          Custom Image Post
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Upload your photo — our Vision AI will analyze object features, text, and achievements to write tailored captions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Panel — Upload + Options */}
        <form onSubmit={handleAnalyze} className="lg:col-span-5 space-y-5">
          {/* Drop Zone */}
          <div
            className={`bg-white border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center ${
              isDragging
                ? "border-black bg-gray-55 scale-[1.01]"
                : previewUrl
                ? "border-gray-200 bg-white"
                : "border-gray-300 hover:border-black hover:bg-gray-50/50"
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
              <div className="relative group w-full">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full max-h-72 object-cover rounded-lg shadow-sm"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                    className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-gray-900 text-xs font-semibold hover:bg-white transition-all flex items-center gap-1.5"
                  >
                    <FileImage size={12} /> Change
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); clearImage(); }}
                    className="px-3 py-1.5 bg-white border border-red-200 hover:bg-red-50 rounded-lg text-red-650 text-xs font-semibold hover:bg-white transition-all flex items-center gap-1.5"
                  >
                    <X size={12} /> Remove
                  </button>
                </div>
                <div className="mt-3 text-xs text-gray-500 truncate">{selectedFile?.name}</div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 py-4">
                <div className="h-14 w-14 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center">
                  <Upload size={22} className="text-gray-500" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-800">
                    Drop your photo here or{" "}
                    <span className="text-black underline underline-offset-2 cursor-pointer font-bold">browse</span>
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1">JPEG, PNG, WebP, GIF · Max 10 MB</p>
                </div>
              </div>
            )}
          </div>

          {/* Options */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-xs font-bold text-gray-900 flex items-center gap-2 uppercase tracking-wider border-b border-gray-100 pb-2">
              <Sparkles size={12} className="text-black" />
              Post Options
            </h2>

            {/* Tone */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Default Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-black text-sm cursor-pointer"
              >
                <option value="professional">Professional</option>
                <option value="casual">Casual</option>
                <option value="bold">Bold / Edgy</option>
                <option value="storyteller">Storyteller</option>
                <option value="educational">Educational</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Industry */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Industry</label>
                <input
                  type="text"
                  placeholder="e.g., Technology"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black text-sm"
                />
              </div>
              {/* Audience */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Audience</label>
                <input
                  type="text"
                  placeholder="e.g., Tech Leads"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black text-sm"
                />
              </div>
            </div>
          </div>

          {/* Analyze Button */}
          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-2.5 bg-black hover:bg-neutral-850 active:scale-[0.98] text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-40 text-sm"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Running Vision AI Pipeline...</span>
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>Analyze & Generate Post</span>
              </>
            )}
          </button>
        </form>

        {/* Right Panel — Result */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-650 text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!generatedPost && !loading && (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[450px] shadow-sm">
              <div className="p-4 bg-gray-55 border border-gray-150 rounded-xl mb-4 text-gray-400">
                <ImageIcon size={28} />
              </div>
              <h3 className="text-sm font-bold text-gray-900">Vision Analysis System</h3>
              <p className="text-xs text-gray-500 mt-2 max-w-xs leading-relaxed">
                Upload your achievement certificate, launch photo, or office team picture to extract metrics, identify context, and generate creative copies.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[450px] space-y-4 shadow-sm">
              <Sparkles size={28} className="text-gray-400 animate-bounce" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-gray-900">Processing Pipeline...</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                  Running object scanners, transcribing text patterns, analyzing context settings, and framing copywriting options.
                </p>
              </div>
            </div>
          )}

          {generatedPost && (
            <div className="space-y-6">
              {/* Vision AI Scanned Analysis Cards */}
              <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 shadow-sm">
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-2">
                  <Search size={14} /> Scanned Vision Metrics
                </h3>

                {/* Detected Topic */}
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Detected Topic</span>
                  <p className="text-sm text-gray-900 mt-1 font-bold">
                    {generatedPost.topic || generatedPost.vision_analysis?.topic || (
                      <span className="text-gray-550 italic font-normal">No topic identified</span>
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Detected Objects */}
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-1">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Detected Objects</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {generatedPost.vision_analysis?.detected_objects?.length > 0 ? (
                        generatedPost.vision_analysis.detected_objects.map((obj, i) => (
                          <span key={i} className="text-[10px] bg-gray-205 text-gray-800 px-2 py-0.5 rounded-full border border-gray-300 font-medium capitalize">
                            {obj}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-gray-500 italic font-medium">No specific objects isolated</span>
                      )}
                    </div>
                  </div>

                  {/* OCR Text */}
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-1">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block flex items-center gap-1">
                      Extracted Text (OCR)
                    </span>
                    <p className="text-xs text-gray-850 mt-1 truncate font-medium">
                      {generatedPost.vision_analysis?.ocr_text || (
                        <span className="text-gray-550 italic font-normal">No text found in photo</span>
                      )}
                    </p>
                  </div>

                  {/* Context setting */}
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-1">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Environment & Context</span>
                    <p className="text-xs text-gray-850 mt-1 font-semibold capitalize">
                      {generatedPost.vision_analysis?.context || "Professional scene"}
                    </p>
                  </div>

                  {/* Achievement / Event recognized */}
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-1">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block flex items-center gap-1">
                      Recognized Milestone
                    </span>
                    <p className="text-xs text-gray-850 mt-1 font-semibold">
                      {generatedPost.vision_analysis?.achievement_or_event || "General Career update"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Main Copywriting Panel */}
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm p-6 space-y-5">
                {/* Style Tabs */}
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-gray-100">
                  <div className="flex flex-wrap gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
                    {["professional", "storytelling", "short", "viral"].map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setSelectedStyle(style)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all capitalize ${
                          selectedStyle === style
                            ? "bg-white text-gray-900 border border-gray-250/20 shadow-sm"
                            : "text-gray-550 hover:text-gray-900"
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
                      className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-gray-700 hover:text-gray-900 transition-all flex items-center gap-1.5 text-xs font-semibold"
                    >
                      {copied ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                      {copied ? "Copied!" : "Copy Post"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleModalOpen(true)}
                      className="px-3 py-1.5 bg-black hover:bg-neutral-850 rounded-lg text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Calendar size={12} />
                      Schedule Post
                    </button>
                  </div>
                </div>

                {/* Edit Area */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block flex items-center gap-1.5">
                    Post Content Editor (Editable)
                  </label>
                  <textarea
                    value={editedContent}
                    onChange={(e) => setEditedContent(e.target.value)}
                    rows={10}
                    className="w-full p-4 bg-white border border-gray-300 focus:border-black focus:ring-1 focus:ring-black rounded-lg text-sm text-gray-800 focus:outline-none font-sans leading-relaxed resize-y"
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
            className="fixed inset-0 bg-black/30 backdrop-blur-none"
            onClick={() => setScheduleModalOpen(false)}
          />
          <div className="bg-white w-full max-w-md p-6 border border-gray-200 rounded-xl shadow-lg z-10 relative">
            <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2 uppercase tracking-wider border-b border-gray-100 pb-2">
              <Calendar size={16} className="text-black" />
              Schedule this Post
            </h3>

            {scheduleSuccess ? (
              <div className="text-center py-6 space-y-3">
                <Check size={24} className="text-green-600 mx-auto" />
                <h4 className="text-gray-900 font-bold">Successfully Scheduled!</h4>
                <p className="text-xs text-gray-500">
                  Your post with the uploaded image will publish automatically.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSchedule} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                    Post Title
                  </label>
                  <input
                    type="text"
                    required
                    value={scheduleTitle}
                    onChange={(e) => setScheduleTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-black"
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
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setScheduleModalOpen(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-55 rounded-lg text-xs font-semibold transition-all"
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
            )}
          </div>
        </div>
      )}
    </div>
  );
}
