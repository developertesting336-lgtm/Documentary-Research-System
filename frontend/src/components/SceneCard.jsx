import { Eye, Mic, Music } from "lucide-react";

function SceneCard({ scene }) {
  const paddedNumber = String(scene.sceneNumber).padStart(2, "0");

  return (
    <article className="min-w-0 rounded-2xl border border-border-warm bg-white p-4 shadow-2xs sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
          Scene {paddedNumber}
        </span>
        <span className="text-xs font-medium tabular-nums text-ink-muted">
          {scene.timeRange || scene.duration}
        </span>
      </div>

      <h3 className="mt-2 break-words font-serif text-xl font-normal tracking-tight text-ink sm:text-2xl lg:text-[30px] lg:leading-tight">
        {scene.title}
      </h3>

      <div className="my-4 h-px bg-border-warm sm:my-6" />

      <div className="space-y-5 sm:space-y-6">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-terracotta sm:mb-2.5">
            <Mic className="h-3.5 w-3.5 shrink-0" />
            <span>Narration</span>
          </div>
          <p className="break-words text-sm leading-7 text-[#2e2a26] sm:text-[15px] sm:leading-8">
            {scene.narration}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border-warm bg-cream/80 p-3.5 sm:p-4">
            <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted sm:mb-2">
              <Eye className="h-3.5 w-3.5 shrink-0 text-terracotta" />
              <span>Visual direction</span>
            </div>
            <p className="break-words text-xs leading-6 text-[#4d4741]">
              {scene.visualDirection}
            </p>
          </div>

          {scene.audioCue && (
            <div className="rounded-xl border border-border-warm bg-cream/80 p-3.5 sm:p-4">
              <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted sm:mb-2">
                <Music className="h-3.5 w-3.5 shrink-0 text-terracotta" />
                <span>Audio cue</span>
              </div>
              <p className="break-words text-xs leading-6 text-[#4d4741]">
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
