import { useState } from "react";
import {
  Clock,
  FileText,
  LayoutGrid,
  Link2,
  Mic,
} from "lucide-react";
import ExportButtons from "./ExportButtons";
import SceneCard from "./SceneCard";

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
];

function ScriptPreview({ script }) {
  const [activeTab, setActiveTab] = useState("scenes");
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!script) return null;

  const scenes = withTimeRanges(script.scenes || []);
  const safeIndex = Math.min(selectedIndex, Math.max(scenes.length - 1, 0));
  const activeScene = scenes[safeIndex];

  return (
    <section className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-serif text-3xl font-normal tracking-tight text-ink sm:text-[34px] sm:leading-tight">
              {script.title}
            </h2>
            <span className="rounded-md bg-[#edeae4] px-2.5 py-1 text-[11px] font-medium text-[#5c564e]">
              {script.isExample ? "Example draft" : "Generated draft"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
            <a
              href={script.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-terracotta"
            >
              <Link2 className="h-3.5 w-3.5 text-ink-subtle" />
              <span>{script.domain}</span>
            </a>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-ink-subtle" />
              <span>{script.estimatedDuration}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <LayoutGrid className="h-3.5 w-3.5 text-ink-subtle" />
              <span>{scenes.length} scenes</span>
            </span>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <FileText className="h-3.5 w-3.5 text-ink-subtle" />
              <span>{script.wordCount} words</span>
            </span>
          </div>
        </div>

        <ExportButtons script={{ ...script, scenes }} />
      </div>

      {/* Tabs */}
      <div className="border-b border-border-warm">
        <nav className="-mb-px flex items-center gap-6" aria-label="Script views">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-xs font-medium transition ${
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

      {/* Scenes Tab (Two-column editorial layout) */}
      {activeTab === "scenes" && (
        <div className="grid gap-5 lg:grid-cols-[270px_1fr] lg:items-start">
          {/* Scene Outline Sidebar */}
          <aside className="rounded-2xl border border-border-warm bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                Scene Outline
              </span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f1eee8] px-1.5 text-[11px] font-medium text-ink-muted">
                {scenes.length}
              </span>
            </div>

            <div className="space-y-1.5">
              {scenes.map((scene, index) => {
                const isActive = index === safeIndex;
                const padded = String(scene.sceneNumber).padStart(2, "0");
                return (
                  <button
                    key={scene.sceneNumber}
                    type="button"
                    onClick={() => setSelectedIndex(index)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                      isActive
                        ? "bg-terracotta-soft ring-1 ring-terracotta-border"
                        : "hover:bg-cream"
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
          <div>{activeScene && <SceneCard scene={activeScene} />}</div>
        </div>
      )}

      {/* Full Script Tab */}
      {activeTab === "full" && (
        <div className="space-y-5">
          {scenes.map((scene) => (
            <SceneCard key={scene.sceneNumber} scene={scene} />
          ))}
        </div>
      )}

      {/* Narration Only Tab */}
      {activeTab === "narration" && (
        <div className="rounded-2xl border border-border-warm bg-white p-6 shadow-2xs sm:p-10">
          <div className="mx-auto max-w-2xl space-y-8">
            <div className="border-b border-border-warm pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
                Voiceover Readout
              </p>
              <h3 className="mt-1 font-serif text-2xl text-ink">
                {script.title}
              </h3>
            </div>

            {scenes.map((scene) => (
              <div key={scene.sceneNumber} className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                  <span>
                    Scene {String(scene.sceneNumber).padStart(2, "0")} —{" "}
                    {scene.title}
                  </span>
                  <span className="tabular-nums">{scene.timeRange}</span>
                </div>
                <p className="text-base leading-8 text-[#2a2623]">
                  {scene.narration}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default ScriptPreview;
