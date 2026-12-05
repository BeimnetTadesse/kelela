/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync, statSync } from 'node:fs'

// The Android app offered for download. Size and version are read from the real files when the site is built, so the
// page never shows a button for a file that is not there.
const apkFile = fileURLToPath(new URL('./public/downloads/lumi.apk', import.meta.url))
const appJson = fileURLToPath(new URL('../mobile/app.json', import.meta.url))
const apk = existsSync(apkFile) && existsSync(appJson)
  ? { bytes: statSync(apkFile).size, version: String(JSON.parse(readFileSync(appJson, 'utf-8')).expo.version) }
  : null

// Dev proxy: the browser talks only to the Vite origin; /api is forwarded to FastAPI.
// Same-origin means cookies work without cross-site settings.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __APK__: JSON.stringify(apk) },
  // Guarantee a single copy of React (two copies cause "Invalid hook call").
  resolve: { dedupe: ['react', 'react-dom'] },
  // Two pages: the React app and the dependency-free static emergency page.
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        emergency: fileURLToPath(new URL('./emergency.html', import.meta.url)),
      },
    },
  },
  server: { host: '127.0.0.1', port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' } },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.ts', css: false },
})
