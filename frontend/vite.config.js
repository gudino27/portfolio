import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// isSsrBuild: the build-time render (scripts/prerender.mjs) keeps react external, so no vendor chunks there
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: {
    // Fonts always ship as files: the CSP's font-src 'self' blocks the data:
    // URLs Vite would otherwise inline for the smallest subsets.
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    rollupOptions: {
      output: {
        manualChunks: isSsrBuild ? undefined : {
          'react-vendor': ['react', 'react-dom'],
          'three':        ['three'],
          'lucide':       ['lucide-react'],
        },
      },
    },
  },
}))
