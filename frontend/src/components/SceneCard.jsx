import { Eye, Mic, Music } from "lucide-react";

function SceneCard({ scene }) {
  const paddedNumber = String(scene.sceneNumber).padStart(2, "0");

  return (
    <article className="animate-fade-up min-w-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7 lg:p-9">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-50 to-violet-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700 ring-1 ring-indigo-200/80">
          Scene {paddedNumber}
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium tabular-nums text-slate-600">
          {scene.timeRange || scene.duration}
        </span>
      </div>

      <h3 className="mt-3 break-words font-serif text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl lg:text-[34px] lg:leading-tight">
        {scene.title}
      </h3>

      <div className="my-5 h-px bg-gradient-to-r from-indigo-100 via-slate-200 to-transparent sm:my-6" />

      <div className="space-y-6">
        <div>
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-indigo-600">
            <Mic className="h-3.5 w-3.5 shrink-0" />
            <span>Narration</span>
          </div>
          <p className="break-words text-[15px] leading-8 text-slate-700 sm:text-base sm:leading-8">
            {scene.narration}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-cyan-100 bg-gradient-to-br from-cyan-50/70 to-white p-4 transition hover:border-cyan-200 sm:p-5">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-cyan-700">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>Visual direction</span>
            </div>
            <p className="break-words text-xs leading-6 text-slate-600 sm:text-[13px]">
              {scene.visualDirection}
            </p>
          </div>

          {scene.audioCue && (
            <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50/70 to-white p-4 transition hover:border-violet-200 sm:p-5">
              <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">
                <Music className="h-3.5 w-3.5 shrink-0" />
                <span>Audio cue</span>
              </div>
              <p className="break-words text-xs leading-6 text-slate-600 sm:text-[13px]">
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
