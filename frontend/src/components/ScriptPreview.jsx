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

function ScriptPreview({ script, activeTab, onTabChange }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!script) return null;

  const scenes = withTimeRanges(script.scenes || []);
  const safeIndex = Math.min(selectedIndex, Math.max(scenes.length - 1, 0));
  const activeScene = scenes[safeIndex];

  return (
    <section
      id="studio"
      className="scroll-mt-24 space-y-5 sm:space-y-6"
    >
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <h2 className="break-words font-serif text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl lg:text-[40px] lg:leading-tight">
              {script.title}
            </h2>
            <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
              {script.isExample ? "Example draft" : "AI Generated"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 sm:gap-x-6 sm:text-[13px]">
            <a
              href={script.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 max-w-full items-center gap-1.5 transition hover:text-indigo-600"
            >
              <Link2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
              <span className="truncate font-medium">{script.domain}</span>
            </a>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-cyan-600" />
              <span>{script.estimatedDuration}</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <LayoutGrid className="h-3.5 w-3.5 text-violet-600" />
              <span>{scenes.length} scenes</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
              <FileText className="h-3.5 w-3.5 text-pink-600" />
              <span>{script.wordCount} words</span>
            </span>
          </div>
        </div>

        <ExportButtons script={{ ...script, scenes }} />
      </div>

      {/* Tabs */}
      <div className="no-scrollbar overflow-x-auto border-b border-slate-200">
        <nav
          className="-mb-px flex min-w-max items-center gap-5 sm:gap-7"
          aria-label="Script views"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange?.(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3.5 text-xs font-semibold transition sm:text-[13px] ${
                  isActive
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-500 hover:text-slate-900"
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
        <div className="animate-fade-in grid grid-cols-1 gap-5 lg:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
          {/* Scene Outline */}
          <aside className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:p-4 lg:sticky lg:top-20">
            <div className="mb-2.5 flex items-center justify-between px-1 sm:mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Scene Outline
              </span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-100 px-1.5 text-[11px] font-semibold text-indigo-700">
                {scenes.length}
              </span>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 lg:max-h-[calc(100vh-11rem)] lg:flex-col lg:gap-1.5 lg:overflow-y-auto lg:overflow-x-visible lg:pb-0 lg:pr-1">
              {scenes.map((scene, index) => {
                const isActive = index === safeIndex;
                const padded = String(scene.sceneNumber).padStart(2, "0");
                return (
                  <button
                    key={scene.sceneNumber}
                    type="button"
                    onClick={() => setSelectedIndex(index)}
                    className={`flex min-w-[210px] shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 sm:min-w-[235px] lg:w-full lg:min-w-0 lg:py-3 ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-50 to-violet-50 ring-1 ring-indigo-200"
                        : "bg-slate-50/70 hover:translate-x-0.5 hover:bg-indigo-50/40 lg:bg-transparent"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition ${
                        isActive
                          ? "brand-gradient text-white shadow-sm shadow-indigo-500/25"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {padded}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-xs font-semibold sm:text-[13px] ${
                          isActive ? "text-indigo-900" : "text-slate-800"
                        }`}
                      >
                        {scene.title}
                      </p>
                      <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                        {scene.timeRange}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Selected Scene Detail */}
          <div className="min-w-0">
            {activeScene && (
              <SceneCard key={activeScene.sceneNumber} scene={activeScene} />
            )}
          </div>
        </div>
      )}

      {/* Full Script Tab */}
      {activeTab === "full" && (
        <div className="animate-fade-in grid grid-cols-1 gap-5 xl:grid-cols-2">
          {scenes.map((scene) => (
            <SceneCard key={scene.sceneNumber} scene={scene} />
          ))}
        </div>
      )}

      {/* Narration Only Tab */}
      {activeTab === "narration" && (
        <div className="animate-fade-in rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-8 lg:p-12">
          <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
            <div className="border-b border-slate-200 pb-4 sm:pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-600">
                Voiceover Readout
              </p>
              <h3 className="mt-1 break-words font-serif text-2xl font-medium text-slate-900 sm:text-3xl">
                {script.title}
              </h3>
            </div>

            {scenes.map((scene) => (
              <div key={scene.sceneNumber} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>
                    Scene {String(scene.sceneNumber).padStart(2, "0")} —{" "}
                    {scene.title}
                  </span>
                  <span className="tabular-nums text-indigo-600">
                    {scene.timeRange}
                  </span>
                </div>
                <p className="break-words text-sm leading-7 text-slate-700 sm:text-base sm:leading-8">
                  {scene.narration}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scraped Data Tab */}
      {activeTab === "scraped" && (
        <div className="animate-fade-in">
          <ScrapedDataSection script={script} />
        </div>
      )}
    </section>
  );
}

export default ScriptPreview;
