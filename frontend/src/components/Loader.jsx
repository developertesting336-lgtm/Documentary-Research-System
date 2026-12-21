import { Loader2, Search, FileText, Film } from "lucide-react";

const STEPS = [
  { icon: Search, label: "Researching source website" },
  { icon: FileText, label: "Extracting narrative structure" },
  { icon: Film, label: "Drafting scene directions" },
];

function Loader() {
  return (
    <section
      aria-live="polite"
      className="rounded-2xl border border-border-warm bg-white px-6 py-12 text-center shadow-sm"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta ring-1 ring-terracotta-border">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>

      <h3 className="font-serif text-2xl text-ink">
        Writing your documentary script...
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
        Fetching content from the website and assembling a scene-by-scene draft.
      </p>

      <div className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <div
              key={step.label}
              className="flex flex-col items-center gap-2 rounded-xl border border-border-warm bg-cream px-4 py-4"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-terracotta ring-1 ring-border-warm">
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-ink-subtle">
                Step {index + 1}
              </span>
              <span className="text-xs text-ink-muted">{step.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Loader;
