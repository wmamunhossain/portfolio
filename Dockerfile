# syntax=docker/dockerfile:1

# ---- 1. Build the Angular app -------------------------------------------------
# --platform=$BUILDPLATFORM: the build runs natively on the CI machine even when
# producing an arm64 image, because the output (HTML/JS/CSS) is the same for every CPU.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- 2. Serve it with Nginx as a non-root user ---------------------------------
FROM nginxinc/nginx-unprivileged:stable-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/portfolio/browser /usr/share/nginx/html

# Already the default in this image; stated so it's obvious (UID 101 = nginx).
USER 101
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
