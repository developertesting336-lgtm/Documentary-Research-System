import { useState } from "react";
import {
  Clock,
  Database,
  FileText,
  LayoutGrid,
  Link2,
  Mic,
} from "lucide-react";
import ExportButtons from "./ExportButtons";
import SceneCard from "./SceneCard";
import ScrapedDataSection from "./ScrapedDataSection";

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function withTimeRanges(scenes = []) {
  let cursor = 0;
  return scenes.map((scene) => {
    const durationSec = scene.durationSeconds || 30;
    const start = cursor;
    const end = cursor + durationSec;
    cursor = end;
    return {
      ...scene,
      timeRange: scene.timeRange || `${formatClock(start)} – ${formatClock(end)}`,
    };
  });
}

const TABS = [
  { id: "scenes", label: "Scenes", icon: LayoutGrid },
  { id: "full", label: "Full script", icon: FileText },
  { id: "narration", label: "Narration", icon: Mic },
  { id: "scraped", label: "Scraped data", icon: Database },
];

function ScriptPreview({ script }) {
  const [activeTab, setActiveTab] = useState("scenes");
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!script) return null;

  const scenes = withTimeRanges(script.scenes || []);
  const safeIndex = Math.min(selectedIndex, Math.max(scenes.length - 1, 0));
  const activeScene = scenes[safeIndex];

  return (
    <section className="space-y-5 sm:space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div className="min-w-0 space-y-2 sm:space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <h2 className="break-words font-serif text-2xl font-normal tracking-tight text-ink sm:text-3xl lg:text-[34px] lg:leading-tight">
              {script.title}
            </h2>
            <span className="shrink-0 rounded-md bg-[#edeae4] px-2.5 py-1 text-[11px] font-medium text-[#5c564e]">
              {script.isExample ? "Example draft" : "Generated draft"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-ink-muted sm:gap-x-5 sm:gap-y-2">
            <a
              href={script.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 max-w-full items-center gap-1.5 transition hover:text-terracotta"
            >
              <Link2 className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              <span className="truncate">{script.domain}</span>
            </a>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-ink-subtle" />
              <span>{script.estimatedDuration}</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <LayoutGrid className="h-3.5 w-3.5 text-ink-subtle" />
              <span>{scenes.length} scenes</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <FileText className="h-3.5 w-3.5 text-ink-subtle" />
              <span>{script.wordCount} words</span>
            </span>
          </div>
        </div>

        <ExportButtons script={{ ...script, scenes }} />
      </div>

      {/* Tabs */}
      <div className="no-scrollbar overflow-x-auto border-b border-border-warm">
        <nav
          className="-mb-px flex min-w-max items-center gap-5 sm:gap-6"
          aria-label="Script views"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3 text-xs font-medium transition ${
                  isActive
                    ? "border-terracotta text-terracotta"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Scenes Tab */}
      {activeTab === "scenes" && (
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
          {/* Scene Outline: Horizontal strip on mobile/tablet, sticky sidebar on desktop */}
          <aside className="min-w-0 rounded-2xl border border-border-warm bg-white p-3.5 shadow-2xs sm:p-4 lg:sticky lg:top-20">
            <div className="mb-2.5 flex items-center justify-between px-1 sm:mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                Scene Outline
              </span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f1eee8] px-1.5 text-[11px] font-medium text-ink-muted">
                {scenes.length}
              </span>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0">
              {scenes.map((scene, index) => {
                const isActive = index === safeIndex;
                const padded = String(scene.sceneNumber).padStart(2, "0");
                return (
                  <button
                    key={scene.sceneNumber}
                    type="button"
                    onClick={() => setSelectedIndex(index)}
                    className={`flex min-w-[205px] shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition sm:min-w-[225px] lg:w-full lg:min-w-0 lg:py-3 ${
                      isActive
                        ? "bg-terracotta-soft ring-1 ring-terracotta-border"
                        : "bg-cream/50 hover:bg-cream lg:bg-transparent"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition ${
                        isActive
                          ? "bg-terracotta text-white"
                          : "bg-[#f1eee8] text-ink-muted"
                      }`}
                    >
                      {padded}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-xs font-semibold ${
                          isActive ? "text-[#9f3714]" : "text-ink"
                        }`}
                      >
                        {scene.title}
                      </p>
                      <p className="mt-0.5 text-[11px] tabular-nums text-ink-muted">
                        {scene.timeRange}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Selected Scene Detail */}
          <div className="min-w-0">{activeScene && <SceneCard scene={activeScene} />}</div>
        </div>
      )}

      {/* Full Script Tab */}
      {activeTab === "full" && (
        <div className="space-y-4 sm:space-y-5">
          {scenes.map((scene) => (
            <SceneCard key={scene.sceneNumber} scene={scene} />
          ))}
        </div>
      )}

      {/* Narration Only Tab */}
      {activeTab === "narration" && (
        <div className="rounded-2xl border border-border-warm bg-white p-5 shadow-2xs sm:p-8 lg:p-10">
          <div className="mx-auto max-w-2xl space-y-6 sm:space-y-8">
            <div className="border-b border-border-warm pb-4 sm:pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
                Voiceover Readout
              </p>
              <h3 className="mt-1 break-words font-serif text-xl text-ink sm:text-2xl">
                {script.title}
              </h3>
            </div>

            {scenes.map((scene) => (
              <div key={scene.sceneNumber} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                  <span>
                    Scene {String(scene.sceneNumber).padStart(2, "0")} —{" "}
                    {scene.title}
                  </span>
                  <span className="tabular-nums">{scene.timeRange}</span>
                </div>
                <p className="break-words text-sm leading-7 text-[#2a2623] sm:text-base sm:leading-8">
                  {scene.narration}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scraped Data Tab */}
      {activeTab === "scraped" && <ScrapedDataSection script={script} />}
    </section>
  );
}

export default ScriptPreview;
