import { defineConfig, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { handleChat, isChatRequest } from './plan-chat.mjs'
import { handlePlan, isPlanRequest } from './plan-store.mjs'

function sharedPlan() {
  return {
    name: 'shared-plan',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req as { url?: string }).url
        if (isPlanRequest(url)) {
          await handlePlan(req, res)
          return
        }
        if (isChatRequest(url)) {
          await handleChat(req, res)
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), sharedPlan()],
})
