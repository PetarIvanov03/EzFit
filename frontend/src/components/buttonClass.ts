const looks = {
  main: "bg-accent text-on-accent hover:opacity-90 active:opacity-80",
  plain: "border border-line-strong bg-card text-ink hover:bg-well active:bg-well",
  quiet: "text-accent hover:bg-accent-soft active:bg-accent-soft",
  danger: "text-bad hover:bg-bad-soft active:bg-bad-soft",
} as const

export type ButtonLook = keyof typeof looks

/** For buttons and for links that look like one. Everything that can be tapped is at least 48 px high. */
export const buttonClass = (look: ButtonLook) =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition duration-100 active:scale-[0.97] motion-reduce:active:scale-100 disabled:opacity-50 ${looks[look]}`
