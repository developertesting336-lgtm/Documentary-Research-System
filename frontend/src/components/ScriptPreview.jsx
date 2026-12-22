import { useEffect, useRef, useState } from "react";
import {
  Clock,
  Crown,
  Database,
  Download,
  FileText,
  LayoutGrid,
  Link2,
  Loader2,
  Mic,
  Sparkles,
  Volume2,
} from "lucide-react";
import ExportButtons from "./ExportButtons";
import SceneCard from "./SceneCard";
import ScrapedDataSection from "./ScrapedDataSection";
import SubscriptionModal from "./SubscriptionModal";
import CinematicPreviewPlayer from "./CinematicPreviewPlayer";
import {
  startVideoPreview,
} from "../services/scriptApi";

const PREVIEW_LIMIT_SECONDS = 15;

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
  { id: "scraped", label: "Scraped data", icon: Database },
];

function ScriptPreview({ script, activeTab, onTabChange }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showSubModal, setShowSubModal] = useState(false);
  const [previewUnlocked, setPreviewUnlocked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(PREVIEW_LIMIT_SECONDS);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoNotice, setVideoNotice] = useState("");
  const [videoSrc, setVideoSrc] = useState("/demo-video.mp4");
  const [geminiPreview, setGeminiPreview] = useState(null);
  const [generatedForScriptKey, setGeneratedForScriptKey] = useState(null);
  const [isMutedFallback, setIsMutedFallback] = useState(false);
  const videoRef = useRef(null);

  const scriptKey = script
    ? `${script.id || ""}|${script.sourceUrl || ""}|${script.title || ""}`
    : "";
  const hasVideoForCurrentScript =
    Boolean(scriptKey) && generatedForScriptKey === scriptKey;

  useEffect(() => {
    setGeminiPreview(null);
    setVideoNotice("");
    setPreviewUnlocked(false);
    setSecondsLeft(PREVIEW_LIMIT_SECONDS);
  }, [scriptKey]);

  useEffect(() => {
    if (activeTab !== "video" || isGeneratingVideo || geminiPreview) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;

    videoEl.currentTime = 0;
    const attemptPlay = async () => {
      try {
        videoEl.muted = false;
        setIsMutedFallback(false);
        await videoEl.play();
      } catch {
        videoEl.muted = true;
        setIsMutedFallback(true);
        try {
          await videoEl.play();
        } catch {
          // Ignore if browser strictly blocks autoplay
        }
      }
    };
    attemptPlay();
  }, [activeTab, isGeneratingVideo, videoSrc, geminiPreview]);

  if (!script) return null;

  const scenes = withTimeRanges(script.scenes || []);
  const safeIndex = Math.min(selectedIndex, Math.max(scenes.length - 1, 0));
  const activeScene = scenes[safeIndex];

  async function handleGenerate15sVideo() {
    if (hasVideoForCurrentScript) {
      onTabChange?.("video");
      return;
    }

    onTabChange?.("video");
    setIsGeneratingVideo(true);
    setGeminiPreview(null);
    setPreviewUnlocked(false);
    setSecondsLeft(PREVIEW_LIMIT_SECONDS);
    setVideoNotice("Preparing your Scene 01 video preview...");

    const sceneOne = scenes[0] || null;

    try {
      const result = await startVideoPreview({
        title: sceneOne?.title || script.title,
        prompt: sceneOne?.visualDirection || script.summary || script.title,
        narration: sceneOne?.narration || script.summary || "",
        scenes: sceneOne ? [sceneOne] : [],
      });

      if (result?.mode === "gemini-cinematic" && (result.audioUrl || result.images?.length)) {
        setGeminiPreview(result);
        setGeneratedForScriptKey(scriptKey);
        setVideoNotice("Scene 01 preview is ready! Playing now.");
      } else {
        setVideoSrc("/demo-video.mp4");
        setGeneratedForScriptKey(scriptKey);
        setVideoNotice("Showing Scene 01 preview.");
      }
    } catch (err) {
      const detail =
        err?.response?.data?.error ||
        err?.message ||
        "Video preview unavailable.";
      setVideoSrc("/demo-video.mp4");
      setGeneratedForScriptKey(scriptKey);
      setVideoNotice(`${detail} Showing 15-second demo preview.`);
    } finally {
      setIsGeneratingVideo(false);
    }
  }

  function handleVideoTimeUpdate() {
    const videoEl = videoRef.current;
    if (!videoEl || previewUnlocked) return;

    const current = videoEl.currentTime;
    setSecondsLeft(Math.max(0, Math.ceil(PREVIEW_LIMIT_SECONDS - current)));

    if (current >= PREVIEW_LIMIT_SECONDS) {
      videoEl.pause();
      videoEl.currentTime = PREVIEW_LIMIT_SECONDS;
      setShowSubModal(true);
    }
  }

  function handleContinuePreview() {
    setPreviewUnlocked(true);
    setShowSubModal(false);
    videoRef.current?.play().catch(() => {});
  }

  function handleUnmute() {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.muted = false;
    setIsMutedFallback(false);
    videoEl.play().catch(() => {});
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
              {script.isExample ? "Example draft" : "AI Generated"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 sm:gap-x-6 sm:text-[13px]">
            <a
              href={script.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 max-w-full items-center gap-1.5 transition hover:text-indigo-600"
            >
              <Link2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
              <span className="truncate font-medium">{script.domain}</span>
            </a>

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
            onClick={handleGenerate15sVideo}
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
                ? "Generating..."
                : hasVideoForCurrentScript
                  ? "Watch preview"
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

      {/* Scraped Data Tab */}
      {activeTab === "scraped" && (
        <div className="animate-fade-in">
          <ScrapedDataSection script={script} />
        </div>
      )}

      {/* 15s AI Video Generation View */}
      {activeTab === "video" && (
        <div className="animate-fade-in overflow-hidden rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-200 pb-3.5 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                <Sparkles className="h-3 w-3" />
                <span>15s AI Video Preview</span>
              </span>
              {!isGeneratingVideo && !previewUnlocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                  <Crown className="h-3 w-3" />
                  <span>{secondsLeft}s left</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSubModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>Upgrade for full video</span>
              </button>
              <a
                href={videoSrc}
                download="framewrite-15s-preview.mp4"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Download className="h-3.5 w-3.5 text-indigo-600" />
                <span>Download</span>
              </a>
            </div>
          </div>

          {videoNotice && (
            <p className="mb-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2 text-xs text-indigo-800">
              {videoNotice}
            </p>
          )}

          {isGeneratingVideo ? (
            <div className="flex aspect-video max-h-[68vh] w-full flex-col items-center justify-center rounded-2xl bg-[#0b0e21] p-6 text-center text-white">
              <div className="brand-gradient mb-4 flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg shadow-indigo-500/30">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
              <p className="font-serif text-xl sm:text-2xl">
                Generating your video preview...
              </p>
              <p className="mt-1.5 max-w-md text-xs text-slate-300">
                Crafting your narration, visuals, and scene timing. This usually
                takes a few seconds.
              </p>
            </div>
          ) : geminiPreview ? (
            <CinematicPreviewPlayer
              preview={geminiPreview}
              durationSeconds={PREVIEW_LIMIT_SECONDS}
              unlocked={previewUnlocked}
              onLimitReached={() => setShowSubModal(true)}
              onUpgrade={() => setShowSubModal(true)}
            />
          ) : (
            <div className="relative w-full overflow-hidden rounded-2xl bg-[#071520] shadow-lg ring-1 ring-slate-900/15">
              <video
                ref={videoRef}
                controls
                autoPlay
                playsInline
                preload="auto"
                onTimeUpdate={handleVideoTimeUpdate}
                src={videoSrc}
                className="aspect-video max-h-[68vh] w-full bg-[#071520] object-cover"
              >
                Your browser does not support the video tag.
              </video>

              {isMutedFallback && (
                <button
                  type="button"
                  onClick={handleUnmute}
                  className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-indigo-600"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Unmute</span>
                </button>
              )}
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
