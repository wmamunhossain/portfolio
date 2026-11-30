# Production deployment on Oracle Cloud (OKE)

This is the full, production-style setup: the site runs on a managed Kubernetes cluster, and every push to `main` is tested, scanned, built and rolled out automatically. Do the steps in order once. After that, deploying means merging to `main`.

> **Not in use yet.** The site currently runs on a single VM with Docker and Caddy: see [DEPLOY.md](../DEPLOY.md). This guide is the next step up, and its workflow, `.github/workflows/deploy-oke.yml`, only runs when started by hand until you switch over (step 7).

## How it fits together

```mermaid
flowchart LR
  dev([git push / merge to main]) --> ci

  subgraph gh[GitHub Actions]
    ci[CI: format, lint, unit tests,<br/>build, Trivy scan, smoke test] --> pub[Build amd64 + arm64 image]
    pub --> dep[Deploy: kubectl apply -k<br/>wait for rollout, roll back on failure]
  end

  pub -->|push, tagged by commit SHA| ocir[(OCIR<br/>private registry)]
  dep -->|least-privilege RBAC| api

  subgraph oke[OKE cluster: 2 Ampere A1 nodes]
    api[Kubernetes API]
    lb[OCI Load Balancer<br/>10 Mbps, Always Free] --> envoy[Envoy Gateway<br/>TLS termination, HTTP to HTTPS]
    envoy -->|HTTPRoute| svc[Service] --> pods[portfolio pods<br/>2 to 4, autoscaled]
    cm[cert-manager] -. Let's Encrypt certificate .-> envoy
  end

  ocir -->|image pull secret| pods
  visitor([Visitor]) -->|HTTPS| lb
```

| Layer | What's used | Where it's defined |
| --- | --- | --- |
| App | Angular 22, static build | `src/` |
| Container | Nginx (non-root, read-only filesystem) | `Dockerfile`, `docker/nginx.conf` |
| Workload | Deployment, Service, autoscaler, disruption budget, routes | `k8s/base`, `k8s/overlays/production` |
| Ingress | Gateway API + Envoy Gateway (the successor to the retired ingress-nginx) | `platform/gateway.yaml` |
| TLS | cert-manager + Let's Encrypt, auto-renewing | `platform/cluster-issuers.yaml` |
| Security | Pod Security "restricted", namespace-scoped CI role, private registry | `platform/namespaces.yaml`, `platform/deployer-rbac.yaml` |
| CI/CD | GitHub Actions, Dependabot | `.github/` |

### Cost

Everything is sized to fit Oracle's [Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm) tier, and in compute it uses **the whole free Ampere allowance**:

| Resource | Always Free limit | This setup uses |
| --- | --- | --- |
| OKE control plane | Basic cluster: no charge (Enhanced: $0.10/hour) | 1 Basic cluster |
| Ampere A1 compute | **2 OCPU, 12 GB in total** (cut from 4 / 24 on June 15, 2026) | 2 nodes × 1 OCPU / 6 GB = **all of it** |
| Block storage | 200 GB in total, boot volumes included | 2 × 50 GB boot volumes |
| Flexible load balancer | 1, at 10 Mbps | 1 |
| VCNs (free-only accounts) | 2 | 1 |
| Outbound data | 10 TB / month | a tiny fraction |

Because the cluster takes all the free A1 capacity, **any other A1 instance in the tenancy (a VPS, for example) leaves no room for it**. Depending on the account, Oracle then either refuses to create the nodes or bills the extra. You have three options:

- Delete the other A1 instance.
- Recreate it on the `VM.Standard.E2.1.Micro` shape (2 free, separate from the A1 allowance).
- Keep one 1 OCPU / 6 GB instance and create the cluster with **1 node** instead of 2. Everything in this setup still fits on one node. You only lose redundancy: if that node restarts, the site is down for a few minutes.

