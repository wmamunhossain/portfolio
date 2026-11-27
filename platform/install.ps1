<#
.SYNOPSIS
  One-time platform setup for a fresh OKE cluster: namespaces, Envoy Gateway,
  cert-manager, metrics-server, the public Gateway, Let's Encrypt issuers,
  CI permissions and the image pull secret. Safe to re-run.

.EXAMPLE
  .\platform\install.ps1 -Domain portfolio.example.com -Email you@example.com `
      -DeployerUserOcid ocid1.user.oc1..aaaa... `
      -Registry sin.ocir.io -RegistryUsername "<namespace>/portfolio-ci"

  Use -Domain auto if you don't own a domain yet: the site gets <ip>.sslip.io.
#>
param(
  [Parameter(Mandatory = $true)] [string] $Domain,
  [Parameter(Mandatory = $true)] [string] $Email,
  [Parameter(Mandatory = $true)] [string] $DeployerUserOcid,
  [string] $Registry,
  [string] $RegistryUsername
)

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot

# Pinned versions. Bump deliberately, after reading the release notes.
$EnvoyGatewayVersion = 'v1.9.4'
$CertManagerVersion = 'v1.21.3'
$MetricsServerVersion = 'v0.8.0'

function Step([string] $name) { Write-Host "`n==> $name" -ForegroundColor Cyan }
function Check([string] $what) { if ($LASTEXITCODE -ne 0) { throw "$what failed (exit $LASTEXITCODE)" } }

function Apply-Template([string] $file, [hashtable] $values) {
  $text = Get-Content -Raw (Join-Path $here $file)
  foreach ($key in $values.Keys) { $text = $text.Replace("__${key}__", $values[$key]) }
  $text | kubectl apply -f -
  Check "kubectl apply $file"
}

foreach ($tool in 'kubectl', 'helm') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool is not installed. See DEPLOY.md, step 0." }
}
kubectl cluster-info | Out-Null; Check 'Connecting to the cluster (is your kubeconfig set up?)'

Step 'Namespaces'
kubectl apply -f (Join-Path $here 'namespaces.yaml'); Check 'namespaces'

Step "Envoy Gateway $EnvoyGatewayVersion (also installs the Gateway API CRDs)"
helm upgrade --install eg oci://docker.io/envoyproxy/gateway-helm --version $EnvoyGatewayVersion `
  --namespace envoy-gateway-system --create-namespace --wait --timeout 10m
Check 'Envoy Gateway install'

Step "cert-manager $CertManagerVersion"
helm repo add jetstack https://charts.jetstack.io --force-update | Out-Null; Check 'helm repo add'
helm upgrade --install cert-manager jetstack/cert-manager --version $CertManagerVersion `
  --namespace cert-manager --create-namespace -f (Join-Path $here 'cert-manager-values.yaml') --wait --timeout 10m
Check 'cert-manager install'

Step "metrics-server $MetricsServerVersion (needed by the autoscaler)"
kubectl apply -f "https://github.com/kubernetes-sigs/metrics-server/releases/download/$MetricsServerVersion/components.yaml"
Check 'metrics-server'

Step "Let's Encrypt issuers"
Apply-Template 'cluster-issuers.yaml' @{ EMAIL = $Email }

Step 'Public Gateway (creates the OCI load balancer)'
$hostname = if ($Domain -eq 'auto') { 'pending.invalid' } else { $Domain }
Apply-Template 'gateway.yaml' @{ DOMAIN = $hostname }

Write-Host 'Waiting for OCI to provision the load balancer (usually 1-3 minutes)...'
kubectl wait gateway/public -n gateway --for=condition=Programmed --timeout=10m; Check 'Waiting for the gateway'
$ip = kubectl get gateway public -n gateway -o jsonpath='{.status.addresses[0].value}'
Write-Host "Load balancer IP: $ip" -ForegroundColor Green

if ($Domain -eq 'auto') {
  $hostname = ($ip -replace '\.', '-') + '.sslip.io'
  Step "Switching the gateway to $hostname"
  Apply-Template 'gateway.yaml' @{ DOMAIN = $hostname }
}

Step 'CI/CD permissions'
Apply-Template 'deployer-rbac.yaml' @{ DEPLOYER_USER_OCID = $DeployerUserOcid }

if ($Registry -and $RegistryUsername) {
  Step "Image pull secret for $Registry"
  $token = Read-Host -AsSecureString "OCIR auth token for $RegistryUsername"
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($token))
  kubectl create secret docker-registry ocir-pull -n portfolio `
    --docker-server=$Registry --docker-username=$RegistryUsername --docker-password=$plain `
    --dry-run=client -o yaml | kubectl apply -f -
  Check 'pull secret'
  $plain = $null
} else {
  Write-Host "`nSkipped the image pull secret (no -Registry/-RegistryUsername). Create it later; see DEPLOY.md." -ForegroundColor Yellow
}

Write-Host "`nPlatform ready." -ForegroundColor Green
Write-Host "  Site hostname : $hostname"
if ($Domain -ne 'auto') { Write-Host "  DNS           : add an A record  $hostname -> $ip" }
Write-Host "  Next          : put '$hostname' in k8s/overlays/production/kustomization.yaml"
Write-Host "                  and in the GitHub variable SITE_HOSTNAME, then push to main."
