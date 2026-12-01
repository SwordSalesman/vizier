import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative asset paths, so the build works from any folder (e.g. GitHub Pages' /vizier/).
  base: './',
  // Dev server is local only. (Data never touches it: it lives in browser storage.)
  server: { host: '127.0.0.1', port: 5180 },
  preview: { host: '127.0.0.1', port: 5180 },
})
