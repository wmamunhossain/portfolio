#!/usr/bin/env bash
# One-time setup for an Oracle Cloud compute instance (Ubuntu or Oracle Linux).
# Installs Nginx, installs the site config and opens HTTP/HTTPS in the OS firewall.
#
# Usage on the VM:  sudo bash setup-vm.sh nginx.conf
set -euo pipefail

CONF="${1:-nginx.conf}"
if [[ ! -f "$CONF" ]]; then
  echo "Can't find $CONF. Pass the path to deploy/nginx.conf." >&2
  exit 1
fi

if command -v apt-get >/dev/null 2>&1; then
  echo "Ubuntu detected"
  apt-get update -y
  apt-get install -y nginx
  rm -f /etc/nginx/sites-enabled/default

  # Oracle's Ubuntu images ship iptables rules that reject everything except SSH.
  # Open 80 and 443 above the final REJECT rule and save them across reboots.
  for port in 80 443; do
    if ! iptables -C INPUT -m state --state NEW -p tcp --dport "$port" -j ACCEPT 2>/dev/null; then
      iptables -I INPUT 6 -m state --state NEW -p tcp --dport "$port" -j ACCEPT
    fi
  done
  if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save
  fi
elif command -v dnf >/dev/null 2>&1; then
  echo "Oracle Linux detected"
  dnf install -y nginx
  firewall-cmd --permanent --add-service=http --add-service=https
  firewall-cmd --reload
else
  echo "Unsupported OS: this script handles Ubuntu (apt) and Oracle Linux (dnf)." >&2
  exit 1
fi

install -m 644 "$CONF" /etc/nginx/conf.d/portfolio.conf
mkdir -p /usr/share/nginx/html

# Oracle Linux runs SELinux: make sure Nginx may read the web root.
if command -v restorecon >/dev/null 2>&1; then
  restorecon -R /usr/share/nginx/html
fi

nginx -t
systemctl enable --now nginx
systemctl reload nginx
echo "Nginx is ready. Upload the site with deploy/deploy-to-vm.ps1 from your PC."
