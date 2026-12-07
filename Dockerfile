# PMCAS Workbench production image (the authenticated app; the manual Next.js track is not served).
FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --dir workbench build && chown -R node:node /app
ENV NODE_ENV=production PMCAS_BIND_HOST=0.0.0.0 PMCAS_PORT=3001
USER node
EXPOSE 3001
# Apply database migrations, then serve the built Workbench.
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && exec node workbench/server.ts --production"]
