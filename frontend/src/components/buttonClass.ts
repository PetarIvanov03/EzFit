const looks = {
  main: "bg-accent text-on-accent active:opacity-80",
  plain: "border border-line-strong bg-card text-ink active:bg-well",
  quiet: "text-accent active:bg-accent-soft",
  danger: "text-bad active:bg-bad-soft",
} as const

export type ButtonLook = keyof typeof looks

/** For buttons and for links that look like one. Everything that can be tapped is at least 48 px high. */
export const buttonClass = (look: ButtonLook) =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition-colors disabled:opacity-50 ${looks[look]}`
