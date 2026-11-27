# Md. Mamun Hossain · Portfolio

My portfolio site, built from my CV, and a production-style delivery pipeline for it. It's an Angular 22 single-page app with no back end, packaged as a hardened Nginx container. It runs on Oracle Cloud Kubernetes (OKE) behind Envoy Gateway with automatic HTTPS, and GitHub Actions deploys it on every push to `main`.

**Deploying:** [DEPLOY.md](DEPLOY.md) has the step-by-step runbook and architecture diagram.

## Pages

| Route | What's on it |
| --- | --- |
| `/` | Intro, career log, links to each section |
| `/experience` | Roles at Orbitax with live tenure, education |
| `/projects`, `/projects/:slug` | Products, with features, role, stack and video |
| `/skills` | Expert / Advanced / Familiar tiers |
| `/contests` | Contest placings, Codeforces and LeetCode, training and judging |
| `/contact` | Email, profiles, and a form that opens your email app |

Light and dark themes are included. The site follows the visitor's system setting until they pick one.

## Updating the content

All of the text lives in **[src/app/data/cv.ts](src/app/data/cv.ts)**. Edit it, open a pull request, and merge. Unit tests check the file for common mistakes, such as bad dates, duplicate project slugs and roles out of order, before anything ships.

## Development

Requires **Node.js 22.22+ or 24.15+**.

```powershell
npm install
npm start               # dev server on http://localhost:4200
npm test                # unit tests (Vitest), in watch mode
npm run lint            # ESLint with Angular and accessibility rules
npm run format          # Prettier
npm run build           # production build in dist/portfolio/browser
```

CI runs `format:check`, `lint`, `test:ci` (with coverage), `build`, a Kubernetes manifest render, a container build, a Trivy vulnerability scan and a container smoke test.

## Repository layout

```
src/app/
  data/cv.ts              all site content
  core/                   theme, page titles, date helpers, clipboard
  shared/                 header, footer, career log, copy button
  pages/                  one folder per route (lazy-loaded)
Dockerfile                multi-stage build -> nginx-unprivileged
docker/nginx.conf         container web server config (port 8080)
k8s/
  base/                   Deployment, Service, HPA, PDB, HTTPRoutes
  overlays/production/    namespace, hostname, image (set by CI)
platform/                 one-time cluster setup (cluster admin)
  install.ps1             Envoy Gateway, cert-manager, metrics-server, Gateway, RBAC
.github/
  workflows/ci.yml        quality gate for pull requests
  workflows/deploy.yml    build, push to OCIR, deploy to OKE
  dependabot.yml          weekly dependency updates
deploy/vm/                simpler alternative: one VM with Nginx
```
