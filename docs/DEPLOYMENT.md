# Deploying PMCAS to a server

This deploys the **Workbench** (the authenticated app: sign-in, imports, audits, findings, reports, client portal) behind HTTPS. The manual Next.js track has no authentication and is **not** deployed.

## What you need

- A Linux server (2 vCPU / 4 GB RAM is enough to start) with Docker and Docker Compose.
- A domain (for example `pmcas.example.com`) whose DNS A record points to the server. Optionally, a second name for the synthetic demo.
- Ports 80 and 443 open. PostgreSQL is not exposed.

## First deployment

```bash
git clone https://github.com/magedtahaaa/pmcas.git && cd pmcas
cp .env.example .env
```

Edit `.env` on the server:

| Variable | Value |
| --- | --- |
| `POSTGRES_PASSWORD` | long random value (`openssl rand -base64 32`) |
| `PMCAS_DOMAIN` | your domain, e.g. `pmcas.example.com` |
| `PMCAS_SETUP_TOKEN` | long random value; you type it once to create the first administrator |
| `PMCAS_DEMO_DOMAIN` | optional, e.g. `demo.pmcas.example.com` |

The `DATABASE_URL` line in `.env` is only for local development. The compose file builds its own.

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml logs -f workbench   # wait for "PMCAS workspace running at https://…"
```

Open `https://<PMCAS_DOMAIN>/sign-in`, choose **Create your workspace account**, and enter the setup code from `.env`. Only the first account can be created this way. After that, the code is no longer accepted.

To also run the synthetic demo (practice personas, no passwords, fake data only):

```bash
docker compose -f docker-compose.prod.yml --profile demo up -d
```

Anyone who can reach the demo address can sign in as a demo persona. Use it for presentations only, and stop it afterwards (`docker compose -f docker-compose.prod.yml stop demo`).

## How it is protected

- Caddy issues and renews the HTTPS certificate and forwards traffic to the app.
- The app trusts exactly one origin (`PMCAS_PUBLIC_ORIGIN`): other hosts and cross-origin writes are refused. HSTS is sent.
- Cookies are `Secure`, `HttpOnly` and `SameSite=Strict`. The app refuses to start with an https origin unless secure cookies are on.
- The first administrator requires the setup code. The app refuses to start a hosted workspace without a setup code or an administrator passcode.
- Gemini drafting stays off.

## Updating

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Migrations run automatically when the container starts.

## Backups

```bash
docker compose -f docker-compose.prod.yml exec -T postgres pg_dump -U pmcas_user -d pmcas -Fc > pmcas-$(date +%F).dump
```

Keep dumps off the server, and test a restore into a separate database before relying on them.

## Before real client data

The security review lists what is still open for public use: email verification and recovery, administrator MFA, shared rate limiting across instances, and an independent penetration test. A single-instance server with invited users and synthetic or consented data is the intended first step.
