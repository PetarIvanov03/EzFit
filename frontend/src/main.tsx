import { StrictMode, Suspense } from "react"
import { createRoot } from "react-dom/client"
import App from "@/App"
import { DemoApp } from "@/demo"
import "@/index.css"

const isDemo = /^\/demo(\/|$)/.test(location.pathname)

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isDemo ? <Suspense><DemoApp /></Suspense> : <App />}</StrictMode>,
)
