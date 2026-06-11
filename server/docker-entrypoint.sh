#!/bin/sh
set -eu

npx prisma migrate deploy --schema=server/prisma/schema.prisma
npm run prisma:seed -w server

exec node server/dist/index.js
