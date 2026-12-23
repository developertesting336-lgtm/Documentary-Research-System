import { useRef, useState } from "react";
import { AlertTriangle, ArrowUp } from "lucide-react";
import Navbar from "./components/Navbar";
import ScriptForm from "./components/ScriptForm";
import Loader from "./components/Loader";
import ScriptPreview from "./components/ScriptPreview";
import HowItWorks from "./components/HowItWorks";
import FeaturesSection from "./components/FeaturesSection";
import VideoStudioSection from "./components/VideoStudioSection";
import { generateScriptFromUrl } from "./services/scriptApi";

const EXAMPLE_DRAFT = {
  id: "example-draft",
  isExample: true,
  title: "Behind the Storefront",
  sourceUrl: "https://baselineitdevelopment.com",
  domain: "baselineitdevelopment.com",
  summary:
    "A short documentary examining how a single slow page load reshapes customer trust—and how modern engineering teams rebuild digital storefronts from the inside out.",
  generatedAt: new Date().toISOString(),
  estimatedDuration: "03:00",
  wordCount: 385,
  scenes: [
    {
      sceneNumber: 1,
      title: "A slow storefront",
      duration: "00:45",
      durationSeconds: 45,
      timeRange: "00:00 – 00:45",
      narration:
        "Every day, thousands of potential customers arrive at a digital storefront with a quiet expectation: that the door will open immediately. When a page hesitates for even three seconds, momentum vanishes. Behind the glowing interface lies a tangled history of legacy templates, unoptimized assets, and patched-together plugins—each one adding another fraction of a second between curiosity and conversion. This is the unseen cost of building fast without building to last.",
      visualDirection:
        "Macro close-up of a browser loading spinner reflecting in soft desk light. Cut to an atmospheric slow push-in across an empty modern studio desk before transitioning to subtle kinetic typography highlighting load times.",
      audioCue:
        "Soft ambient room tone layered with a muted clock tick, giving way to a warm, low cello sustain.",
    },
    {
      sceneNumber: 2,
      title: "The hidden architecture",
      duration: "00:45",
      durationSeconds: 45,
      timeRange: "00:45 – 01:30",
      narration:
        "To understand why storefronts stumble, you have to step past the checkout button and into the foundation. In engineering reviews, teams often discover that the heaviest parts of a site aren't the features users love—they are forgotten scripts and brittle integrations stacked over years. Untangling that architecture takes patience, clear metrics, and a willingness to replace quick fixes with systems designed for scale.",
      visualDirection:
        "Clean animated architectural diagram unfolding across a warm parchment grid. Highlight bottleneck nodes gently pulsing in terracotta as camera pans horizontally.",
      audioCue:
        "Minimalist marimba pulse enters underneath the strings, establishing quiet analytical momentum.",
    },
    {
      sceneNumber: 3,
      title: "Rebuilding with intent",
      duration: "00:45",
      durationSeconds: 45,
      timeRange: "01:30 – 02:15",
      narration:
        "When developers strip a product back to what truly serves the visitor, everything changes. Interfaces grow calmer, pages render in an instant, and mobile shoppers glide from discovery to decision without friction. Across web, mobile, and custom software engagements, Baseline IT Development approaches this shift not as a cosmetic redesign, but as durable craftsmanship—measuring progress in reliability, clarity, and real business outcomes.",
      visualDirection:
        "Split-screen comparison of sluggish cluttered wireframes resolving into crisp, responsive layouts. Follow with warm candid B-roll of designers and engineers reviewing code together.",
      audioCue:
        "Instrumentation lifts slightly with acoustic guitar harmonics and a steady, reassuring rhythm.",
    },
    {
      sceneNumber: 4,
      title: "The open door",
      duration: "00:45",
      durationSeconds: 45,
      timeRange: "02:15 – 03:00",
      narration:
        "In the end, technology works best when visitors never have to think about it. The door simply opens. A storefront loads before a thought can wander, a product feels effortless to trust, and the business behind the screen earns room to grow. Good engineering isn't always loud—but every smooth second reminds the customer they are in capable hands.",
      visualDirection:
        "Wide golden-hour establishing shot looking out toward a calm horizon, slowly pulling back. Fade to a clean ivory end card displaying the source attribution and closing title.",
      audioCue:
        "Resolve into a single resonant piano chord, trailing softly into natural silence.",
    },
  ],
};

function App() {
  const [script, setScript] = useState(EXAMPLE_DRAFT);
  const [activeTab, setActiveTab] = useState("scenes");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const urlInputRef = useRef(null);

  async function handleGenerate(url) {
    setActiveTab("scenes");
    setError("");
    setIsLoading(true);

    try {
      const result = await generateScriptFromUrl(url);
      setScript({ ...result, isExample: false });
      setActiveTab("scenes");
      document
        .getElementById("studio")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      setActiveTab("scenes");
      const message =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Unable to generate script. Make sure the workflow server is reachable.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleNavigate(actionType) {
    if (actionType === "focus-input") {
      document
        .getElementById("generator")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => urlInputRef.current?.focus(), 350);
      return;
    }

    if (actionType.startsWith("tab-")) {
      setActiveTab(actionType.replace("tab-", ""));
    }

    document
      .getElementById("studio")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-cream text-ink">
      <Navbar />

      <main className="w-full flex-1 space-y-10 px-4 py-5 sm:space-y-14 sm:px-6 sm:py-7 lg:px-10 xl:px-12">
        <ScriptForm
          onGenerate={handleGenerate}
          isLoading={isLoading}
          inputRef={urlInputRef}
        />

        {error && (
          <div
            role="alert"
            className="animate-fade-in flex items-start gap-3 rounded-2xl border border-[#efc4bc] bg-[#fdf2f0] p-4 text-sm text-[#8a2c22]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c93f30]" />
            <div>
              <p className="font-semibold">Could not generate script</p>
              <p className="mt-0.5 text-xs text-[#9c3b30]">{error}</p>
            </div>
          </div>
        )}

        {isLoading ? (
          <Loader />
        ) : (
          <ScriptPreview
            key={`${script?.id || ""}|${script?.sourceUrl || ""}|${script?.title || ""}`}
            script={script}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            isLoading={isLoading}
            hasError={Boolean(error)}
          />
        )}

        <HowItWorks onNavigate={handleNavigate} />

        <VideoStudioSection script={script} />

        <FeaturesSection onNavigate={handleNavigate} />
      </main>

      <footer className="mt-10 border-t border-slate-200/80 bg-white/80 backdrop-blur-sm">
        <div className="flex w-full flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:px-6 lg:px-10 xl:px-12">
          <div>
            <p className="font-semibold text-slate-900">
              Framewrite — AI Documentary Studio
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Automated website research, scene-by-scene scripting &amp;
              production export.
            </p>
          </div>

          <a
            href="#generator"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" />
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
