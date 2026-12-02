import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const b2bApiUrl = (env.VITE_B2B_API_URL || '').replace(/\/$/, '')
  const proxyTarget = b2bApiUrl.replace(/\/api\/?$/, '') || 'https://jyotiq-b2b-dev.astroraag.com'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Listen on all interfaces so phone/tablet can open http://<your-lan-ip>:5173
      host: true,
      allowedHosts: true, // Allow external tunnel hosts like localtunnel or localhost.run
      hmr: process.env.TUNNEL ? {
        clientPort: 443 // Force websocket to use HTTPS port 443 for tunnels
      } : undefined,
      port: 5173,
      proxy: {
        // Dev-only proxy to avoid CORS issues in browser (PATCH + Authorization preflight).
        // Frontend can call "/api/..." and Vite will forward to the real backend.
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: true,
        },
        // Dev-only proxy for uploaded assets to avoid CORS issues
        '/uploads': {
          target: proxyTarget,
          changeOrigin: true,
          secure: true,
        },
        // Dev-only proxy for hosted email-builder images (e.g. grovit.ai CDN) so crop canvas can read pixels.
        '/image-proxy': {
          target: 'https://grovit.ai',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/image-proxy/, ''),
        },
      },
    },
  }
})
