<#
  Builds the app and uploads it to an Oracle Cloud compute instance running Nginx.
  Run deploy/vm/setup-vm.sh on the VM once before the first deploy (see deploy/vm/README.md).

  Example:
    .\deploy\vm\deploy-to-vm.ps1 -Server 140.238.10.20 -User ubuntu -Key $HOME\.ssh\oci_key
  Use -User opc for Oracle Linux images.
#>
param(
  [Parameter(Mandatory = $true)] [string] $Server,
  [string] $User = 'ubuntu',
  [string] $Key = "$HOME\.ssh\id_rsa"
)

$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path "$PSScriptRoot\..\..")

Write-Host 'Building...'
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }

$target = "$User@$Server"
$dist = 'dist/portfolio/browser'

Write-Host "Uploading to $target..."
ssh -i $Key $target 'rm -rf ~/portfolio-upload'
if ($LASTEXITCODE -ne 0) { throw 'Could not connect over SSH.' }
scp -i $Key -r $dist "${target}:~/portfolio-upload"
if ($LASTEXITCODE -ne 0) { throw 'Upload failed.' }

# cp (not mv) so files pick up the web root's SELinux label on Oracle Linux.
$publish = 'sudo find /usr/share/nginx/html -mindepth 1 -delete && ' +
           'sudo cp -r ~/portfolio-upload/. /usr/share/nginx/html/ && ' +
           '(command -v restorecon >/dev/null && sudo restorecon -R /usr/share/nginx/html || true) && ' +
           'sudo nginx -t && sudo systemctl reload nginx'
ssh -i $Key $target $publish
if ($LASTEXITCODE -ne 0) { throw 'Publishing on the server failed.' }

Write-Host "Deployed. Open http://$Server"
