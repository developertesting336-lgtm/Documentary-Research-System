import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Database,
  Download,
  ExternalLink,
  FileText,
  LayoutGrid,
  Link2,
  Loader2,
  Mic,
  Search,
  Sparkles,
} from "lucide-react";
import ExportButtons from "./ExportButtons";
import SceneCard from "./SceneCard";
import ScrapedDataSection from "./ScrapedDataSection";
import SubscriptionModal from "./SubscriptionModal";
import {
  getLocalVideoRenderStatus,
  resolveBackendMediaUrl,
  startLocalVideoRender,
} from "../services/scriptApi";

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function withTimeRanges(scenes = []) {
  let cursor = 0;
  return scenes.map((scene) => {
    const durationSec = scene.durationSeconds || 30;
    const start = cursor;
    const end = cursor + durationSec;
    cursor = end;
    return {
      ...scene,
      timeRange: scene.timeRange || `${formatClock(start)} – ${formatClock(end)}`,
    };
  });
}

const TABS = [
  { id: "scenes", label: "Scenes", icon: LayoutGrid },
  { id: "full", label: "Full script", icon: FileText },
  { id: "narration", label: "Narration", icon: Mic },
  { id: "scraped", label: "Research data", icon: Database },
];

function ScriptPreview({
  script,
  activeTab,
  onTabChange,
  isLoading = false,
  hasError = false,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showSubModal, setShowSubModal] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderStage, setRenderStage] = useState("");
  const [videoError, setVideoError] = useState("");
  const [renderedVideoUrl, setRenderedVideoUrl] = useState("");
  const [generatedForScriptKey, setGeneratedForScriptKey] = useState(null);

  const videoRef = useRef(null);
  const isMountedRef = useRef(true);

  const scriptKey = script
    ? `${script.id || ""}|${script.sourceUrl || ""}|${script.topic || ""}|${script.title || ""}`
    : "";
  const hasVideoForCurrentScript =
    Boolean(scriptKey) &&
    generatedForScriptKey === scriptKey &&
    Boolean(renderedVideoUrl);

  useEffect(() => {
    isMountedRef.current = true;
    const videoEl = videoRef.current;
    return () => {
      isMountedRef.current = false;
      if (videoEl) {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
      }
    };
  }, []);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setSelectedIndex(0);
    setRenderedVideoUrl("");
    setRenderProgress(0);
    setRenderStage("");
    setVideoError("");
    if (activeTab === "video") {
      onTabChange?.("scenes");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptKey]);

  if (!script) return null;

  const scenes = withTimeRanges(script.scenes || []);
  const safeIndex = Math.min(selectedIndex, Math.max(scenes.length - 1, 0));
  const activeScene = scenes[safeIndex];
  const isTopicMode = script.inputType === "topic" && !script.sourceUrl;
  const warnings = Array.isArray(script.warnings) ? script.warnings : [];
  const showManualReview =
    !script.isExample && script.validationPassed === false;
  const researchSources = Array.isArray(script.researchSources)
    ? script.researchSources
    : [];

  async function handleGenerateFullVideo() {
    if (hasVideoForCurrentScript) {
      onTabChange?.("video");
      return;
    }

    onTabChange?.("video");
    setIsGeneratingVideo(true);
    setVideoError("");
    setRenderedVideoUrl("");
    setRenderProgress(2);
    setRenderStage("Starting local render engine...");

    try {
      const start = await startLocalVideoRender(script);
      if (!start?.jobId) {
        throw new Error(start?.error || "Could not start render job.");
      }

      const jobId = start.jobId;
      let completedUrl = "";

      for (let attempt = 0; attempt < 360; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        if (!isMountedRef.current) return;

        const status = await getLocalVideoRenderStatus(jobId);
        if (!isMountedRef.current) return;

        if (typeof status?.progress === "number") {
          setRenderProgress(status.progress);
        }
        if (status?.stage) {
          setRenderStage(status.stage);
        }

        if (status?.status === "completed" && status?.videoUrl) {
          completedUrl = resolveBackendMediaUrl(status.videoUrl);
          break;
        }
        if (status?.status === "failed") {
          throw new Error(status?.error || "Local video rendering failed.");
        }
      }

      if (!completedUrl) {
        throw new Error("Render timed out. Check backend logs.");
      }

      if (isMountedRef.current) {
        setRenderedVideoUrl(completedUrl);
        setGeneratedForScriptKey(scriptKey);
        setRenderProgress(100);
        setRenderStage("Video ready!");
      }
    } catch (err) {
      if (isMountedRef.current) {
        setRenderedVideoUrl("");
        setVideoError(
          err?.response?.data?.error ||
            err?.message ||
            "Could not render video. Make sure the local backend is running on port 5000."
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingVideo(false);
      }
    }
  }

  function handleContinuePreview() {
    setShowSubModal(false);
  }

  return (
    <section
      id="studio"
      className="scroll-mt-24 space-y-5 sm:space-y-6"
    >
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <h2 className="break-words font-serif text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl lg:text-[40px] lg:leading-tight">
              {script.title}
            </h2>
            <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
              {script.isExample
                ? "Example draft"
                : isTopicMode
                  ? "Topic Generated"
                  : "AI Generated"}
            </span>
            {showManualReview && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
                <AlertTriangle className="h-3 w-3" />
                <span>Manual review needed</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 sm:gap-x-6 sm:text-[13px]">
            {script.sourceUrl ? (
              <a
                href={script.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-w-0 max-w-full items-center gap-1.5 transition hover:text-indigo-600"
              >
                <Link2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                <span className="truncate font-medium">{script.domain || script.sourceUrl}</span>
              </a>
            ) : script.topic ? (
              <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                <Search className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                <span className="truncate font-medium">Topic: {script.topic}</span>
              </span>
            ) : null}

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-cyan-600" />
              <span>{script.estimatedDuration}</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <LayoutGrid className="h-3.5 w-3.5 text-violet-600" />
              <span>{scenes.length} scenes</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <FileText className="h-3.5 w-3.5 text-pink-600" />
              <span>{script.wordCount} words</span>
            </span>
          </div>
        </div>

        <ExportButtons script={{ ...script, scenes }} />
      </div>

      {/* Validation Warnings Banner */}
      {warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900">
          <p className="mb-1.5 flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            <span>Validation warnings</span>
          </p>
          <ul className="list-disc space-y-1 pl-5 text-amber-800">
            {warnings.map((warning, idx) => (
              <li key={idx}>
                {typeof warning === "string"
                  ? warning
                  : warning?.message || JSON.stringify(warning)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Research Source Links (quick preview for topic & URL scripts) */}
      {researchSources.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600">Sources:</span>
          {researchSources.slice(0, 5).map((source, idx) =>
            source.url ? (
              <a
                key={`${source.url}-${idx}`}
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-[260px] items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                <span className="truncate">{source.title || source.url}</span>
                <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
              </a>
            ) : (
              <span
                key={`${source.title}-${idx}`}
                className="inline-flex max-w-[260px] items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-700"
              >
                <span className="truncate">{source.title}</span>
              </span>
            )
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="no-scrollbar flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <nav
          className="-mb-px flex min-w-0 flex-wrap items-center gap-4 sm:gap-7"
          aria-label="Script views"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange?.(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3.5 text-xs font-semibold transition sm:text-[13px] ${
                  isActive
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {!script.isExample && (
          <button
            type="button"
            onClick={handleGenerateFullVideo}
            disabled={isGeneratingVideo}
            className="brand-gradient mb-2 inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-65 sm:text-[13px]"
          >
            {isGeneratingVideo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isGeneratingVideo
                ? `Rendering ${renderProgress}%...`
                : hasVideoForCurrentScript
                  ? "Watch video"
                  : "Generate video"}
            </span>
          </button>
        )}
      </div>

      {/* Scenes Tab */}
      {activeTab === "scenes" && (
        <div className="animate-fade-in grid grid-cols-1 gap-5 lg:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
          {/* Scene Outline */}
          <aside className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:p-4 lg:sticky lg:top-20">
            <div className="mb-2.5 flex items-center justify-between px-1 sm:mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Scene Outline
              </span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-100 px-1.5 text-[11px] font-semibold text-indigo-700">
                {scenes.length}
              </span>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 lg:max-h-[calc(100vh-11rem)] lg:flex-col lg:gap-1.5 lg:overflow-y-auto lg:overflow-x-visible lg:pb-0 lg:pr-1">
              {scenes.map((scene, index) => {
                const isActive = index === safeIndex;
                const padded = String(scene.sceneNumber).padStart(2, "0");
                return (
                  <button
                    key={scene.sceneNumber}
                    type="button"
                    onClick={() => setSelectedIndex(index)}
                    className={`flex min-w-[210px] shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 sm:min-w-[235px] lg:w-full lg:min-w-0 lg:py-3 ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-50 to-violet-50 ring-1 ring-indigo-200"
                        : "bg-slate-50/70 hover:translate-x-0.5 hover:bg-indigo-50/40 lg:bg-transparent"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition ${
                        isActive
                          ? "brand-gradient text-white shadow-sm shadow-indigo-500/25"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {padded}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-xs font-semibold sm:text-[13px] ${
                          isActive ? "text-indigo-900" : "text-slate-800"
                        }`}
                      >
                        {scene.title}
                      </p>
                      <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                        {scene.timeRange}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Selected Scene Detail */}
          <div className="min-w-0">
            {activeScene && (
              <SceneCard key={activeScene.sceneNumber} scene={activeScene} />
            )}
          </div>
        </div>
      )}

      {/* Full Script Tab */}
      {activeTab === "full" && (
        <div className="animate-fade-in grid grid-cols-1 gap-5 xl:grid-cols-2">
          {scenes.map((scene) => (
            <SceneCard key={scene.sceneNumber} scene={scene} />
          ))}
        </div>
      )}

      {/* Narration Only Tab */}
      {activeTab === "narration" && (
        <div className="animate-fade-in rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-8 lg:p-12">
          <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
            <div className="border-b border-slate-200 pb-4 sm:pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-600">
                Voiceover Readout
              </p>
              <h3 className="mt-1 break-words font-serif text-2xl font-medium text-slate-900 sm:text-3xl">
                {script.title}
              </h3>
            </div>

            {scenes.map((scene) => (
              <div key={scene.sceneNumber} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>
                    Scene {String(scene.sceneNumber).padStart(2, "0")} —{" "}
                    {scene.title}
                  </span>
                  <span className="tabular-nums text-indigo-600">
                    {scene.timeRange}
                  </span>
                </div>
                <p className="break-words text-sm leading-7 text-slate-700 sm:text-base sm:leading-8">
                  {scene.narration}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Research / Scraped Data Tab */}
      {activeTab === "scraped" && (
        <div className="animate-fade-in">
          <ScrapedDataSection script={script} />
        </div>
      )}

      {/* Full Local MP4 Video View */}
      {activeTab === "video" && !isLoading && !hasError && (
        <div className="animate-fade-in overflow-hidden rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-200 pb-3.5 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              {!isGeneratingVideo && renderedVideoUrl && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <span>Full HD MP4 Ready • Voiceover Included</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {renderedVideoUrl && (
                <a
                  href={renderedVideoUrl}
                  download={`${(script.title || "documentary")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-+|-+$/g, "")}.mp4`}
                  className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download MP4</span>
                </a>
              )}
            </div>
          </div>

          {isGeneratingVideo ? (
            <div className="flex aspect-video max-h-[68vh] w-full flex-col items-center justify-center rounded-2xl bg-[#0b0e21] p-6 text-center text-white sm:p-10">
              <div className="brand-gradient mb-4 flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg shadow-indigo-500/30">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
              <p className="font-serif text-xl sm:text-2xl">
                Rendering your full documentary MP4...
              </p>
              <p className="mt-1.5 max-w-md text-xs text-slate-300 sm:text-sm">
                {renderStage || "Generating voiceover narration and Full HD scenes..."}
              </p>

              <div className="mt-6 w-full max-w-md">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    style={{ width: `${Math.max(2, renderProgress)}%` }}
                    className="brand-gradient h-full rounded-full transition-all duration-300"
                  />
                </div>
                <p className="mt-2 text-xs font-semibold tabular-nums text-cyan-300">
                  {renderProgress}% complete
                </p>
              </div>
            </div>
          ) : renderedVideoUrl ? (
            <div className="overflow-hidden rounded-2xl bg-[#060914] shadow-lg ring-1 ring-slate-900/15">
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                src={renderedVideoUrl}
                className="aspect-video max-h-[72vh] w-full bg-[#060914] object-contain"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          ) : (
            <div className="flex aspect-video max-h-[60vh] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="font-serif text-xl text-slate-900">
                {videoError ? "Could not render documentary MP4" : "Ready to render documentary"}
              </p>
              <p className="mt-1.5 max-w-md text-xs text-slate-600">
                {videoError || "Click Generate video to render a full MP4 with local voiceover narration and synced scenes."}
              </p>
              <button
                type="button"
                onClick={handleGenerateFullVideo}
                className="brand-gradient mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{videoError ? "Try again" : "Generate video"}</span>
              </button>
            </div>
          )}
        </div>
      )}

      <SubscriptionModal
        isOpen={showSubModal}
        onClose={() => setShowSubModal(false)}
        onContinuePreview={handleContinuePreview}
      />
    </section>
  );
}

export default ScriptPreview;
