import { Check, Crown, Sparkles, X } from "lucide-react";

const PLANS = [
  {
    name: "Creator",
    price: "$19",
    period: "/month",
    description: "For solo creators turning articles into short videos.",
    features: [
      "Up to 10 full AI videos / month",
      "1080p HD documentary export",
      "AI narration & scene visuals",
      "TXT & JSON script downloads",
    ],
    highlighted: false,
  },
  {
    name: "Pro Studio",
    price: "$49",
    period: "/month",
    description: "Unlock unlimited full-length AI documentary generation.",
    features: [
      "Unlimited full-length videos (no 15s cap)",
      "4K cinematic export & custom pacing",
      "Priority n8n + Gemini AI rendering",
      "Commercial usage license",
    ],
    highlighted: true,
  },
];

function SubscriptionModal({ isOpen, onClose, onContinuePreview }) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-modal-title"
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
    >
      <div className="animate-fade-up relative w-full max-w-2xl overflow-hidden rounded-3xl border border-indigo-200/60 bg-white shadow-2xl shadow-indigo-950/30">
        {/* Vibrant Top Banner */}
        <div className="brand-gradient relative px-6 py-6 text-white sm:px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em]">
            <Crown className="h-3.5 w-3.5 text-amber-300" />
            <span>15-Second Preview Ended</span>
          </div>

          <h2
            id="subscription-modal-title"
            className="font-serif text-2xl font-medium sm:text-3xl"
          >
            Upgrade to generate the full video
          </h2>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-indigo-100 sm:text-sm">
            You&apos;ve watched your free 15-second AI documentary preview.
            Subscribe to unlock full-length video rendering, 4K exports, and
            priority generation.
          </p>
        </div>

        {/* Plans */}
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-7">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-2xl border p-5 transition ${
                plan.highlighted
                  ? "border-indigo-400 bg-gradient-to-br from-indigo-50/70 to-violet-50/50 shadow-md shadow-indigo-500/10 ring-1 ring-indigo-300/60"
                  : "border-slate-200 bg-slate-50/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl font-medium text-slate-900">
                  {plan.name}
                </h3>
                {plan.highlighted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    <Sparkles className="h-2.5 w-2.5" />
                    Popular
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs text-slate-600">{plan.description}</p>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-bold tracking-tight text-slate-900">
                  {plan.price}
                </span>
                <span className="text-xs text-slate-500">{plan.period}</span>
              </div>

              <ul className="mt-4 flex-1 space-y-2">
                {plan.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-xs text-slate-700"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={onClose}
                className={`mt-5 w-full rounded-xl py-2.5 text-xs font-semibold transition ${
                  plan.highlighted
                    ? "brand-gradient text-white shadow-sm shadow-indigo-500/25 hover:brightness-110"
                    : "border border-slate-300 bg-white text-slate-800 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                Choose {plan.name}
              </button>
            </div>
          ))}
        </div>

        {/* Footer Action */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5 sm:flex-row sm:px-8">
          <p className="text-[11px] text-slate-500">
            Cancel anytime. Instant access to full documentary exports.
          </p>
          <button
            type="button"
            onClick={onContinuePreview}
            className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline"
          >
            Continue watching demo
          </button>
        </div>
      </div>
    </div>
  );
}

export default SubscriptionModal;
