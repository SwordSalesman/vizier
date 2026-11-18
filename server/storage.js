// Tiny file-backed storage for Vizier, served by the Vite dev/preview server.
//
//   GET /api/data  → contents of data/vizier.json (or `null` on first run)
//   PUT /api/data  → replaces data/vizier.json with the request body

import fs from 'node:fs/promises'
import path from 'node:path'

export const DATA_DIR = path.resolve(import.meta.dirname, '..', 'data')
const DATA_FILE = path.join(DATA_DIR, 'vizier.json')

async function readData() {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

async function writeData(data) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  // Write to a temp file then rename, so a crash never leaves half a file.
  const temp = `${DATA_FILE}.tmp`
  await fs.writeFile(temp, JSON.stringify(data, null, 2))
  await fs.rename(temp, DATA_FILE)
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function handle(req, res) {
  try {
    if (req.method === 'GET') {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(await readData()))
    } else if (req.method === 'PUT') {
      await writeData(await readBody(req))
      res.statusCode = 204
      res.end()
    } else {
      res.statusCode = 405
      res.end()
    }
  } catch (error) {
    res.statusCode = 500
    res.end(String(error))
  }
}

/** Vite plugin that mounts the storage API on both `vite` and `vite preview`. */
export function vizierStorage() {
  const mount = (server) => {
    server.middlewares.use('/api/data', handle)
  }
  return { name: 'vizier-storage', configureServer: mount, configurePreviewServer: mount }
}
