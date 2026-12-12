# Deploy the backend on a VM

The whole backend (Postgres, Redis, Kafka, five services) runs on one Linux VM with Docker.
Two ports are reachable from the internet: the dispatcher web app on port 80
(`http://<VM_IP>`, ADMIN and DISPATCHER) and the API gateway on 8080 (`http://<VM_IP>:8080`,
used by the mobile app and the desktop app). The web app reaches the API through its own
nginx (`/api` is proxied), so it needs no server URL.

## 1. VM prerequisites

- Ubuntu 22.04/24.04, x86-64 or ARM64, at least 4 GB RAM (8 GB+ recommended; the build
  runs Maven inside Docker) and 2 GB of swap.
- Ingress for TCP 80 and 8080 open in the cloud firewall (Oracle Cloud: VCN security list) and in
  the VM firewall (`iptables`/`ufw`).
- Docker Engine with the compose plugin:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"   # log out and back in
```

## 2. Get the code and write `.env`

```bash
git clone https://github.com/ngkmsn/PRJ3_LogisticPlatform.git && cd PRJ3_LogisticPlatform
cat > .env <<EOF
JWT_SECRET=$(openssl rand -hex 32)
SERVICE_JWT_SECRET=$(openssl rand -hex 32)
POSTGRES_PASSWORD=$(openssl rand -hex 16)
POSTGRES_PORT=127.0.0.1:5432
REDIS_PORT=127.0.0.1:6379
KAFKA_PORT=127.0.0.1:9092
KAFKA_UI_PORT=127.0.0.1:8090
MAILPIT_SMTP_PORT=127.0.0.1:1025
MAILPIT_UI_PORT=127.0.0.1:8025
EOF
chmod 600 .env
```

`.env` is git-ignored. Changing `JWT_SECRET` logs every user out.

## 3. Start

```bash
docker compose -f docker-compose.yml -f docker-compose.vm.yml --profile app up -d --build
docker compose ps        # wait until every service is healthy (a few minutes)
curl -s http://localhost:8080/q/health | head
```

Demo accounts are seeded on first start (`admin`, `dispatcher`, `driver`, `customer`).
Change their passwords before sharing the address.

## 4. Update to a new version

```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.vm.yml --profile app up -d --build
```

## 5. Admin UIs (Kafka UI, Mailpit)

They listen on the VM's localhost only. Reach them through an SSH tunnel:

```bash
ssh -L 8090:localhost:8090 -L 8025:localhost:8025 <user>@<VM_IP>
```
