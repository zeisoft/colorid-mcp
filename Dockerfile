FROM node:26-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml tsconfig.json ./
COPY src ./src
RUN corepack enable && pnpm install --frozen-lockfile && pnpm run build && pnpm prune --prod
ENTRYPOINT ["node", "dist/index.js"]
