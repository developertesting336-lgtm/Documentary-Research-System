import { useEffect, useState } from "react";
import { Clock, FileText, Loader2, Mic, RefreshCw, Search } from "lucide-react";

const STATUS_ITEMS = [
  { icon: Search, label: "Researching your subject", color: "text-cyan-600 bg-cyan-50" },
  { icon: FileText, label: "Preparing documentary script", color: "text-indigo-600 bg-indigo-50" },
  { icon: Mic, label: "Generating scene-wise narration", color: "text-violet-600 bg-violet-50" },
  { icon: RefreshCw, label: "Checking generation status", color: "text-emerald-600 bg-emerald-50" },
];

function formatElapsed(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function Loader({ stage = "", inputLabel = "" }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const displayMessage =
    stage ||
    "Processing your documentary request asynchronously. Long research tasks can take a few minutes.";

  return (
    <section
      aria-live="polite"
      className="animate-fade-in rounded-2xl border border-indigo-100 bg-white px-4 py-10 text-center shadow-sm sm:px-6 sm:py-14"
    >
      <div className="brand-gradient mx-auto mb-4 flex h-13 w-13 items-center justify-center rounded-2xl text-white shadow-lg shadow-indigo-500/25">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>

      <h3 className="font-serif text-xl font-medium text-slate-900 sm:text-2xl">
        Crafting your AI documentary script...
      </h3>

      {inputLabel && (
        <p className="mx-auto mt-1 max-w-xl truncate text-xs font-medium text-indigo-600 sm:text-sm">
          {inputLabel}
        </p>
      )}

      <p className="mx-auto mt-2 max-w-lg text-xs text-slate-600 sm:text-sm">
        {displayMessage}
      </p>

      <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold tabular-nums text-slate-700">
        <Clock className="h-3.5 w-3.5 text-indigo-600" />
        <span>Elapsed: {formatElapsed(elapsedSeconds)}</span>
      </div>

      <div className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2 lg:grid-cols-4">
        {STATUS_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex flex-col items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-4"
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.color}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium text-slate-700">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Loader;
