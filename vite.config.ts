import { defineConfig, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { handlePlan, isPlanRequest } from './plan-store.mjs'

function sharedPlan() {
  return {
    name: 'shared-plan',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req as { url?: string }).url
        if (!isPlanRequest(url)) {
          next()
          return
        }
        await handlePlan(req, res)
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), sharedPlan()],
})
