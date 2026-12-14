# Debian, not Alpine. Vite's esbuild binary is built for glibc, and the
# Alpine image fails the production build with a missing loader.
FROM node:22-bookworm-slim AS build
WORKDIR /app
# Cloud Build sometimes sets NODE_ENV=production, which would skip
# TypeScript and Vite. The build needs those devDependencies.
ENV NODE_ENV=development
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/jose ./node_modules/jose
COPY coordinator.mjs guest.html guest-worker.js guest.webmanifest invitation.mjs server.mjs plan-store.mjs plan-chat.mjs ./
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
