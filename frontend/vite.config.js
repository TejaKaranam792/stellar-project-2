import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Stellar SDK requires Buffer in the browser
    global: 'globalThis',
  },
  optimizeDeps: {
    include: ['@stellar/stellar-sdk'],
  },
  resolve: {
    alias: {
      // Polyfill 'buffer' module for browser
      buffer: 'buffer',
    },
  },
  build: {
    rollupOptions: {
      // Ensure buffer is bundled
    },
  },
})
