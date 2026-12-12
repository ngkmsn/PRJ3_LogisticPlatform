# syntax=docker/dockerfile:1.7
#
# The dispatcher web app as a static site behind nginx. nginx also proxies /api to the API
# gateway, so the browser talks to one origin (no CORS, no server URL to type).
# Built by docker-compose.vm.yml (service "web").

FROM node:24-alpine AS build
WORKDIR /app
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile
COPY . .
# Empty base URL = same origin; nginx forwards /api to the gateway.
RUN VITE_API_BASE_URL= pnpm build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
