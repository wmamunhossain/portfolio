# Deployment: Docker on an Oracle Cloud VM

The site runs as a container on one Always Free Ampere VM, with Caddy in front for automatic HTTPS. Every push to `main` is tested, scanned, built into an image and rolled out by GitHub Actions, with an automatic rollback if the new version isn't healthy. Do the steps below once. After that, deploying means merging to `main`.

> Ready for Kubernetes later? [docs/deploy-oke.md](docs/deploy-oke.md) is the full setup on Oracle's managed Kubernetes (OKE). The manifests for it in `k8s/` and `platform/` are kept up to date by CI.

## How it fits together

```mermaid
flowchart LR
  dev([git push / merge to main]) --> ci

  subgraph gh[GitHub Actions]
    ci[CI: format, lint, unit tests,<br/>build, Trivy scan, smoke test] --> pub[Build amd64 + arm64 image]
    pub --> dep[Deploy over SSH:<br/>pull, start, health check,<br/>roll back on failure]
  end

  pub -->|push, tagged by commit SHA| ghcr[(GitHub Container Registry<br/>private)]

  subgraph vm[Oracle VM: Ubuntu on Ampere A1]
    caddy[Caddy<br/>HTTPS certificate, HTTP to HTTPS] --> web[portfolio container<br/>Nginx, non-root, read-only]
  end

  dep -->|ssh as the deploy user| vm
  ghcr -->|docker pull| web
  visitor([Visitor]) -->|HTTPS| caddy
```

| Layer | What's used | Where it's defined |
| --- | --- | --- |
| App | Angular 22, static build | `src/` |
| Container | Nginx (non-root, read-only filesystem) | `Dockerfile`, `docker/nginx.conf` |
| Front door | Caddy: Let's Encrypt certificates, HTTP to HTTPS | `deploy/vm/Caddyfile` |
| Runtime | Docker Compose, with health checks and log rotation | `deploy/vm/compose.yaml` |
| Server setup | Docker, OS firewall, restricted `deploy` user | `deploy/vm/setup-vm.sh` |
| Release | Pull by digest, start, health check, rollback | `deploy/vm/deploy.sh` |
| CI/CD | GitHub Actions, GHCR, Dependabot | `.github/` |

### Cost

The VM (1 OCPU, 6 GB, Ampere A1) and its boot volume fit in Oracle's [Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm) tier, which allows 2 OCPU / 12 GB of A1 and 200 GB of block storage in total. Always Free resources only exist in your **home region**.

On GitHub, each deploy uses some Actions minutes and stores a new image version in GitHub Packages, which count toward your plan's free allowance. If you get close to the storage limit, delete old versions under **your profile → Packages → portfolio**.

---

## 1. Prepare the VM (once)

You need the VM's **public IP**, the **SSH private key** you log in with (the key file you downloaded when you created the VM), and user `ubuntu`.

The VCN's security list must allow **TCP 80 and 443 from `0.0.0.0/0`**: **Networking → Virtual cloud networks →** your VCN **→ Security Lists → Default Security List → Add Ingress Rules**.

**a. Create a key for GitHub Actions.** On your PC:

```powershell
ssh-keygen -t ed25519 -C github-actions-deploy -f $HOME\.ssh\portfolio_deploy
```

Press Enter twice when it asks for a passphrase, because the pipeline can't type one. This makes two files: `portfolio_deploy`, the private key, which goes into GitHub; and `portfolio_deploy.pub`, the public key, which goes on the VM.

**b. Pick the site's hostname.**

- **Your own domain:** add DNS **A records** for the domain and for `www`, both pointing to the VM's IP. On Cloudflare, either proxy status works:
  - **DNS only** (grey cloud): visitors connect straight to Caddy.
  - **Proxied** (orange cloud): visitors connect to Cloudflare, which connects to Caddy. Set **SSL/TLS → encryption mode** to **Full (strict)** once the site loads, and leave **Always Use HTTPS** off: Caddy already redirects to HTTPS, and Let's Encrypt checks the domain over plain HTTP.
- **Test page (optional):** add one more A record named `test`. Caddy then serves `deploy/vm/test-site/` at `test.<hostname>`, separate from the portfolio. It needs no other setup.
- **No domain yet:** use the free `<ip-with-dashes>.sslip.io` name. For example, `203-0-113-10.sslip.io` points to `203.0.113.10`, with no setup.

**c. Run the setup.** From the project folder, replace `<vm-key>`, `<vm-ip>`, `<hostname>` and `<email>`. After the key file you can list other names that should redirect to `<hostname>`, such as `www.<hostname>` or the sslip.io name you used before:

```powershell
scp -i <vm-key> deploy\vm\setup-vm.sh $HOME\.ssh\portfolio_deploy.pub ubuntu@<vm-ip>:~
```

```powershell
ssh -i <vm-key> ubuntu@<vm-ip> "sudo bash setup-vm.sh <hostname> <email> portfolio_deploy.pub [alias ...]"
```

