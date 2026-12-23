import { cpSync, createReadStream, existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(root, 'data')

function dataFiles(): Plugin {
  return {
    name: 'world-forces-data',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] ?? ''
        const marker = '/data/'
        const index = url.indexOf(marker)
        if (index < 0) {
          next()
          return
        }
        const rel = decodeURIComponent(url.slice(index + marker.length))
        const file = path.normalize(path.join(dataDir, rel))
        if (!file.startsWith(dataDir) || !existsSync(file) || !statSync(file).isFile()) {
          next()
          return
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        createReadStream(file).pipe(res)
      })
    },
    closeBundle() {
      cpSync(dataDir, path.join(root, 'dist', 'data'), { recursive: true })
    },
  }
}

export default defineConfig({
  base: '/situation-room/',
  plugins: [react(), dataFiles()],
})