Boot volumes count toward the 200 GB storage allowance too. Check **Storage → Boot volumes** for what your existing VMs use (the Console default is about 50 GB, but it's easy to pick 100 GB), and when you terminate a VM, tick **delete boot volume**.

Always Free resources only exist in your **home region**. Oracle may reclaim Always Free instances that sit idle (under 20% CPU, network and memory use for 7 days); upgrading the account to Pay As You Go keeps the free allowance and avoids that. After the first day, check **Billing → Cost analysis** to confirm you're at zero.

---

## 0. Tools on your PC

You already have the OCI CLI and Git. Install Helm and a current kubectl:

```powershell
winget install --id Helm.Helm -e
```

```powershell
winget install --id Kubernetes.kubectl -e
```

Open a new PowerShell window afterwards so the new tools are on your PATH.

## 1. Create the OKE cluster

1. If you have A1 VMs (a VPS) in this tenancy, make room first (**Compute → Instances → ⋯ → Terminate**, and tick "delete boot volume"). Two nodes need the entire free A1 allowance; to keep one 1 OCPU / 6 GB VM, use 1 node instead (see [Cost](#cost)).
2. Go to **Developer Services → Kubernetes Clusters (OKE) → Create cluster → Quick create**:
   - **Name:** `portfolio`
   - **Kubernetes API endpoint:** Public endpoint
   - **Node type:** Managed. **Worker nodes:** Private workers
   - **Shape:** `VM.Standard.A1.Flex`, **1 OCPU, 6 GB** memory
   - **Number of nodes:** 2 (or 1 if you kept another A1 VM)
   - **Boot volume:** leave the default size (about 50 GB)
   - **Cluster type:** Basic
3. Click **Create cluster** and wait about 10 minutes, until the cluster and node pool are **Active**.

If you get "Out of host capacity" for A1, retry later, or pick a different availability domain under the node pool's placement settings.

## 2. Connect kubectl to the cluster

On the cluster's page, click **Access Cluster → Local Access** and run the `oci ce cluster create-kubeconfig ...` command it shows. Then:

```powershell
kubectl get nodes
```

You should see 2 nodes with status `Ready`.

## 3. Create the image registry

1. Go to **Developer Services → Container Registry → Create repository**. Name it `portfolio`, keep it **Private**, and create it in the same compartment as the cluster.
2. Note two values from the registry page:
   - **Tenancy namespace:** a short random string, for example `axk2abcdefgh`
   - **Region key:** the registry host for your region, for example `sin.ocir.io` (Singapore), `bom.ocir.io` (Mumbai) or `hyd.ocir.io` (Hyderabad)

## 4. Create a least-privilege identity for CI/CD

The pipeline should never use your admin account. It gets its own user that can only push images and deploy this one app.

1. **Identity & Security → Domains → Default domain → Users → Create user.** Name it `portfolio-ci`.
2. **Groups → Create group** named `portfolio-deployers`, and add `portfolio-ci` to it.
3. **Identity & Security → Policies → Create policy** in your compartment, with these two statements (use your compartment's name):
   ```
   Allow group portfolio-deployers to use repos in compartment <your-compartment>
   Allow group portfolio-deployers to use clusters in compartment <your-compartment>
   ```
4. Open the `portfolio-ci` user and create its credentials:
   - **API keys → Add API key → Generate API key pair.** Download the private key, then click **Add**. Keep the **Configuration file preview** it shows, which has the user OCID, fingerprint, tenancy OCID and region.
   - **Auth tokens → Generate token.** Copy it straight away, because it's shown only once. It's the password for the registry.

Your registry username is `<tenancy-namespace>/portfolio-ci`.

## 5. Install the platform (once per cluster)

From the project folder:

```powershell
.\platform\install.ps1 -Domain portfolio.example.com -Email you@example.com -DeployerUserOcid ocid1.user.oc1..xxxx -Registry sin.ocir.io -RegistryUsername "axk2abcdefgh/portfolio-ci"
```

- `-Domain` is your site's hostname. If you don't own a domain yet, pass `-Domain auto` and the site gets a free `<ip>.sslip.io` hostname.
- `-DeployerUserOcid` is the `portfolio-ci` user's OCID from step 4.
- The script asks for the auth token at the end. It's used for the image pull secret and isn't saved anywhere else.

The script installs Envoy Gateway, cert-manager and metrics-server, creates the public Gateway and its OCI load balancer, and sets up CI permissions. It prints the **load balancer IP** and the final hostname. If you use your own domain, add a DNS **A record** for it pointing to that IP. cert-manager then gets the HTTPS certificate automatically, usually within a few minutes of DNS updating.

## 6. Connect GitHub

1. Create a repository on GitHub and push this project to it.
2. In **Settings → Secrets and variables → Actions**, add the following.

   **Variables** tab:
   | Name | Example |
   | --- | --- |
   | `OCIR_REGISTRY` | `sin.ocir.io` |
   | `OCIR_NAMESPACE` | `axk2abcdefgh` |
   | `SITE_HOSTNAME` | `portfolio.example.com` |

   **Secrets** tab:
   | Name | Value |
   | --- | --- |
   | `OCIR_USERNAME` | `axk2abcdefgh/portfolio-ci` |
   | `OCIR_AUTH_TOKEN` | the auth token from step 4 |
   | `OKE_CLUSTER_OCID` | the cluster's OCID, from its page |
   | `OCI_CLI_USER` | `portfolio-ci` user OCID |
   | `OCI_CLI_TENANCY` | tenancy OCID |
   | `OCI_CLI_FINGERPRINT` | API key fingerprint |
   | `OCI_CLI_KEY_CONTENT` | full contents of the downloaded private key `.pem` file |
   | `OCI_CLI_REGION` | e.g. `ap-singapore-1` |

3. **Settings → Environments → New environment** named `production`. Optionally add yourself as a **required reviewer**, so every deploy waits for your approval.
4. **Settings → Rules → Rulesets → New branch ruleset** for `main`: require a pull request, and require the status checks **Lint, test, build**, **Render Kubernetes manifests** and **Build and scan image**. Changes then reach production only through reviewed, passing pull requests.

## 7. First deploy

1. Put your hostname in [k8s/overlays/production/kustomization.yaml](../k8s/overlays/production/kustomization.yaml), replacing `portfolio.example.com`.
2. Move the `push: branches: [main]` trigger from `.github/workflows/deploy.yml` (the VM deploy) to `.github/workflows/deploy-oke.yml`.
3. Commit and push to `main`. The **Deploy to OKE** workflow then runs CI, pushes the image to OCIR and rolls it out.
4. Check it:
   ```powershell
   kubectl -n portfolio get pods,hpa
   ```
   ```powershell
   kubectl -n gateway get gateway,certificate
   ```
   Then open `https://<your hostname>`.

---

## Day-to-day operations

| Task | How |
| --- | --- |
| Release a change | Open a PR, let CI pass, merge to `main` |
| See what's running | `kubectl -n portfolio get deploy,pods,hpa` |
| Read logs | `kubectl -n portfolio logs -l app.kubernetes.io/name=portfolio --tail=50` |
| Roll back now | `kubectl -n portfolio rollout undo deployment/portfolio` (then revert the commit so the next deploy doesn't bring it back) |
| Certificate status | `kubectl -n gateway describe certificate` |
| Upgrade platform components | Bump the versions at the top of `platform/install.ps1`, read their release notes, re-run the script |

### Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Pods stuck in `ImagePullBackOff` | Missing or wrong `ocir-pull` secret. Re-run step 5 with `-Registry` and `-RegistryUsername` |
| Gateway has no address | The load balancer is still provisioning (wait 3 minutes), or your load balancer quota is used up by an old one |
| Certificate stays `False` | DNS doesn't point to the load balancer IP yet. Check `kubectl -n gateway get challenges` |
| Deploy job says `Forbidden` | The IAM policy from step 4 or the RBAC from step 5 is missing, or `DeployerUserOcid` was wrong |
| Deploy job fails at "Configure kubectl" | One of the `OCI_CLI_*` secrets is wrong, usually the private key content |

## Where to go next

These are the usual next steps in a real team, roughly in order of value:

1. **Infrastructure as code:** create the VCN, cluster, registry and IAM with Terraform instead of console clicks.
2. **GitOps:** let Argo CD or Flux pull from Git instead of CI pushing with kubectl.
3. **Observability:** add metrics, dashboards and alerts (OCI Monitoring, or Prometheus and Grafana).
4. **A reserved public IP** for the load balancer, so DNS survives the load balancer being recreated.
5. **Supply-chain hardening:** pin Actions by commit SHA, sign images with cosign, and verify signatures in the cluster.
