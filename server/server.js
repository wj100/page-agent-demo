import http from 'node:http'
import path from 'node:path'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '..')

dotenv.config({ path: path.join(repoRoot, '.env') })

const PORT = Number(process.env.PORT) || 3000
const UPSTREAM = 'https://api.deepseek.com/v1/chat/completions'
const SDK_DIR = path.join(repoRoot, 'sdk', 'dist')
const DEMO_DIR = path.join(repoRoot, 'demo')

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
}

const CONTENT_TYPES = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function writeJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders })
  res.end(JSON.stringify(body))
}

function writeText(res, status, text, contentType = 'text/plain; charset=utf-8', extraHeaders = {}) {
  res.writeHead(status, { ...CORS_HEADERS, 'Content-Type': contentType, ...extraHeaders })
  res.end(text)
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

async function handleProxy(req, res) {
  const apiKey = process.env.DEEPSEEK_API_KEY
  if (!apiKey) {
    writeJson(res, 500, { error: 'DEEPSEEK_API_KEY not configured' })
    return
  }

  let bodyBuf
  try {
    bodyBuf = await readRequestBody(req)
  } catch (err) {
    writeJson(res, 400, { error: 'Failed to read request body', detail: String(err) })
    return
  }

  let upstream
  try {
    upstream = await fetch(UPSTREAM, {
      method: 'POST',
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: bodyBuf,
    })
  } catch (err) {
    writeJson(res, 502, { error: 'Upstream fetch failed', detail: String(err) })
    return
  }

  const responseHeaders = { ...CORS_HEADERS }
  const upstreamCT = upstream.headers.get('content-type')
  if (upstreamCT) responseHeaders['Content-Type'] = upstreamCT

  res.writeHead(upstream.status, responseHeaders)

  if (!upstream.body) {
    res.end()
    return
  }

  const reader = upstream.body.getReader()
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      if (value) res.write(Buffer.from(value))
    }
  } catch (err) {
    console.error('[proxy] stream error:', err)
  } finally {
    res.end()
  }
}

async function serveStatic(res, baseDir, relPath, { notFoundHint } = {}) {
  const safeRel = path.normalize(relPath).replace(/^([/\\])+/, '')
  const absPath = path.join(baseDir, safeRel)
  if (!absPath.startsWith(baseDir)) {
    writeJson(res, 403, { error: 'Forbidden path' })
    return
  }

  let data
  try {
    data = await fs.readFile(absPath)
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      writeJson(res, 404, { error: 'Not found', path: relPath, hint: notFoundHint })
    } else {
      writeJson(res, 500, { error: 'Read failed', detail: String(err) })
    }
    return
  }

  const ext = path.extname(absPath).toLowerCase()
  const contentType = CONTENT_TYPES[ext] || 'application/octet-stream'
  res.writeHead(200, { ...CORS_HEADERS, 'Content-Type': contentType })
  res.end(data)
}

function handleLanding(res, port) {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>page-agent-demo</title>
  <style>
    body { font: 15px/1.6 -apple-system, system-ui, sans-serif; max-width: 640px; margin: 48px auto; padding: 0 24px; color: #333; }
    h1 { margin-bottom: 4px; }
    .sub { color: #777; margin-top: 0; }
    ul { padding-left: 20px; }
    li { margin: 10px 0; }
    code { background: #f5f5f7; padding: 2px 6px; border-radius: 4px; }
    a { color: #5B8DEF; }
  </style>
</head>
<body>
  <h1>page-agent-demo</h1>
  <p class="sub">Local development server is running on port ${port}.</p>
  <ul>
    <li>Demo fake SaaS: <a href="/demo/">/demo/</a></li>
    <li>SDK bundle: <a href="/sdk/agent-sdk.umd.js">/sdk/agent-sdk.umd.js</a></li>
    <li>LLM proxy: <code>POST /v1/chat/completions</code></li>
  </ul>
</body>
</html>`
  writeText(res, 200, html, 'text/html; charset=utf-8')
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`)
  const { pathname } = url

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS)
    res.end()
    return
  }

  if (req.method === 'POST' && pathname === '/v1/chat/completions') {
    await handleProxy(req, res)
    return
  }

  if (req.method === 'GET' && pathname.startsWith('/sdk/')) {
    const rel = pathname.replace(/^\/sdk\//, '')
    await serveStatic(res, SDK_DIR, rel, {
      notFoundHint: 'SDK bundle not built yet. Run `npm run build` from the repo root.',
    })
    return
  }

  if (req.method === 'GET' && pathname === '/demo') {
    res.writeHead(302, { ...CORS_HEADERS, Location: '/demo/' })
    res.end()
    return
  }
  if (req.method === 'GET' && pathname.startsWith('/demo/')) {
    let rel = pathname.replace(/^\/demo\//, '')
    if (rel === '' || rel.endsWith('/')) rel = path.join(rel, 'index.html')
    await serveStatic(res, DEMO_DIR, rel)
    return
  }

  if (req.method === 'GET' && pathname === '/') {
    handleLanding(res, PORT)
    return
  }

  writeJson(res, 404, { error: 'Not found', path: pathname })
})

server.listen(PORT, () => {
  const hasKey = Boolean(process.env.DEEPSEEK_API_KEY)
  console.log('')
  console.log(`  page-agent-demo server listening on port ${PORT}`)
  console.log('')
  console.log(`    Demo:  http://localhost:${PORT}/demo/`)
  console.log(`    SDK:   http://localhost:${PORT}/sdk/agent-sdk.umd.js`)
  console.log(`    Proxy: http://localhost:${PORT}/v1/chat/completions`)
  console.log('')
  if (!hasKey) {
    console.log('  ⚠️  DEEPSEEK_API_KEY is not set. The proxy will return HTTP 500.')
    console.log('     Copy .env.example to .env and add your key, then restart.')
    console.log('')
  }
})
