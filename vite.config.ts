import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
// Fills __SITE_URL__ in index.html (canonical, Open Graph, structured data) from VITE_SITE_URL or SITE_URL.
function siteUrl(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '')
  const url = (env.VITE_SITE_URL || env.SITE_URL || '').replace(/\/$/, '')
  return { name: 'site-url', transformIndexHtml: html => html.replaceAll('__SITE_URL__', url) }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), siteUrl(mode)],
  server: { port: Number(process.env.PORT) || 3000, strictPort: true, host: true },
  preview: { port: Number(process.env.PORT) || 3000, strictPort: true, host: true },
  build: { rollupOptions: { output: { manualChunks(id) {
    if (id.includes('/node_modules/three/') || id.includes('/node_modules/@react-three/')) return 'three-scene'
    if (id.includes('/node_modules/firebase/') || id.includes('/node_modules/@firebase/')) return 'firebase-client'
    if (id.includes('/node_modules/gsap/') || id.includes('/node_modules/lenis/')) return 'scroll-motion'
    if (id.includes('/node_modules/framer-motion/')) return 'motion-ui'
  } } } }
}))
