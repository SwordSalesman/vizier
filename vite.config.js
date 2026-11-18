import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { vizierStorage } from './server/storage.js'

export default defineConfig({
  plugins: [react(), tailwindcss(), vizierStorage()],
  // Local only: don't expose the app (and your finances) to the network.
  server: { host: '127.0.0.1', port: 5180 },
  preview: { host: '127.0.0.1', port: 5180 },
})
