import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const webhook = new URL(env.WORKFLOW_API_URL)

  return {
    plugins: [react(), tailwindcss()],

    server: {
      port: 5173,

      proxy: {
        '/workflow/generate-script': {
          target: webhook.origin,
          changeOrigin: true,
          secure: true,

          rewrite: () => webhook.pathname,

          headers: {
            'x-api-key': env.WORKFLOW_API_KEY,
          },

          timeout: 180000,
          proxyTimeout: 180000,
        },
        '/api/video': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
          timeout: 90000,
          proxyTimeout: 90000,
        },
      },
    },
  }
})