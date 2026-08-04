ARG BASE_IMAGE=node:20-bookworm-slim

FROM ${BASE_IMAGE}

ARG DEPENDENCY_LOCK_SHA=unknown
ARG INSTALL_DEPENDENCIES=1
ARG INSTALL_SYSTEM_DEPENDENCIES=1

WORKDIR /app

COPY package.json package-lock.json ./
COPY admin/package.json ./admin/package.json
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json

RUN if [ "$INSTALL_DEPENDENCIES" = "1" ]; then \
      npm ci --workspace=server --include-workspace-root; \
    fi

RUN if [ "$INSTALL_SYSTEM_DEPENDENCIES" = "1" ]; then \
      apt-get update \
      && apt-get install -y --no-install-recommends openssl \
      && rm -rf /var/lib/apt/lists/*; \
    fi

RUN rm -rf server && mkdir -p server
COPY server ./server

RUN npx prisma generate --schema=server/prisma/schema.prisma \
  && npm run build -w server \
  && chmod +x server/docker-entrypoint.sh

LABEL com.pokermind.dependency-lock-sha="$DEPENDENCY_LOCK_SHA"

EXPOSE 3400

ENTRYPOINT ["server/docker-entrypoint.sh"]
