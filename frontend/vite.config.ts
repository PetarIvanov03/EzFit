import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // When this build was made (UTC), for reports about a problem.
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace("T", " ")) },
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  // Small fonts inlined in the CSS would be blocked by the Content-Security-Policy in vercel.json.
  build: { assetsInlineLimit: 0 },
  test: { include: ["src/**/*.test.ts"] },
})
