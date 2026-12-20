import { defineConfig } from 'vite'
import { browseData } from './scripts/browse-data.ts'
import { cataloguePath } from './scripts/files.ts'

export default defineConfig({
  base: './',
  plugins: [{
    name: 'browse-data',
    configureServer(server) {
      server.middlewares.use(server.config.base + 'data/browse.json', async (_req, res, next) => {
        try {
          const { compact } = await browseData(cataloguePath)
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(compact)
        } catch (error) {
          next(error)
        }
      })
    },
  }],
})
