export const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

export const PANEL =
  "rounded-2xl border border-white/15 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_24px_60px_-24px_rgba(0,0,0,0.7)] backdrop-blur-xl";

export const LABEL = "mb-2 block text-sm font-medium text-slate-200";

export const INPUT =
  "h-12 w-full min-w-0 rounded-lg border border-white/20 bg-black/30 px-3.5 text-base text-white placeholder:text-slate-400 outline-none transition-colors [color-scheme:dark] hover:border-white/35 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25 sm:text-sm [&>option]:bg-[#0f212c]";

export const PRIMARY_BUTTON = `inline-flex min-h-[48px] items-center justify-center rounded-lg bg-white px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`;

export const SECONDARY_BUTTON = `inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/25 bg-white/5 px-4 text-sm font-medium text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`;

export const TEXT_BUTTON = `inline-flex min-h-[44px] items-center rounded text-sm font-medium text-cyan-200 underline decoration-cyan-200/40 underline-offset-4 hover:decoration-cyan-200 ${FOCUS_RING}`;

export const chip = (aktif: boolean) =>
  `min-h-[44px] rounded-lg border px-4 text-sm font-medium transition-colors ${
    aktif
      ? "border-white bg-white text-slate-950"
      : "border-white/20 text-slate-200 hover:bg-white/10 hover:text-white"
  } ${FOCUS_RING}`;
