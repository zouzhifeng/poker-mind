FROM mirror.ccs.tencentyun.com/library/node:20-bookworm

WORKDIR /app

COPY package.json package-lock.json ./
COPY admin/package.json ./admin/package.json
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json

RUN npm ci --workspace=server --include-workspace-root

COPY server ./server

RUN npx prisma generate --schema=server/prisma/schema.prisma \
  && npm run build -w server \
  && chmod +x server/docker-entrypoint.sh

EXPOSE 3400

ENTRYPOINT ["server/docker-entrypoint.sh"]
