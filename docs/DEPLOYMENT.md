# Deployment

One server runs everything with Docker: a web server (Caddy, https certificate included), the API, PostgreSQL, and a short task that applies migrations and loads the lessons.

> **Before opening the site to the public**, finish "Before a public launch" at the end. Installing it on a private server for trials is a different matter.

## What you need
- A server with a public IPv4 address, for example Debian 12 or Ubuntu 24.04, 2 GB of memory or more, 20 GB of disk. These sizes are estimates: no load test was done.
- Docker Engine with the Compose plugin (tested with 29.10 and 5.8), `git` and [`age`](https://github.com/FiloSottile/age).
- A domain name with an A record pointing to the server. **No AAAA record**: the site listens on IPv4 only.
- Ports 80 and 443 open, SSH by key only, automatic security updates. No other port is needed: the database is not published.
- An account with an email provider, with SPF, DKIM and DMARC set on the domain.

## First installation

1. On **your own computer**, create the backup key and store the file in a safe place. The public key it prints goes to the server; the file does not.

   ```bash
   age-keygen -o atc-learning-backup.key
   ```

2. On the server, get the code and prepare the settings. Every value is explained in the file.

   ```bash
   git clone https://github.com/med-salem7/ATC-Learning.git /opt/atc-learning
   ```

   ```bash
   cd /opt/atc-learning/infra/production && cp .env.example .env && chmod 600 .env
   ```

3. Fill in `.env`, then save a copy in a password manager.
4. Start. The first build takes a few minutes.

   ```bash
   docker compose up -d --build --wait
   ```

5. Check from another computer (the script needs only `curl`):

   ```bash
   ./check.sh https://revision.example.org
   ```

6. Create an account with a real address: this tests what the script cannot, the delivery of emails.

## Settings
`infra/production/.env.example` lists what you choose. `compose.yml` and the images set the rest: `NODE_ENV`, `APP_ORIGIN` (from `DOMAIN`), `TRUST_PROXY_HOPS=1`, database addresses and `UPLOAD_DIR`. The API refuses to start with a missing, malformed or unsafe setting and names it, without showing its value.

| Secret | If lost | If stolen |
|---|---|---|
| `TOTP_ENCRYPTION_KEYS` | Every student is locked out of 2FA | Add a new key first (`k2:NEW,k1:OLD`). Existing secrets stay encrypted with the old key until each student enrols again |
| `HMAC_KEY` | Unused recovery codes stop working | Replace it; students create new recovery codes |
| Database passwords | Set new ones (below) | Same |
| Backup private key | Backups are unreadable | Create a new pair; protect or delete old backups |

To change a database password, run this, update `.env`, then `docker compose up -d --wait`:

```bash
docker compose exec postgres psql -U postgres -c '\password atc_app'
```

## Updating
Back up first, because migrations only go forward.

```bash
./backup.sh && git pull --ff-only && docker compose up -d --build --wait
```

The site is unavailable for some seconds. If the migration fails, the new API does not start; `docker compose logs migrate` says why.
To go back to a version with the same migrations: `git checkout <commit>` and start again. If the new version added a migration, also restore the backup made before the update.

Versions of Node, Caddy and PostgreSQL are fixed in `Dockerfile` and `compose.yml`. Raise them regularly for security updates. A new **major** version of PostgreSQL cannot read the old volume: back up, start with an empty volume, restore.

## Backups
`./backup.sh` writes one encrypted file with the database and the profile pictures into `/var/backups/atc-learning`, and deletes its own files older than 30 days. The server cannot read them back: only the private key can. Sessions and email links are left out.

Every night at 02:17, in `/etc/cron.d/atc-learning`:

```
17 2 * * * root /opt/atc-learning/infra/production/backup.sh >> /var/log/atc-learning-backup.log 2>&1
```

- **Copy the files to another place.** A backup on the same server does not survive the loss of the server.
- Backups do not contain `.env`. Without `TOTP_ENCRYPTION_KEYS`, nobody can log in after a restore.
- Deleted accounts remain in backups until those expire. The privacy notice must say so.

## Restoring
Bring the private key to the server for the time of the operation only.

```bash
./restore.sh /var/backups/atc-learning/atc-learning-20270101T021700Z.tar.age /root/atc-learning-backup.key
```

The script loads the whole backup into a new database before it stops the site. A wrong key or a damaged file changes nothing. The replaced database is kept under another name until you delete it. Afterwards:

- all students must log in again; their passwords, authenticators and recovery codes are those of the backup;
- **accounts deleted after the backup exist again**: delete them again.

On a **new server**: do the first installation with the saved `.env`, then restore. Practise this once a year.

## Everyday operation

| Need | Command, in `infra/production` |
|---|---|
| State | `docker compose ps -a` (`migrate` must show `Exited (0)`) |
| Logs | `docker compose logs api --since 1h` |
| Student without authenticator and recovery codes, after checking their identity | `docker compose exec api node dist/scripts/reset-2fa.js student@example.org` |
| Stop | `docker compose down`. **Never add `-v`**: it deletes the database |

Let an external monitor request `https://your-domain/api/v1/health/ready` every few minutes: it answers 200 only when the database answers.

## Without this Docker setup
Keep these rules: https with redirection from http; the same origin for the pages and `/api`; `infra/security-headers.json` on the pages; `index.html` for unknown paths outside `/assets`; `TRUST_PROXY_HOPS` equal to the real number of proxies; `infra/postgres/bootstrap.sh` for the two database roles, and TLS if the database is on another machine; migrations and lessons loaded with the migration account, which the API never receives.

## Before a public launch
- [ ] Lessons and quizzes reviewed by a qualified air traffic controller or instructor; Arabic texts reviewed
- [ ] Access model (public, or OACA students only) decided with the competent Tunisian authorities, see [GOVERNANCE.md](GOVERNANCE.md)
- [ ] Data-protection obligations (INPDP) checked: declaration, privacy notice, location of the server, retention of the security journal and backups
- [ ] Footer author or organisation
- [ ] Independent security review
- [ ] Real delivery of emails to several providers; test on real phones, in Firefox and Safari, and with a screen reader
- [ ] First backup copied elsewhere and restored once
