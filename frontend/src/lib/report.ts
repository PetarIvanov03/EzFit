declare const __BUILD__: string

/**
 * The page where people report a problem in any of the apps (repo `portfolio`). It shows everything it gets from the
 * address: only the app and the build. No account, no entries.
 */
export function reportUrl(language = navigator.language) {
  const page = language.startsWith("bg") ? "report/" : "report/en/"
  return `https://petarivanov03.github.io/portfolio/${page}?${new URLSearchParams({ app: "ezfit", v: __BUILD__ })}`
}
