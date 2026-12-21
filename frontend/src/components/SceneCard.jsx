import { Eye, Mic, Music } from "lucide-react";

function SceneCard({ scene }) {
  const paddedNumber = String(scene.sceneNumber).padStart(2, "0");

  return (
    <article className="rounded-2xl border border-border-warm bg-white p-6 shadow-2xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
          Scene {paddedNumber}
        </span>
        <span className="text-xs font-medium tabular-nums text-ink-muted">
          {scene.timeRange || scene.duration}
        </span>
      </div>

      <h3 className="mt-2 font-serif text-2xl font-normal tracking-tight text-ink sm:text-[30px] sm:leading-tight">
        {scene.title}
      </h3>

      <div className="my-6 h-px bg-border-warm" />

      <div className="space-y-6">
        <div>
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-terracotta">
            <Mic className="h-3.5 w-3.5" />
            <span>Narration</span>
          </div>
          <p className="text-[15px] leading-8 text-[#2e2a26]">
            {scene.narration}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border-warm bg-cream/80 p-4">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              <Eye className="h-3.5 w-3.5 text-terracotta" />
              <span>Visual direction</span>
            </div>
            <p className="text-xs leading-6 text-[#4d4741]">
              {scene.visualDirection}
            </p>
          </div>

          {scene.audioCue && (
            <div className="rounded-xl border border-border-warm bg-cream/80 p-4">
              <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                <Music className="h-3.5 w-3.5 text-terracotta" />
                <span>Audio cue</span>
              </div>
              <p className="text-xs leading-6 text-[#4d4741]">
                {scene.audioCue}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default SceneCard;
