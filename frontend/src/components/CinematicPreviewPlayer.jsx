import { useEffect, useRef, useState } from "react";
import {
  Crown,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import heroAiImage from "../assets/hero-ai.jpg";

const WAVE_BARS = [
  0.4, 0.7, 1, 0.6, 0.9, 0.45, 0.85, 0.65, 1, 0.55, 0.8, 0.5, 0.95, 0.6, 0.75,
  0.45,
];

function CinematicPreviewPlayer({
  preview,
  durationSeconds = 15,
  unlocked = false,
  onLimitReached,
  onUpgrade,
}) {
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const images =
    Array.isArray(preview?.images) && preview.images.length > 0
      ? preview.images
      : [heroAiImage];

  const scenes =
    Array.isArray(preview?.scenes) && preview.scenes.length > 0
      ? preview.scenes
      : [
          {
            sceneNumber: 1,
            title: preview?.title || "Documentary Preview",
            narration: preview?.previewNarration || "",
          },
        ];

  const activeSceneIndex = Math.min(
    scenes.length - 1,
    Math.floor((elapsed / durationSeconds) * scenes.length)
  );
  const activeScene = scenes[activeSceneIndex];
  const activeImage = images[activeSceneIndex % images.length];

  const progress = Math.min(100, (elapsed / durationSeconds) * 100);
  const secondsLeft = Math.max(0, Math.ceil(durationSeconds - elapsed));

  // Auto-play Gemini WAV audio, or fall back to browser Web Speech narration
  useEffect(() => {
    const audioEl = audioRef.current;
    if (preview?.audioUrl && audioEl) {
      audioEl.currentTime = 0;
      audioEl
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsMuted(false);
        })
        .catch(() => {
          audioEl.muted = true;
          setIsMuted(true);
          audioEl.play().catch(() => {});
        });
      return undefined;
    }

    const text = preview?.previewNarration || activeScene?.narration || "";
    if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return undefined;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.96;
    utterance.pitch = 0.95;
    utterance.volume = isMuted ? 0 : 1;
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [preview?.audioUrl, preview?.previewNarration, activeScene?.narration, isMuted]);

  // Smooth playback clock capped at 15 seconds (until unlocked)
  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.1;
        if (!unlocked && next >= durationSeconds) {
          audioRef.current?.pause();
          if (typeof window !== "undefined" && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
          }
          setIsPlaying(false);
          onLimitReached?.();
          return durationSeconds;
        }
        return next;
      });
    }, 100);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, durationSeconds, unlocked, onLimitReached]);

  function togglePlay() {
    const audioEl = audioRef.current;
    if (isPlaying) {
      audioEl?.pause();
      if (!preview?.audioUrl && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.pause();
      }
      setIsPlaying(false);
      return;
    }

    if (!unlocked && elapsed >= durationSeconds) {
      onLimitReached?.();
      return;
    }

    audioEl?.play().catch(() => {});
    if (!preview?.audioUrl && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.resume();
    }
    setIsPlaying(true);
  }

  function toggleMute() {
    const audioEl = audioRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioEl) {
      audioEl.muted = nextMuted;
      if (!nextMuted && isPlaying) {
        audioEl.play().catch(() => {});
      }
    }
  }

  function handleReplay() {
    setElapsed(0);
    setIsPlaying(true);
    const audioEl = audioRef.current;
    if (audioEl) {
      audioEl.currentTime = 0;
      audioEl.play().catch(() => {});
    } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const text = preview?.previewNarration || activeScene?.narration || "";
      if (text) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.96;
        utterance.pitch = 0.95;
        utterance.volume = isMuted ? 0 : 1;
        window.speechSynthesis.speak(utterance);
      }
    }
  }

  return (
    <div className="relative aspect-video max-h-[68vh] w-full overflow-hidden rounded-2xl bg-[#070a1c] text-white shadow-xl ring-1 ring-slate-900/20">
      {/* Hidden Real Gemini AI Voiceover Audio */}
      {preview?.audioUrl && (
        <audio ref={audioRef} src={preview.audioUrl} preload="auto" muted={isMuted} />
      )}

      {/* Animated Ken Burns Background */}
      <img
        key={activeImage}
        src={activeImage}
        alt=""
        aria-hidden="true"
        className={`h-full w-full object-cover opacity-55 ${
          isPlaying ? "animate-ken-burns" : ""
        }`}
      />

      {/* Dramatic Cinema Overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070a1c] via-[#0b102c]/45 to-[#070a1c]/65" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(79,70,229,0.22),_transparent_65%)]" />

      {/* Top Overlay Bar */}
      <div className="absolute top-0 right-0 left-0 flex flex-wrap items-center justify-between gap-2 p-4 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-slate-950/60 px-3 py-1 text-[11px] font-semibold text-cyan-200 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          <span>AI Documentary Voiceover</span>
        </div>

        <div className="inline-flex items-center gap-2">
          {!unlocked && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-slate-950/65 px-3 py-1 text-[11px] font-semibold tabular-nums text-amber-300 backdrop-blur-md">
              <Crown className="h-3 w-3" />
              <span>Preview: {secondsLeft}s left</span>
            </span>
          )}
        </div>
      </div>

      {/* Center Documentary Title & Animated Waveform */}
      <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center px-6 text-center sm:px-12">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-300 sm:text-xs">
          Scene {String(activeScene?.sceneNumber || 1).padStart(2, "0")} Preview
        </span>
        <h3 className="animate-fade-up mt-2 max-w-2xl font-serif text-2xl font-normal tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-[42px]">
          {activeScene?.title || preview?.title}
        </h3>

        {/* Animated Audio Waveform */}
        <div
          className="mt-5 flex h-8 items-end gap-1 sm:h-10 sm:gap-1.5"
          aria-hidden="true"
        >
          {WAVE_BARS.map((height, idx) => (
            <span
              key={idx}
              style={{
                height: `${Math.round(height * 100)}%`,
                animationDelay: `${idx * 0.08}s`,
                animationPlayState: isPlaying ? "running" : "paused",
              }}
              className="animate-eq-bar w-1 rounded-full bg-gradient-to-t from-indigo-400 via-cyan-300 to-white sm:w-1.5"
            />
          ))}
        </div>
      </div>

      {/* Bottom Subtitle & Controls */}
      <div className="absolute right-0 bottom-0 left-0 space-y-3 p-4 sm:p-6">
        <p className="mx-auto max-w-3xl rounded-xl bg-slate-950/60 px-4 py-2.5 text-center text-xs leading-relaxed text-slate-100 backdrop-blur-md sm:text-sm">
          {preview?.previewNarration || activeScene?.narration}
        </p>

        {/* Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            style={{ width: `${progress}%` }}
            className="brand-gradient h-full rounded-full transition-all duration-100"
          />
        </div>

        {/* Control Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause preview" : "Play preview"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25"
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay preview"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <span className="ml-1 text-xs font-medium tabular-nums text-slate-200">
              00:{String(Math.min(durationSeconds, Math.floor(elapsed))).padStart(2, "0")} / 00:
              {String(durationSeconds).padStart(2, "0")}
            </span>
          </div>

          <button
            type="button"
            onClick={onUpgrade}
            className="brand-gradient inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:brightness-110"
          >
            <Crown className="h-3 w-3" />
            <span>Unlock full video</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default CinematicPreviewPlayer;
