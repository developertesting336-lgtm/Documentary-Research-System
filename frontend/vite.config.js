import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const WORKFLOW_TIMEOUT_MS = 600000

function createWorkflowProxy(webhookOrigin, targetPath, apiKey, routeLabel) {
  return {
    target: webhookOrigin,
    changeOrigin: true,
    secure: webhookOrigin.startsWith('https://'),
    rewrite: () => targetPath,
    headers: {
      ...(apiKey ? { 'x-api-key': apiKey } : {}),
      ...(webhookOrigin.includes('ngrok') ? { 'ngrok-skip-browser-warning': 'true' } : {}),
    },
    timeout: WORKFLOW_TIMEOUT_MS,
    proxyTimeout: WORKFLOW_TIMEOUT_MS,
    configure(proxyServer) {
      const startTimes = new WeakMap()

      proxyServer.on('proxyReq', (_proxyReq, req) => {
        startTimes.set(req, Date.now())
        console.log(
          `[workflow-proxy:${routeLabel}] -> ${req.method} ${req.url} forwarded to ${webhookOrigin}${targetPath} (auth=${apiKey ? 'set' : 'missing'})`
        )
      })

      proxyServer.on('proxyRes', (proxyRes, req) => {
        const elapsed = Date.now() - (startTimes.get(req) || Date.now())
        console.log(
          `[workflow-proxy:${routeLabel}] <- ${proxyRes.statusCode} from n8n (${elapsed}ms)`
        )
      })

      proxyServer.on('error', (err, _req, res) => {
        const elapsed = Date.now() - (startTimes.get(_req) || Date.now())
        console.error(
          `[workflow-proxy:${routeLabel}] !! ERROR after ${elapsed}ms: ${err.code || err.name} ${err.message}`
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
              message: isTimeout
                ? 'The workflow gateway timed out. Please retry in a moment.'
                : `Could not reach the workflow server (${err.code || 'Bad Gateway'}).`,
            })
          )
        }
      })
    },
  }
}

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
      configure(proxyServer) {
        proxyServer.on('error', (_err, req, res) => {
          if (!res || res.headersSent) return
          const isJobsList = req.method === 'GET' && /\/api\/video\/jobs\/?$/i.test(req.url || '')
          res.writeHead(isJobsList ? 200 : 503, { 'Content-Type': 'application/json' })
          res.end(
            JSON.stringify(
              isJobsList
                ? { jobs: [], offline: true }
                : { success: false, offline: true, message: 'Optional video-renderer service (port 5001) is offline.' }
            )
          )
        })
      },
    },
  }

  let webhook = null
  const rawWorkflowUrl = (env.WORKFLOW_API_URL || 'http://127.0.0.1:5678/webhook/generate-script').trim()
  try {
    webhook = new URL(rawWorkflowUrl)
  } catch {
    console.error('[vite] Invalid WORKFLOW_API_URL; falling back to http://127.0.0.1:5678/webhook/generate-script')
    webhook = new URL('http://127.0.0.1:5678/webhook/generate-script')
  }

  if (webhook) {
    const apiKey = env.WORKFLOW_API_KEY ? env.WORKFLOW_API_KEY.trim() : ''
    const legacyPath =
      webhook.pathname && webhook.pathname !== '/'
        ? webhook.pathname
        : '/webhook/generate-script'

    proxy['/workflow/job-start'] = createWorkflowProxy(
      webhook.origin,
      '/webhook/documentary-job-start',
      apiKey,
      'job-start'
    )
    proxy['/workflow/job-status'] = createWorkflowProxy(
      webhook.origin,
      '/webhook/documentary-job-status',
      apiKey,
      'job-status'
    )
    proxy['/workflow/generate-script'] = createWorkflowProxy(
      webhook.origin,
      legacyPath,
      apiKey,
      'generate-script'
    )
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy,
    },
  }
})
