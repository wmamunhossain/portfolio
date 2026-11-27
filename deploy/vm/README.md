# Simple alternative: one VM running Nginx

The quickest way to put the site online without Kubernetes. It's free on an Always Free VM. For the full production setup, see [DEPLOY.md](../../DEPLOY.md).

## 1. Create the VM and open the ports

1. **Compute → Instances → Create instance**: Ubuntu 24.04, shape `VM.Standard.A1.Flex` with 1 OCPU / 6 GB, a public subnet with a public IPv4, and your SSH key.
2. **Networking → Virtual cloud networks →** your VCN **→ Security Lists → Default Security List → Add Ingress Rules**: TCP ports `80` and `443` from `0.0.0.0/0`.

## 2. Set up Nginx (once)

From the project folder:

```powershell
scp -i $HOME\.ssh\oci_key deploy/vm/setup-vm.sh deploy/vm/nginx.conf ubuntu@YOUR_IP:~
```

```powershell
ssh -i $HOME\.ssh\oci_key ubuntu@YOUR_IP "sudo bash setup-vm.sh nginx.conf"
```

## 3. Deploy (every update)

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy\vm\deploy-to-vm.ps1 -Server YOUR_IP -User ubuntu -Key $HOME\.ssh\oci_key
```

Then open `http://YOUR_IP`. Use `-User opc` for Oracle Linux images.

## 4. HTTPS with your domain (optional)

Point an A record at the VM's IP. Then, on the VM, replace `example.com` with your domain and run:

```bash
sudo sed -i 's/server_name _;/server_name example.com www.example.com;/' /etc/nginx/conf.d/portfolio.conf
sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d example.com -d www.example.com
```
