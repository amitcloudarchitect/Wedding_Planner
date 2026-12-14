import { handleAccess } from './coordinator.mjs'
import { guestRoute } from './invitation.mjs'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleChat, isChatRequest } from './plan-chat.mjs'
import { handlePlan, isPlanRequest } from './plan-store.mjs'

const root = fileURLToPath(new URL('./dist/', import.meta.url)).replace(/\/?$/, '/')
const port = Number(process.env.PORT || 8080)

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function safePath(pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '')
  const file = normalize(join(root, relative || 'index.html'))
  if (file !== root.replace(/\/$/, '') && !file.startsWith(root)) return null
  return file
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost')
    if (url.pathname === '/install' || url.pathname.startsWith('/install/')) return await guestRoute(url.pathname, req, res)
    if (url.pathname === '/api/coordinators') return await handleAccess(req,res)
    if (isPlanRequest(url.pathname)) {
      await handlePlan(req, res)
      return
    }
    if (isChatRequest(url.pathname)) {
      await handleChat(req, res)
      return
    }
    if (url.pathname.startsWith('/api/')) {
      res.writeHead(404, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      res.end(JSON.stringify({ error: 'Not found' }))
      return
    }
    let file = safePath(url.pathname)
    if (!file) {
      res.writeHead(403)
      res.end('Forbidden')
      return
    }
    try {
      const info = await stat(file)
      if (info.isDirectory()) file = join(file, 'index.html')
      await stat(file)
    } catch {
      file = join(root, 'index.html')
    }
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' })
    createReadStream(file)
      .on('error', () => {
        if (!res.headersSent) res.writeHead(404)
        res.end('Not found')
      })
      .pipe(res)
  } catch {
    res.writeHead(500)
    res.end('Error')
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`listening on ${port}`)
})
