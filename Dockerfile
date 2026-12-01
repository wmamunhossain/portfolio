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
# "slim" = nginx without optional modules (perl, njs, xslt...): less code, fewer CVEs.
FROM nginxinc/nginx-unprivileged:stable-alpine-slim AS runtime

# Published base images can trail security releases by weeks. Pull in the latest
# Alpine patches and the newest stable nginx from nginx.org at build time, so a
# rebuild is all it takes to pick up a fix. CI builds this stage without the layer
# cache (no-cache-filters: runtime), or it would reuse an older build's packages.
# The base image pins nginx to the exact version it shipped with, which a plain
# "apk upgrade" respects, so nginx is added again without the pin; --upgrade makes
# apk replace the installed copy instead of keeping it. Only nginx.org's stable
# repository is used for it (--repositories-file /dev/null), never Alpine's own
# nginx build, which has a different layout. The image already trusts nginx.org's
# signing key in /etc/apk/keys.
USER root
RUN set -eux; \
    apk upgrade --no-cache; \
    alpine_version="$(cut -d. -f1,2 /etc/alpine-release)"; \
    apk add --no-cache --upgrade --repositories-file /dev/null \
      -X "https://nginx.org/packages/alpine/v${alpine_version}/main" nginx; \
    nginx -v

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/portfolio/browser /usr/share/nginx/html

# Drop back to the unprivileged nginx user (UID 101) for runtime.
USER 101
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
