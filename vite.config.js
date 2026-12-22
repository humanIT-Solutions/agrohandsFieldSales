import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'www', emptyOutDir: true, target: 'es2022' },
  server: { port: 3044 },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
})
