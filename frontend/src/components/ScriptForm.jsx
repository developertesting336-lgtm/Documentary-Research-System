import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Sparkles,
} from "lucide-react";
import heroAiImage from "../assets/hero-ai.jpg";

const SAMPLE_URLS = [
  "https://www.google.com/",
  "https://www.nasa.gov/mission/apollo-11/",
  "https://en.wikipedia.org/wiki/Documentary_film",
];

const HIGHLIGHTS = [
  "Live Website Scraping",
  "AI Documentary Structure",
  "Scene-by-Scene Visuals",
  "TXT & JSON Export",
];

function ScriptForm({ onGenerate, isLoading, inputRef }) {
  const [url, setUrl] = useState("");
  const [validationError, setValidationError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = url.trim();

    if (!trimmed) {
      setValidationError("Please paste a website URL to generate a script.");
      return;
    }

    let normalized = trimmed;
    if (!/^https?:\/\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    }

    try {
      new URL(normalized);
    } catch {
      setValidationError("Please enter a valid URL (e.g. https://example.com).");
      return;
    }

    setValidationError("");
    onGenerate(normalized);
  }

  return (
    <section
      id="generator"
      className="animate-fade-up relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-[#0d1025] px-5 py-9 shadow-[0_24px_60px_rgba(30,27,75,0.28)] sm:rounded-3xl sm:px-9 sm:py-12 lg:px-14 lg:py-16"
    >
      {/* AI Hero Background Image */}
      <img
        src={heroAiImage}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-90 transition-transform duration-700"
      />

      {/* Readability Gradient Overlay */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0e21]/95 via-[#0f1330]/82 to-[#131738]/25 md:to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0e21]/65 via-transparent to-transparent md:hidden"
        aria-hidden="true"
      />

      {/* Subtle Ambient Glow Orb */}
      <div
        className="animate-glow-pulse pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-3xl">
        <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-white/10 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-md sm:text-[11px]">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
          <span>AI Documentary Generator</span>
        </div>

        <h1 className="animate-fade-up-delay-1 font-serif text-3xl font-normal leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[58px]">
          Turn any website into a{" "}
          <span className="brand-gradient-text italic">documentary</span>
        </h1>

        <p className="animate-fade-up-delay-2 mt-3.5 max-w-xl text-sm leading-relaxed text-slate-300 sm:mt-4 sm:text-base">
          Paste a public website URL. Framewrite scrapes the source, verifies
          key facts, and writes a complete scene-by-scene script with narration,
          visual directions, and audio cues.
        </p>

        <form
          onSubmit={handleSubmit}
          className="animate-fade-up-delay-3 mt-6 sm:mt-8"
          noValidate
        >
          <div className="flex flex-col gap-2 rounded-2xl bg-white/95 p-1.5 shadow-[0_20px_50px_rgba(15,23,42,0.45)] ring-1 ring-white/40 backdrop-blur-md transition-all focus-within:ring-2 focus-within:ring-cyan-400 sm:flex-row sm:items-center sm:p-2">
            <div className="relative flex min-w-0 flex-1 items-center">
              <Link2 className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-indigo-500" />
              <input
                ref={inputRef}
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (validationError) setValidationError("");
                }}
                placeholder="Paste a website URL (e.g. https://www.google.com/)"
                disabled={isLoading}
                aria-label="Paste a website URL"
                className="w-full min-w-0 bg-transparent px-3 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="brand-gradient group inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/35 transition-all duration-200 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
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
            {SAMPLE_URLS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setUrl(sample);
                  setValidationError("");
                }}
                disabled={isLoading}
                className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-100 backdrop-blur-md transition hover:border-cyan-300/50 hover:bg-white/20 hover:text-cyan-200 disabled:opacity-50"
              >
                {sample.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </button>
            ))}
          </div>
        </form>

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/12 pt-5">
          {HIGHLIGHTS.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ScriptForm;
