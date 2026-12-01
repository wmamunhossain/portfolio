#!/usr/bin/env bash
# One-time setup of an Oracle Cloud Ubuntu VM to run the portfolio with Docker.
#
# It opens ports 80/443 in the OS firewall, installs Docker Engine, creates the
# "deploy" user that GitHub Actions logs in as, and prepares /opt/portfolio.
# Safe to run again, for example to change the hostname.
#
# Usage on the VM:
#   sudo bash setup-vm.sh <site-hostname> <email-for-https-certificates> <deploy-key.pub> [alias ...]
# Each optional alias is another name that redirects to <site-hostname>, such as
# www.<site-hostname> or the VM's old sslip.io name.
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo 'Run this with sudo.' >&2
  exit 1
fi
if [[ $# -lt 3 ]]; then
  echo 'Usage: sudo bash setup-vm.sh <site-hostname> <email> <deploy-key.pub> [alias ...]' >&2
  exit 1
fi
site_hostname="$1"
acme_email="$2"
deploy_pubkey_file="$3"
site_aliases="${*:4}"

# shellcheck source=/dev/null
source /etc/os-release
if [[ "$ID" != ubuntu ]]; then
  echo "This script is for Ubuntu, but this VM runs $PRETTY_NAME." >&2
  exit 1
fi
if ! grep -qE '^ssh-(ed25519|rsa) ' "$deploy_pubkey_file"; then
  echo "$deploy_pubkey_file doesn't look like an SSH public key (the .pub file)." >&2
  exit 1
fi

echo '==> OS firewall: allow ports 80 and 443'
# Oracle's Ubuntu images reject all incoming traffic except SSH, even when the
# security list allows it. iptables checks rules from the top, so the ACCEPT rules
# must sit above the final REJECT. Any existing copies are removed first, because
# a rule added with "iptables -A" lands below the REJECT and never matches.
# Both the live rules and the saved file (loaded at boot) are fixed. The file is
# edited directly: "netfilter-persistent save" would also save Docker's rules.
rules_file=/etc/iptables/rules.v4
for port in 80 443; do
  while iptables -D INPUT -p tcp -m state --state NEW --dport "$port" -j ACCEPT 2>/dev/null; do :; done
  reject_line="$(iptables -L INPUT --line-numbers -n | awk '$2 == "REJECT" { print $1; exit }')"
  if [[ -n "$reject_line" ]]; then
    iptables -I INPUT "$reject_line" -p tcp -m state --state NEW --dport "$port" -j ACCEPT
  else
    iptables -A INPUT -p tcp -m state --state NEW --dport "$port" -j ACCEPT
  fi

  if [[ -f $rules_file ]]; then
    saved_rule="-A INPUT -p tcp -m state --state NEW -m tcp --dport $port -j ACCEPT"
    grep -vxF -- "$saved_rule" "$rules_file" >"$rules_file.tmp" || true
    sed -i "0,/^-A INPUT -j REJECT/s//${saved_rule}\n&/" "$rules_file.tmp"
    cat "$rules_file.tmp" >"$rules_file"
    rm -f "$rules_file.tmp"
  fi
done

if systemctl is-active --quiet nginx; then
  echo '==> Stopping the host Nginx from an earlier setup (Caddy serves ports 80/443 now)'
  systemctl disable --now nginx
fi

echo '==> Docker Engine (from Docker'"'"'s own apt repository)'
if ! command -v docker >/dev/null; then
  apt-get update -y
  apt-get install -y ca-certificates curl
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    >/etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

echo '==> User "deploy" for GitHub Actions'
id deploy >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
# Being in the docker group is as powerful as root on this machine,
# so the matching private key must stay secret (it lives only in GitHub Secrets).
usermod -aG docker deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
# "restrict" turns off port forwarding, agent forwarding and terminals for this key.
sed 's/^/restrict /' "$deploy_pubkey_file" >/home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

echo '==> App folder /opt/portfolio'
install -d -m 750 -o deploy -g deploy /opt/portfolio
env_file=/opt/portfolio/.env
[[ -f $env_file ]] || install -m 640 -o deploy -g deploy /dev/null "$env_file"
set_env() {
  if grep -q "^$1=" "$env_file"; then
    sed -i "s|^$1=.*|$1=$2|" "$env_file"
  else
    printf '%s=%s\n' "$1" "$2" >>"$env_file"
  fi
}
set_env SITE_HOSTNAME "$site_hostname"
set_env SITE_ALIASES "$site_aliases"
set_env ACME_EMAIL "$acme_email"

# Re-running with a new hostname, aliases or email: apply them to the running site.
if [[ -f /opt/portfolio/compose.yaml ]] && grep -q '^PORTFOLIO_IMAGE=' "$env_file"; then
  echo '==> Applying the new settings to the running site'
  (cd /opt/portfolio && docker compose up --detach --wait)
fi

echo
echo 'Done. Add this to GitHub as the DEPLOY_HOST_KEY variable:'
echo
cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub
