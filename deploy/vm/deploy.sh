#!/usr/bin/env bash
# Runs on the VM. GitHub Actions calls it over SSH for every release:
#   deploy.sh <image@sha256:digest> <registry-user>   (registry token on stdin)
#
# It pulls the new image, starts it and waits for its health check. If the new
# version never becomes healthy, it switches back to the previous one and fails.
set -euo pipefail
cd "$(dirname "$0")" || exit 1

new_image="$1"
registry_user="$2"
registry="${new_image%%/*}"

# Log in with the workflow run's short-lived token, and always log out again,
# so no registry password is left on this machine.
docker login "$registry" --username "$registry_user" --password-stdin >/dev/null
trap 'docker logout "$registry" >/dev/null 2>&1 || true' EXIT

set_image() {
  if grep -q '^PORTFOLIO_IMAGE=' .env; then
    sed -i "s|^PORTFOLIO_IMAGE=.*|PORTFOLIO_IMAGE=$1|" .env
  else
    printf 'PORTFOLIO_IMAGE=%s\n' "$1" >>.env
  fi
}

previous_image="$(sed -n 's/^PORTFOLIO_IMAGE=//p' .env)"
echo "Running now: ${previous_image:-nothing yet}"
echo "Deploying:   $new_image"

# Download first, so a failed pull leaves the running version and .env untouched.
# PORTFOLIO_IMAGE is passed in the environment because .env doesn't have it yet
# on the very first deploy, and Compose checks the whole file even for one service.
docker pull --quiet "$new_image" >/dev/null
PORTFOLIO_IMAGE="$new_image" docker compose pull --quiet caddy

set_image "$new_image"
if ! docker compose up --detach --wait --wait-timeout 120; then
  echo "The new version didn't become healthy. Its recent logs:" >&2
  docker compose logs --tail 40 web >&2 || true
  if [[ -n "$previous_image" ]]; then
    echo "Rolling back to $previous_image" >&2
    set_image "$previous_image"
    docker compose up --detach --wait --wait-timeout 120 || true
  fi
  exit 1
fi

# Pick up Caddyfile changes shipped with this release, without a restart.
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile >/dev/null

# Free disk space: delete images that no container uses and that are over a week old.
docker image prune --all --force --filter 'until=168h' >/dev/null

echo "Deployed $new_image"
