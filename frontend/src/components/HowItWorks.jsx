import {
  ArrowUpRight,
  Download,
  Globe,
  Search,
  Sparkles,
} from "lucide-react";

const STEPS = [
  {
    step: "01",
    icon: Search,
    iconBg: "from-indigo-500 to-blue-500",
    glow: "group-hover:shadow-indigo-500/25",
    accentText: "text-indigo-600",
    title: "Enter a topic or URL",
    description:
      "Type any person, place, event, or subject in English or Hindi—or paste a public website URL. Framewrite detects the mode automatically.",
    actionLabel: "Go to input",
    actionType: "focus-input",
  },
  {
    step: "02",
    icon: Globe,
    iconBg: "from-cyan-500 to-teal-500",
    glow: "group-hover:shadow-cyan-500/25",
    accentText: "text-cyan-600",
    title: "Automated research",
    description:
      "Our async pipeline researches web sources or scrapes the target page, gathers verifiable facts, and extracts structured references.",
    actionLabel: "View research data",
    actionType: "tab-scraped",
  },
  {
    step: "03",
    icon: Sparkles,
    iconBg: "from-violet-500 to-purple-500",
    glow: "group-hover:shadow-violet-500/25",
    accentText: "text-violet-600",
    title: "AI scene structuring",
    description:
      "Gemini + n8n turn verified research into a cohesive documentary arc with timed scenes, narration, visual prompts, and audio cues.",
    actionLabel: "Open scene studio",
    actionType: "tab-scenes",
  },
  {
    step: "04",
    icon: Download,
    iconBg: "from-pink-500 to-rose-500",
    glow: "group-hover:shadow-pink-500/25",
    accentText: "text-pink-600",
    title: "Generate video & export",
    description:
      "Render a full MP4 documentary with voiceover narration and animated 3D visuals, or copy and export TXT and JSON scripts.",
    actionLabel: "Open Studio",
    actionType: "tab-scenes",
  },
];

function HowItWorks({ onNavigate }) {
  return (
    <section id="how-it-works" className="scroll-mt-24">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:mb-8 md:flex-row md:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-100/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700">
            <span>How It Works</span>
          </div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl lg:text-[40px]">
            From idea or link to{" "}
            <span className="brand-gradient-text-dark italic">
              ready-to-produce
            </span>{" "}
            script
          </h2>
        </div>

        <p className="max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
          Click any step card below to jump straight into that part of your live
          AI documentary studio.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onNavigate?.(item.actionType)}
              className={`card-lift group relative flex h-full flex-col items-start overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-xs sm:p-6 ${item.glow}`}
            >
              <div className="mb-5 flex w-full items-center justify-between">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${item.iconBg} text-white shadow-md transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-serif text-3xl tabular-nums text-slate-200 transition-colors group-hover:text-indigo-200">
                  {item.step}
                </span>
              </div>

              <h3 className="font-serif text-xl font-medium text-slate-900">
                {item.title}
              </h3>

              <p className="mt-2 flex-1 text-xs leading-6 text-slate-600 sm:text-[13px]">
                {item.description}
              </p>

              <div
                className={`mt-5 inline-flex items-center gap-1.5 text-xs font-semibold ${item.accentText}`}
              >
                <span>{item.actionLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default HowItWorks;
