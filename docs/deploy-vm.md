# Deploy the backend on a VM

The whole backend (Postgres, Redis, Kafka, five services) runs on one Linux VM with Docker.
Caddy is the public entry point: `https://<SITE_ADDRESS>` serves the dispatcher web app
(ADMIN, DISPATCHER) and `https://<SITE_ADDRESS>/api` the API, so the same address is the
server for the mobile app. Caddy gets and renews a Let's Encrypt certificate by itself and
redirects plain HTTP (including the bare IP) to the HTTPS site. Without a domain, use
`<ip-with-dashes>.sslip.io`, e.g. `161-118-194-240.sslip.io`. The gateway's port 8080 is
bound to the VM's localhost only (`GATEWAY_PORT` in `.env`); reach it over an SSH tunnel.

## 1. VM prerequisites

- Ubuntu 22.04/24.04, x86-64 or ARM64, at least 4 GB RAM (8 GB+ recommended; the build
  runs Maven inside Docker) and 2 GB of swap.
- Ingress for TCP 80 and 443 open in the cloud firewall (Oracle Cloud: VCN security list) and in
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
SITE_ADDRESS=161-118-194-240.sslip.io
GATEWAY_PORT=127.0.0.1:8080
EOF
chmod 600 .env
```

`.env` is git-ignored. Changing `JWT_SECRET` logs every user out. `SERVICE_JWT_SECRET` signs
only the tokens the services send each other; keep it different from `JWT_SECRET`.

## 3. Start

```bash
docker compose -f docker-compose.yml -f docker-compose.vm.yml --profile app up -d --build
docker compose ps        # wait until every service is healthy (a few minutes)
curl -s http://localhost:8080/q/health | head
curl -sI https://$(grep ^SITE_ADDRESS .env | cut -d= -f2)/ | head -1
```

Demo accounts are seeded on first start (`admin`, `dispatcher`, `driver`, `customer`).
Change their passwords before sharing the address.

## 4. Update to a new version

```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.vm.yml --profile app up -d --build
docker restart logistics-caddy   # only if docker/caddy/Caddyfile changed
```

The Caddyfile is a single-file bind mount, so a `git pull` that replaces it is only seen
after the container restarts.

## 5. Gateway and admin UIs (Kafka UI, Mailpit)

The gateway (8080), Kafka UI (8090) and Mailpit (8025) listen on the VM's localhost only.
Reach them through an SSH tunnel:

```bash
ssh -L 8080:localhost:8080 -L 8090:localhost:8090 -L 8025:localhost:8025 <user>@<VM_IP>
```
