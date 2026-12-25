// Pictures of the demo for the README: docs/screenshots/*-light.png and *-dark.png. Made-up data only.
// No dependencies: drives a headless Chrome or Edge over the DevTools protocol.
//
//   npm run build
//   npx vite preview --port 8795 --strictPort      (in another terminal)
//   npm run screenshots
//
// BROWSER=<path> for another browser.
import { spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const DEMO = "http://localhost:8795/demo"
const OUT = new URL("../../docs/screenshots/", import.meta.url)
const PORT = 9334

// Always the same moment, so the pictures change only when the app does.
const CLOCK = `{
  const now = new Date(2026, 5, 17, 17, 20).getTime()
  const Real = Date
  Date = class extends Real {
    constructor(...args) { super(...(args.length ? args : [now])) }
    static now() { return now }
  }
}`

const phone = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }
const scenes = [
  { name: "today", size: phone, page: "" },
  {
    name: "check",
    size: phone,
    page: "",
    steps: `press("Ran 5 km"); await wait(200); press("Add"); await wait(1500)`,
  },
  { name: "history", size: phone, page: "/history" },
  { name: "desktop", size: { width: 1280, height: 800, deviceScaleFactor: 1.25, mobile: false }, page: "" },
]

const browserPath =
  process.env.BROWSER ??
  [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => fs.existsSync(p))
if (!browserPath) throw new Error("No Chrome or Edge found: set BROWSER=<path>")

const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ezfit-shots-"))
const browser = spawn(
  browserPath,
  ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), "about:blank"],
  { stdio: "ignore" },
)

let pages
for (let i = 0; i < 50 && !pages; i++) {
  await sleep(200)
  pages = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json(), () => undefined)
}
const socket = new WebSocket(pages.find((p) => p.type === "page").webSocketDebuggerUrl)
await new Promise((done) => socket.addEventListener("open", done))

let id = 0
const waiting = new Map()
socket.addEventListener("message", ({ data }) => {
  const answer = JSON.parse(data)
  waiting.get(answer.id)?.(answer.result)
  waiting.delete(answer.id)
})
const send = (method, params = {}) =>
  new Promise((done) => {
    waiting.set(++id, done)
    socket.send(JSON.stringify({ id, method, params }))
  })

fs.mkdirSync(OUT, { recursive: true })
await send("Page.enable")
await send("Page.addScriptToEvaluateOnNewDocument", { source: CLOCK })

for (const theme of ["light", "dark"]) {
  for (const { name, size, page, steps = "" } of scenes) {
    await send("Emulation.setDeviceMetricsOverride", size)
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] })
    await send("Page.navigate", { url: DEMO + page })
    await sleep(1500)
    await send("Runtime.evaluate", {
      awaitPromise: true,
      expression: `(async () => {
        const wait = (ms) => new Promise((done) => setTimeout(done, ms))
        const press = (text) => [...document.querySelectorAll("button")].find((b) => b.textContent.startsWith(text)).click()
        ${steps}
      })()`,
    })
    const { data } = await send("Page.captureScreenshot", { format: "png" })
    fs.writeFileSync(new URL(`${name}-${theme}.png`, OUT), Buffer.from(data, "base64"))
    console.log(`${name}-${theme}.png ${Math.round((data.length * 0.75) / 1024)} KB`)
  }
}

browser.kill()
await sleep(500)
fs.rmSync(profile, { recursive: true, force: true })
process.exit()
