import { Loader2, Search, FileText, Film } from "lucide-react";

const STEPS = [
  { icon: Search, label: "Researching source website", color: "text-cyan-600 bg-cyan-50" },
  { icon: FileText, label: "Extracting narrative structure", color: "text-indigo-600 bg-indigo-50" },
  { icon: Film, label: "Drafting scene directions", color: "text-violet-600 bg-violet-50" },
];

function Loader() {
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
      <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600 sm:text-sm">
        Scraping the website and generating structured narration, visual cues,
        and timing.
      </p>

      <div className="mx-auto mt-6 grid max-w-3xl grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-3">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <div
              key={step.label}
              className="flex flex-col items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-4"
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${step.color}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Step {index + 1}
              </span>
              <span className="text-xs font-medium text-slate-700">
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Loader;
