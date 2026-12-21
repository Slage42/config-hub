import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  main: {
    build: {
      lib: {
        entry: 'src/main/index.ts',
        formats: ['cjs'],
      },
      rollupOptions: {
        external: ['better-sqlite3', 'node-pty'],
      },
    },
  },
  preload: {
    build: {
      lib: {
        entry: 'src/preload/index.ts',
        formats: ['cjs'],
      },
    },
  },
  renderer: {
    build: {
      target: 'es2020',
      rollupOptions: {
        input: 'src/renderer/index.html',
      },
    },
    plugins: [react(), tailwindcss()],
  },
})
