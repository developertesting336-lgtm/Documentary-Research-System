import {
  ArrowUpRight,
  Database,
  Eye,
  FileCode2,
  LayoutGrid,
  Mic,
  PlayCircle,
} from "lucide-react";

const FEATURES = [
  {
    icon: LayoutGrid,
    badge: "Studio",
    badgeClass: "bg-indigo-100 text-indigo-700",
    iconClass: "from-indigo-500 to-violet-500",
    title: "Scene-by-Scene Breakdown",
    description:
      "Every documentary is divided into timed acts with an interactive outline so you can navigate pacing effortlessly.",
    linkLabel: "Explore scenes",
    actionType: "tab-scenes",
  },
  {
    icon: Mic,
    badge: "Voiceover",
    badgeClass: "bg-cyan-100 text-cyan-700",
    iconClass: "from-cyan-500 to-blue-500",
    title: "Narration-Ready Scripts",
    description:
      "Clean teleprompter-style readout with scene timecodes and word counts tailored for natural documentary pacing.",
    linkLabel: "Open narration",
    actionType: "tab-narration",
  },
  {
    icon: Eye,
    badge: "Production",
    badgeClass: "bg-violet-100 text-violet-700",
    iconClass: "from-violet-500 to-fuchsia-500",
    title: "Visual & Audio Directions",
    description:
      "Each scene pairs narration with concrete B-roll, camera movement hints, background music moods, and SFX cues.",
    linkLabel: "View directions",
    actionType: "tab-scenes",
  },
  {
    icon: Database,
    badge: "Transparency",
    badgeClass: "bg-emerald-100 text-emerald-700",
    iconClass: "from-emerald-500 to-teal-500",
    title: "Verified Scraped Data",
    description:
      "Inspect the exact metadata, headings, extracted content, warnings, and raw JSON returned by the research pipeline.",
    linkLabel: "Inspect scraped data",
    actionType: "tab-scraped",
  },
  {
    icon: PlayCircle,
    badge: "Video AI",
    badgeClass: "bg-rose-100 text-rose-700",
    iconClass: "from-rose-500 to-pink-500",
    title: "AI Video Preview",
    description:
      "Generate a cinematic video preview with real AI documentary voiceover, animated visuals, and live subtitles—no re-renders needed per script.",
    linkLabel: "Open Studio",
    actionType: "tab-scenes",
  },
  {
    icon: FileCode2,
    badge: "Export",
    badgeClass: "bg-pink-100 text-pink-700",
    iconClass: "from-pink-500 to-rose-500",
    title: "Instant Copy, TXT & JSON",
    description:
      "Share your draft with editors via one-click clipboard copy, plain text downloads, or structured JSON payloads.",
    linkLabel: "Try export menu",
    actionType: "studio-top",
  },
];

function FeaturesSection({ onNavigate }) {
  return (
    <section
      id="what-we-provide"
      className="scroll-mt-24 rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/90 via-white to-cyan-50/80 p-6 shadow-sm sm:p-8 lg:p-12"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-700">
            <span>What We Provide</span>
          </div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl lg:text-[40px]">
            Everything inside your{" "}
            <span className="brand-gradient-text-dark italic">AI studio</span>
          </h2>
        </div>

        <p className="max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
          Built for creators, researchers, and production teams who need
          vibrant, structured, source-backed storytelling.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <button
              key={feature.title}
              type="button"
              onClick={() => onNavigate?.(feature.actionType)}
              className="card-lift group flex h-full flex-col items-start rounded-2xl border border-slate-200/80 bg-white/95 p-5 text-left shadow-xs backdrop-blur-xs sm:p-6"
            >
              <div className="mb-4 flex w-full items-center justify-between gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${feature.iconClass} text-white shadow-sm transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${feature.badgeClass}`}
                >
                  {feature.badge}
                </span>
              </div>

              <h3 className="font-serif text-xl font-medium text-slate-900">
                {feature.title}
              </h3>

              <p className="mt-2 flex-1 text-xs leading-6 text-slate-600 sm:text-[13px]">
                {feature.description}
              </p>

              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition-colors group-hover:text-violet-700">
                <span>{feature.linkLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default FeaturesSection;
