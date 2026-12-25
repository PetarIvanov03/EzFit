import { lazy } from "react"

/** Loaded only on /demo, so the real app does not carry it. */
export const DemoApp = lazy(() => import("@/demo/DemoApp"))
