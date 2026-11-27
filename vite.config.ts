import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages project site needs /bnr-atlas/ base path
const base = process.env.GITHUB_PAGES === 'true' ? '/bnr-atlas/' : '/'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base,
})
