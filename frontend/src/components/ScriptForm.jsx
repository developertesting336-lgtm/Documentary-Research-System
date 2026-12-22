import { useState } from "react";
import { Link2, Sparkles, AlertCircle } from "lucide-react";

function HeroLandscape() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 960 320"
        preserveAspectRatio="xMaxYMid slice"
        className="h-full w-full opacity-35 transition-opacity sm:opacity-75 md:opacity-100"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#f2e8dc" />
            <stop offset="55%" stopColor="#efe2d2" />
            <stop offset="100%" stopColor="#e8d2bc" />
          </linearGradient>
          <linearGradient id="sunGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f06e3f" />
            <stop offset="100%" stopColor="#db522a" />
          </linearGradient>
          <linearGradient id="leftFade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f4ece2" stopOpacity="1" />
            <stop offset="48%" stopColor="#f3e9dd" stopOpacity="0.88" />
            <stop offset="72%" stopColor="#f3e9dd" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="960" height="320" fill="url(#skyGrad)" />

        <g
          fill="none"
          stroke="#4f3d33"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        >
          <path d="M625 60c5-5 10-5 14 0 4-5 9-5 14 0" />
          <path d="M668 48c4-4 8-4 11 0 3-4 7-4 11 0" />
          <path d="M645 92c3.5-3.5 7-3.5 10 0 3-3.5 6.5-3.5 10 0" />
        </g>

        <circle cx="755" cy="138" r="68" fill="url(#sunGrad)" />

        <path
          d="M360 320 L485 182 L560 220 L635 128 L720 185 L815 110 L960 198 L960 320 Z"
          fill="#d9a58c"
          opacity="0.58"
        />

        <path
          d="M410 320 L535 208 L615 242 L700 165 L780 210 L875 146 L960 200 L960 320 Z"
          fill="#b96d51"
          opacity="0.78"
        />

        <path
          d="M470 320 L590 232 L685 262 L765 205 L860 245 L960 182 L960 320 Z"
          fill="#7f4332"
          opacity="0.92"
        />

        <path
          d="M520 320 L530 296 L538 308 L548 282 L556 302 L568 272 L578 298 L589 278 L599 302 L611 268 L622 296 L633 276 L643 302 L655 262 L666 294 L678 270 L689 298 L701 258 L712 290 L724 264 L735 294 L748 250 L760 288 L773 258 L785 290 L798 244 L811 286 L825 248 L838 284 L852 238 L866 280 L880 242 L894 278 L909 226 L923 272 L937 232 L951 268 L960 245 L960 320 Z"
          fill="#322825"
          opacity="0.94"
        />

        <path
          d="M440 320 Q680 295 960 265 L960 320 Z"
          fill="#241f1e"
          opacity="0.92"
        />

        <rect width="960" height="320" fill="url(#leftFade)" />
      </svg>

      {/* Extra readability veil on narrow mobile screens */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#f4ece2]/90 via-[#f4ece2]/70 to-transparent sm:from-[#f4ece2]/65 sm:via-transparent md:hidden" />
    </div>
  );
}

function ScriptForm({ onGenerate, isLoading }) {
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
    <section className="relative overflow-hidden rounded-2xl border border-[#e7dfd4] bg-[#f4ece2] px-4 py-7 shadow-sm sm:px-8 sm:py-10 lg:px-10 lg:py-11">
      <HeroLandscape />

      <div className="relative z-10 max-w-2xl">
        <div className="mb-2.5 flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b84c24] sm:mb-3 sm:text-[11px]">
          <span className="h-[2px] w-5 bg-[#b84c24] sm:w-6" aria-hidden="true" />
          <span>Script Generator</span>
        </div>

        <h1 className="font-serif text-[28px] font-normal leading-[1.16] tracking-tight text-ink sm:text-[38px] lg:text-[42px] lg:leading-[1.12]">
          Website to documentary
        </h1>

        <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-[#5c554d] sm:mt-2.5 sm:text-[15px]">
          Turn a website into a researched, scene-by-scene script.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 sm:mt-7" noValidate>
          <div className="flex flex-col gap-2 rounded-2xl bg-white p-1.5 shadow-[0_12px_32px_rgba(68,42,26,0.12)] ring-1 ring-[#e5ddd2] sm:flex-row sm:items-center sm:p-2">
            <div className="relative flex min-w-0 flex-1 items-center">
              <Link2 className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-ink-subtle" />
              <input
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (validationError) setValidationError("");
                }}
                placeholder="Paste a website URL"
                disabled={isLoading}
                aria-label="Paste a website URL"
                className="w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-ink placeholder-[#989188] outline-none disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-terracotta px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-terracotta-hover focus:outline-none focus:ring-2 focus:ring-terracotta/40 disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isLoading ? "Generating..." : "Generate script"}</span>
            </button>
          </div>

          {validationError && (
            <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#b83227]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

export default ScriptForm;
