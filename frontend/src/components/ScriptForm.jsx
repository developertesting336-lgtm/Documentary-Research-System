import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  PlayCircle,
  Search,
  Sparkles,
} from "lucide-react";
import heroAiImage from "../assets/hero-ai.jpg";
import { classifyDocumentaryInput } from "../utils/inputClassifier";

const EXAMPLE_INPUTS = [
  "Nalanda University",
  "Chandrayaan-3",
  "Virat Kohli",
  "Artificial Intelligence",
  "Baseline IT Development",
  "https://en.wikipedia.org/wiki/Documentary_film",
];

const HIGHLIGHTS = [
  "Topic & URL Research",
  "AI Documentary Structure",
  "English & Hindi Support",
  "MP4, TXT & JSON Export",
];

function ScriptForm({ onGenerate, isLoading, inputRef }) {
  const [inputValue, setInputValue] = useState("");
  const [validationError, setValidationError] = useState("");

  let detectedMode = null;
  if (inputValue.trim()) {
    try {
      detectedMode = classifyDocumentaryInput(inputValue).kind;
    } catch {
      detectedMode = null;
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) return;

    let classified;
    try {
      classified = classifyDocumentaryInput(inputValue);
    } catch (err) {
      setValidationError(err.message);
      return;
    }

    setValidationError("");
    onGenerate(classified.raw);
  }

  return (
    <section
      id="generator"
      className="animate-fade-up relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-[#0d1025] px-5 py-8 shadow-[0_24px_60px_rgba(30,27,75,0.28)] sm:rounded-3xl sm:px-8 sm:py-10 lg:px-12 lg:py-12"
    >
      {/* Subtle AI Background Artwork */}
      <img
        src={heroAiImage}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45"
      />

      {/* Rich Readability Gradient Overlay */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0b0e21]/95 via-[#0f1330]/88 to-[#17113b]/80"
        aria-hidden="true"
      />

      {/* Subtle Ambient Glow Orbs */}
      <div
        className="animate-glow-pulse pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="animate-glow-pulse pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl"
        aria-hidden="true"
      />

      {/* 2-Column Hero Grid */}
      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Section: Headline + Universal Input Form */}
        <div className="lg:col-span-6">
          <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-white/10 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-md sm:text-[11px]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" />
            <span>AI Documentary Generator</span>
          </div>

          <h1 className="animate-fade-up-delay-1 font-serif text-3xl font-normal leading-[1.12] tracking-tight text-white sm:text-4xl xl:text-[50px]">
            Turn any topic or URL into a{" "}
            <span className="brand-gradient-text italic">documentary</span>
          </h1>

          <p className="animate-fade-up-delay-2 mt-3.5 max-w-xl text-sm leading-relaxed text-slate-300 sm:mt-4 sm:text-[15px]">
            Enter a person, place, subject in English or Hindi, or paste a
            public website URL. Framewrite researches the source, verifies key
            facts, and writes a scene-by-scene documentary script.
          </p>

          <form
            onSubmit={handleSubmit}
            className="animate-fade-up-delay-3 mt-6 sm:mt-7"
            noValidate
          >
            <div className="flex flex-col gap-2 rounded-2xl bg-white/95 p-1.5 shadow-[0_20px_50px_rgba(15,23,42,0.45)] ring-1 ring-white/40 backdrop-blur-md transition-all focus-within:ring-2 focus-within:ring-cyan-400 sm:flex-row sm:items-center sm:p-2">
              <div className="relative flex min-w-0 flex-1 items-center">
                {detectedMode === "url" ? (
                  <Globe className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-cyan-600" />
                ) : (
                  <Search className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-indigo-500" />
                )}
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  placeholder="Enter a name, topic, or website URL"
                  disabled={isLoading}
                  aria-label="Enter a name, topic, or website URL"
                  className="w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none disabled:opacity-60"
                />
                {detectedMode && (
                  <span
                    className={`mr-2 hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide sm:inline-flex ${
                      detectedMode === "url"
                        ? "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200"
                        : "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                    }`}
                  >
                    {detectedMode === "url" ? "URL" : "Topic"}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="brand-gradient group inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/35 transition-all duration-200 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
              >
                <Sparkles className="h-4 w-4 transition-transform duration-300 group-hover:rotate-12" />
                <span>{isLoading ? "Generating..." : "Generate script"}</span>
              </button>
            </div>

            {validationError && (
              <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-300">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="font-medium text-slate-200">Try an example:</span>
              {EXAMPLE_INPUTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setInputValue(sample);
                    setValidationError("");
                  }}
                  disabled={isLoading}
                  className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-100 backdrop-blur-md transition hover:border-cyan-300/50 hover:bg-white/20 hover:text-cyan-200 disabled:opacity-50"
                >
                  {sample
                    .replace(/^https?:\/\/(www\.)?/, "")
                    .replace(/\/$/, "")}
                </button>
              ))}
            </div>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/12 pt-4">
            {HIGHLIGHTS.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-200 sm:text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Right Section: Demo Video Player */}
        <div className="animate-fade-up-delay-2 lg:col-span-6">
          <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-slate-950/70 p-2 shadow-[0_24px_60px_rgba(6,182,212,0.18)] backdrop-blur-xl sm:p-2.5">
            <div className="mb-2 flex items-center justify-between px-1.5 pt-0.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-cyan-200">
                <PlayCircle className="h-3.5 w-3.5 text-cyan-300" />
                <span>Live Demo Preview</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                <span className="h-2 w-2 rounded-full bg-amber-300/80" />
                <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl bg-[#071520] ring-1 ring-white/10">
              <video
                src="/demo-video.mp4"
                autoPlay
                muted
                loop
                controls
                playsInline
                preload="auto"
                className="aspect-video w-full bg-[#071520] object-cover"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ScriptForm;
