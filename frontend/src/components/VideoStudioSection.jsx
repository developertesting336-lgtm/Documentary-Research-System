import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  Film,
  History,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";

const RENDERER_BASE = import.meta.env.DEV
  ? "/api/renderer"
  : import.meta.env.VITE_VIDEO_RENDERER_URL || "";

const VOICES = [
  { id: "en-IN-NeerjaNeural", label: "English Female (Neerja)" },
  { id: "en-IN-PrabhatNeural", label: "English Male (Prabhat)" },
  { id: "hi-IN-SwaraNeural", label: "Hindi Female (Swara)" },
  { id: "hi-IN-MadhurNeural", label: "Hindi Male (Madhur)" },
];

function buildJobId(title) {
  const slug = String(title || "doc")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return `${slug || "doc"}_${Date.now().toString(36)}`;
}

function VideoStudioSection({ script }) {
  const [approved, setApproved] = useState(false);
  const [voice, setVoice] = useState("en-IN-NeerjaNeural");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [resolution, setResolution] = useState("720p");
  const [captions, setCaptions] = useState(true);
  const [music, setMusic] = useState(false);

  const [jobId, setJobId] = useState("");
  const [jobStatus, setJobStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const pollRef = useRef(null);

  // Reset approval when switching to a new script
  useEffect(() => {
    setApproved(false);
    setError("");
  }, [script?.title, script?.sourceUrl]);

  async function loadHistory() {
    if (!RENDERER_BASE) return;
    try {
      const res = await fetch(`${RENDERER_BASE}/api/video/jobs`);
      if (!res.ok) return;
      const data = await res.json();
      setHistory(Array.isArray(data.jobs) ? data.jobs.slice(0, 6) : []);
    } catch {
      // Renderer offline
    }
  }

  useEffect(() => {
    loadHistory();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  function startPolling(id) {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${RENDERER_BASE}/api/video/jobs/${id}/progress`);
        if (!res.ok) return;
        const data = await res.json();
        setJobStatus(data);

        if (["completed", "failed", "cancelled"].includes(data.status)) {
          clearInterval(pollRef.current);
          pollRef.current = null;
          loadHistory();
        }
      } catch {
        // Retry next tick
      }
    }, 3000);
  }

  async function handleQueueJob() {
    if (!approved || !script?.scenes?.length) return;
    if (!RENDERER_BASE) {
      setError("Video renderer service URL is not configured.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    const nextJobId = buildJobId(script.title);

    const payload = {
      job_id: nextJobId,
      title: script.title || "Documentary",
      aspect_ratio: aspectRatio,
      tts: "edge-tts",
      scenes: script.scenes.map((scene, index) => ({
        id: scene.sceneNumber || index + 1,
        section_title: scene.title || `Scene ${index + 1}`,
        narration: scene.narration || "",
        visual: scene.visualDirection || "",
        query: scene.title || script.title || "technology",
        voice,
        transition: scene.transition || "fade",
        camera: scene.cameraMovement || "slow zoom",
        on_screen_text: scene.onScreenText || "",
      })),
      media: {
        order: [
          "pixabay_video",
          "pexels_video",
          "pixabay_image",
          "pexels_image",
          "threejs",
        ],
        safe_search: true,
        deduplicate: true,
      },
      render: {
        engine: "remotion",
        graphics: "threejs",
        encoder: "ffmpeg",
        fps: 30,
        format: "mp4",
        resolution,
        captions,
        music,
        timing: "audio",
      },
      publication_allowed: false,
    };

    try {
      const res = await fetch(`${RENDERER_BASE}/api/video/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setJobId(data.job_id);
      setJobStatus({
        job_id: data.job_id,
        status: data.status,
        stage: "Queued for processing",
        progress: 0,
        completed_scenes: 0,
        total_scenes: payload.scenes.length,
      });
      startPolling(data.job_id);
    } catch (err) {
      setError(
        err.message ||
          "Could not reach video-renderer on port 5001. Make sure it is running."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRetry() {
    if (!jobId) return;
    setError("");
    try {
      const res = await fetch(`${RENDERER_BASE}/api/video/jobs/${jobId}/retry`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Retry failed.");
      setJobStatus((prev) => ({
        ...prev,
        status: "queued",
        stage: "Re-queued for retry",
        progress: 0,
        error_message: null,
      }));
      startPolling(jobId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancel() {
    if (!jobId) return;
    try {
      await fetch(`${RENDERER_BASE}/api/video/jobs/${jobId}/cancel`, {
        method: "POST",
      });
      if (pollRef.current) clearInterval(pollRef.current);
      setJobStatus((prev) => ({
        ...prev,
        status: "cancelled",
        stage: "Cancelled by user",
      }));
    } catch {
      // ignore
    }
  }

  const isRunning =
    jobStatus &&
    !["completed", "failed", "cancelled"].includes(jobStatus.status);

  return (
    <section
      id="video-studio"
      className="scroll-mt-24 rounded-3xl border border-indigo-200/80 bg-white p-5 shadow-sm sm:p-8 lg:p-10"
    >
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 md:flex-row md:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700">
            <Film className="h-3.5 w-3.5" />
            <span>Automated Video Studio</span>
          </div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl lg:text-[36px]">
            Approve script &amp; render final MP4
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Uses Edge TTS (Hindi &amp; English), Pixabay/Pexels stock media,
            Three.js 3D animations, Remotion &amp; FFmpeg.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setApproved((prev) => !prev)}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            approved
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              : "border border-slate-300 bg-slate-50 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>{approved ? "Script Approved" : "Approve Script"}</span>
        </button>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Voice (Edge TTS)
          </span>
          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-400"
          >
            {VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Aspect Ratio
          </span>
          <select
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-400"
          >
            <option value="16:9">Landscape (16:9)</option>
            <option value="9:16">Portrait (9:16)</option>
            <option value="1:1">Square (1:1)</option>
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Resolution
          </span>
          <select
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-400"
          >
            <option value="720p">720p HD (Fast)</option>
            <option value="1080p">1080p Full HD</option>
          </select>
        </label>

        <div className="flex flex-col justify-end gap-2">
          <div className="flex items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={captions}
                onChange={(e) => setCaptions(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>Subtitles</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={music}
                onChange={(e) => setMusic(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>Music</span>
            </label>
          </div>
          <button
            type="button"
            onClick={handleQueueJob}
            disabled={!approved || isSubmitting || isRunning}
            className="brand-gradient inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting || isRunning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isRunning ? `Rendering ${jobStatus.progress}%` : "Generate Video"}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </p>
      )}

      {/* Live Job Progress */}
      {jobStatus && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Job: <span className="font-mono text-indigo-700">{jobStatus.job_id}</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {jobStatus.stage} ({jobStatus.completed_scenes}/{jobStatus.total_scenes} scenes)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-semibold uppercase text-indigo-700">
                {jobStatus.status}
              </span>
              {isRunning && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Cancel
                </button>
              )}
              {jobStatus.status === "failed" && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              style={{ width: `${Math.max(2, jobStatus.progress || 0)}%` }}
              className="brand-gradient h-full rounded-full transition-all duration-300"
            />
          </div>

          {jobStatus.error_message && (
            <p className="mt-2.5 text-xs text-rose-600">{jobStatus.error_message}</p>
          )}

          {jobStatus.status === "completed" && jobStatus.preview_url && (
            <div className="mt-5 space-y-3">
              <div className="overflow-hidden rounded-2xl bg-[#04060e] shadow-md">
                <video
                  controls
                  playsInline
                  src={`${RENDERER_BASE}${jobStatus.preview_url}`}
                  className="aspect-video max-h-[62vh] w-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`${RENDERER_BASE}${jobStatus.download_url}`}
                  className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download MP4
                </a>
                <a
                  href={`${RENDERER_BASE}${jobStatus.subtitles_url}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-300 hover:text-indigo-700"
                >
                  <FileText className="h-3.5 w-3.5 text-indigo-600" />
                  Download Subtitles (.srt)
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <History className="h-3.5 w-3.5 text-indigo-600" />
              Recent Video Jobs
            </h3>
            <button
              type="button"
              onClick={loadHistory}
              className="text-[11px] font-semibold text-indigo-600 hover:underline"
            >
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => (
              <div
                key={item.job_id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {item.title}
                  </p>
                  <p className="truncate font-mono text-[10px] text-slate-500">
                    {item.job_id}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                  {item.status === "completed" && (
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  )}
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default VideoStudioSection;
