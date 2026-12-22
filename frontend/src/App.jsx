import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import Navbar from "./components/Navbar";
import ScriptForm from "./components/ScriptForm";
import Loader from "./components/Loader";
import ScriptPreview from "./components/ScriptPreview";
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
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGenerate(url) {
    setIsLoading(true);
    setError("");

    try {
      const result = await generateScriptFromUrl(url);
      setScript({ ...result, isExample: false });
    } catch (err) {
      const message =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Unable to generate script. Make sure the backend server is running on port 5000.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-cream text-ink">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-5 sm:space-y-9 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
        <ScriptForm onGenerate={handleGenerate} isLoading={isLoading} />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-[#efc4bc] bg-[#fdf2f0] p-4 text-sm text-[#8a2c22]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c93f30]" />
            <div>
              <p className="font-semibold">Could not generate script</p>
              <p className="mt-0.5 text-xs text-[#9c3b30]">{error}</p>
            </div>
          </div>
        )}

        {isLoading ? <Loader /> : <ScriptPreview script={script} />}
      </main>
    </div>
  );
}

export default App;
