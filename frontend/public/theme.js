// Before the first picture, or the wrong theme flashes. A file of its own, because the Content-Security-Policy
// in vercel.json allows no inline scripts. The rest is in src/lib/theme.ts.
;(() => {
  let theme = null
  try {
    theme = localStorage.getItem("ezfit.theme")
  } catch {
    // Without storage it follows the device.
  }
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme
  const isDark = theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)
  document.querySelector('meta[name="theme-color"]').content = isDark ? "#0c1619" : "#eef4f5"
})()
