import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // two pages: the first Slime Shop, and the odd-jobs shop that replaces it
  build: { rollupOptions: { input: ['index.html', 'odd-jobs.html'] } },
})