For example, `... setup-vm.sh example.com you@example.com portfolio_deploy.pub www.example.com 203-0-113-10.sslip.io` serves the site at `example.com` and redirects the other two names there.

The script installs Docker, and opens ports 80 and 443 in the VM's own firewall: Oracle's Ubuntu images block them even when the security list allows them. It also creates the `deploy` user that GitHub Actions logs in as, and writes `/opt/portfolio/.env`. Let's Encrypt uses the email address for certificate expiry notices.

At the end it prints a line starting with `ssh-ed25519`. Copy it for the next step.

## 2. Connect GitHub

In the repository, go to **Settings → Secrets and variables → Actions**.

**Variables** tab:

| Name | Value |
| --- | --- |
| `DEPLOY_HOST` | the VM's public IP |
| `DEPLOY_HOST_KEY` | the `ssh-ed25519 ...` line the setup printed |
| `SITE_HOSTNAME` | the hostname from step 1b |

**Secrets** tab:

| Name | Value |
| --- | --- |
| `DEPLOY_SSH_KEY` | the full contents of `portfolio_deploy` (the file without `.pub`), including the `BEGIN` and `END` lines |

To copy the private key without opening it, run this, then paste into the secret's value box:

```powershell
Get-Content $HOME\.ssh\portfolio_deploy -Raw | Set-Clipboard
```

The image registry needs no settings. The workflow logs in to GHCR with its own short-lived token.

Optional, but what teams do:

- **Settings → Environments → New environment** named `production`. Add yourself as a **required reviewer**, so every deploy waits for your approval.
- **Settings → Rules → Rulesets → New branch ruleset** for `main`: require a pull request, and require the status checks **Lint, test, build**, **Build and scan image** and **Check VM deployment files**.

## 3. First deploy

1. Go to **Actions → Deploy → Run workflow**, or push to `main`.
2. Wait for all jobs to turn green, about 10 minutes the first time.
3. Open `https://<your hostname>`. The very first visit can take up to a minute while Caddy gets the certificate.

To look at it on the VM:

```powershell
ssh -i <vm-key> ubuntu@<vm-ip> "sudo docker compose -f /opt/portfolio/compose.yaml ps"
```

---

## Day-to-day operations

Run these on the VM, after `ssh -i <vm-key> ubuntu@<vm-ip>`:

| Task | How |
| --- | --- |
| Release a change | Open a PR, let CI pass, merge to `main` |
| See what's running | `sudo docker compose -f /opt/portfolio/compose.yaml ps` |
| Read logs | `sudo docker compose -f /opt/portfolio/compose.yaml logs --tail 50 web caddy` |
| Roll back | In GitHub: **Actions → Deploy →** the last good run **→ Re-run jobs → Deploy to VM**. It redeploys that run's exact image. Then revert the bad commit, so the next deploy doesn't bring it back. |
| Change the test page | Edit `deploy/vm/test-site/index.html`, open a PR and merge. The deploy copies it to the VM. |
| Change the hostname | Run step 1c again with the new hostname, and the old one as an alias so links to it keep working. Then update `SITE_HOSTNAME` in GitHub. |
| OS security updates | Ubuntu installs them automatically. Restart now and then with `sudo reboot`. The containers start again by themselves. |

### Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Deploy fails with `Host key verification failed` | `DEPLOY_HOST_KEY` is wrong or missing, or the VM was recreated. Run step 1c again and copy the new line. |
| Deploy fails with `Permission denied (publickey)` | `DEPLOY_SSH_KEY` isn't the complete private key, or setup was given a different `.pub` file |
| Deploy fails pulling the image with `unauthorized` | The package isn't linked to the repository: **Packages → portfolio → Package settings → Manage Actions access**, add this repository with Read access |
| Deploy passes but the site doesn't load | DNS doesn't point to the VM yet, or ports 80/443 are closed in the security list. Check `logs caddy` for certificate errors. |
| Cloudflare error 525 or 526 | Cloudflare reached the VM, but Caddy has no valid certificate for that name. Check that the name is the hostname or an alias in `/opt/portfolio/.env`, and look in `logs caddy`. If **Always Use HTTPS** is on in Cloudflare, Let's Encrypt can't check the domain: turn it off. |
| `The new version didn't become healthy` | The new image fails its health check. The script already rolled back. Read the logs it printed. |

## Where to go next

These are the usual next steps in a real team, roughly in order of value:

1. **Uptime monitoring:** a free external checker that calls `https://<hostname>/healthz` every few minutes and alerts you.
2. **Infrastructure as code:** create the VM, network and security rules with Terraform instead of console clicks.
3. **Kubernetes:** move to OKE with [docs/deploy-oke.md](docs/deploy-oke.md), or run k3s on this VM.
4. **Supply-chain hardening:** pin Actions by commit SHA, sign images with cosign, and verify the signature before deploying.
