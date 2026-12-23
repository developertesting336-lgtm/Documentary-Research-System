import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const proxy = {
    '/api/video': {
      target: 'http://127.0.0.1:5000',
      changeOrigin: true,
      timeout: 90000,
      proxyTimeout: 90000,
    },
    '/api/renderer': {
      target: 'http://127.0.0.1:5001',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api\/renderer/, ''),
      timeout: 60000,
      proxyTimeout: 60000,
    },
  }

  let webhook = null
  if (env.WORKFLOW_API_URL) {
    try {
      webhook = new URL(env.WORKFLOW_API_URL.trim())
    } catch {
      console.error('[vite] Invalid WORKFLOW_API_URL in .env.local')
    }
  } else {
    console.warn('[vite] WORKFLOW_API_URL is not set in .env.local')
  }

  if (webhook) {
    const targetPath =
      webhook.pathname && webhook.pathname !== '/'
        ? webhook.pathname
        : '/webhook/generate-script'

    proxy['/workflow/generate-script'] = {
      target: webhook.origin,
      changeOrigin: true,
      secure: true,
      rewrite: () => targetPath,
      headers: env.WORKFLOW_API_KEY
        ? { 'x-api-key': env.WORKFLOW_API_KEY.trim() }
        : {},
      timeout: 120000,
      proxyTimeout: 120000,
      configure(proxyServer) {
        const startTimes = new WeakMap()

        proxyServer.on('proxyReq', (_proxyReq, req) => {
          startTimes.set(req, Date.now())
          console.log(
            `[workflow-proxy] -> ${req.method} ${req.url} forwarded to ${webhook.origin}${targetPath} (auth=${env.WORKFLOW_API_KEY ? 'set' : 'missing'})`
          )
        })

        proxyServer.on('proxyRes', (proxyRes, req) => {
          const elapsed = Date.now() - (startTimes.get(req) || Date.now())
          console.log(
            `[workflow-proxy] <- ${proxyRes.statusCode} from n8n (${elapsed}ms)`
          )
        })

        proxyServer.on('error', (err, req, res) => {
          const elapsed = Date.now() - (startTimes.get(req) || Date.now())
          console.error(
            `[workflow-proxy] !! ERROR after ${elapsed}ms: ${err.code || err.name} ${err.message}`
          )
          if (res && !res.headersSent) {
            const isTimeout =
              err.code === 'ETIMEDOUT' ||
              err.code === 'ECONNRESET' ||
              /timeout/i.test(err.message || '')
            const status = isTimeout ? 504 : 502
            res.writeHead(status, { 'Content-Type': 'application/json' })
            res.end(
              JSON.stringify({
                success: false,
                error: isTimeout
                  ? 'n8n workflow timed out after 120s. Check n8n Executions.'
                  : `Could not reach n8n webhook (${err.code || 'Bad Gateway'}).`,
              })
            )
          }
        })
      },
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy,
    },
  }
})
