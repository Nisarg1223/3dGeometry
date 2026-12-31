import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  build: { copyPublicDir: false, sourcemap: false, minify: true },
  plugins: [react()],
})
