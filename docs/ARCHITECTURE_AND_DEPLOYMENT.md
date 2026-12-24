# Maraki Gebeya — Architecture & Deployment Guide

## 1. Runtime Architecture
- **Frontend**: React 19 SPA + TypeScript + Tailwind CSS v4 (built via Vite into `dist/`).
- **Backend**: Express + TypeScript (`server.ts`, executed directly in production by Node 22 via `node server.ts` with explicit `.ts` relative import extensions).
- **Database Layer**:
  - `server/db/mysql.ts` provides a real `mysql2/promise` connection pool with prepared statements, transactions (`withTransaction`), health checks (`checkMySqlHealth`), and optional TLS (`MYSQL_SSL=true`).
  - `database/maraki_gebeya_schema.sql` preserves all **47 original tables**.
  - `database/migrations/001_production_upgrade.sql` upgrades enums/tables for Physical Books (`books`, `listing_book_details`), all 7 Ethiopian payment methods, login lockout, `user_sessions`, `login_attempts`, `password_resets`, `payment_refunds`, `orders`, and forensic `audit_logs` columns.
  - `STORAGE_DRIVER=json_dev` is strictly for local sandbox/development previews when no MySQL server is attached. In production, set `STORAGE_DRIVER=mysql`.
- **Private Uploads**: Payment receipt screenshots are validated by real file signature (magic bytes: JPEG/PNG/WebP ≤ 2MB) and written into `PRIVATE_STORAGE_DIR` (defaults to `.private_uploads/`, strictly outside `public/` and `dist/`). Only authenticated administrators can stream them via `GET /api/v1/admin/payment-proofs/:id/screenshot`.

## 2. Security & RBAC Model
| Role | Capabilities |
|---|---|
| `super_admin` | Full system access, admin role assignment, backups, payments, moderation |
| `admin` | Payment approval/refund, receipt review, backup export, user list, locations |
| `moderator` | Listing reports, verifications, support tickets, listing moderation |
| `enterprise` / `merchant` | Multi-branch management, SKU inventory, boosted listings |
| `seller` / `property_owner` / `service_provider` / `employer` / `logistics_operator` | Manage own listings, applications, replies, manual payment proofs |
| `buyer` | Browse, search, wishlist, message, order requests, report listings |

Security controls enforced server-side:
- Public registration strictly blocks `super_admin`, `admin`, and `moderator` (`403 ROLE_FORBIDDEN`).
- Passwords hashed with Node `crypto.scryptSync` + per-user random salt + constant-time `timingSafeEqual`.
- HTTP-only session cookies (`Secure; SameSite=None; Partitioned` over HTTPS; `SameSite=Lax` on plain `http://127.0.0.1` only).
- CSRF check on all cookie-authenticated mutating routes (`X-CSRF-Token` or same-host `Origin` + `X-Requested-With: fetch`).
- Sliding-window rate limiting on login, registration, OTP, password reset, and uploads.
- Account lockout for 15 minutes after 5 consecutive failed sign-ins (`423 ACCOUNT_LOCKED`).
- All `/api/v1/admin/*` endpoints (including `/backup`) require authentication, role checks, and write forensic entries to `audit_logs`.

## 3. Payment System (100% Manual Verification Only)
All payments are **strictly manual verification only**. Automated bank or Telebirr API integrations are intentionally disabled (`paymentMode: "manual_only"`).

Supported manual transfer methods:
- Telebirr (`telebirr`)
- Commercial Bank of Ethiopia (`cbe`)
- Awash Bank (`awash`)
- Dashen Bank (`dashen`)
- Bank of Abyssinia (`abyssinia`)
- Bank of Oromia (`oromia`)
- Other Ethiopian Bank / EthSwitch / RTGS (`bank_transfer`)

Paid plans are **never** activated solely by uploading a screenshot. Every submission stays `pending` until an authorized administrator approves, rejects, or refunds it.

## 4. Deployment Procedures

### A. Cloud Run
1. Build command: `npm run build`
2. Start command: `node server.ts`
3. Port: `3000` (injected `PORT` env var supported).
4. Configure environment secrets (`STORAGE_DRIVER=mysql`, `MYSQL_*`, `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD`, `PRIVATE_STORAGE_DIR` pointing to a persistent volume or object storage adapter).

### B. Ubuntu VPS (Nginx + HTTPS + PM2)
```bash
npm ci
npm run build
npm run migrate
npm run seed
pm2 start "NODE_ENV=production node server.ts" --name maraki-gebeya
```
Nginx reverse proxy snippet:
```nginx
server {
  listen 443 ssl http2;
  server_name your-domain.et;
  client_max_body_size 10M;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```
Use Let's Encrypt (`certbot --nginx`) for HTTPS.

### C. cPanel Node.js Hosting vs PHP-Only Hosting
- **cPanel with Node.js Selector**: Supported (startup file: `server.ts`, Node 22+, build `dist/` before deploying).
- **PHP-Only shared hosting**: Not supported directly because this project runs Express/Node.js.

## 5. Backup & Recovery
- **MySQL daily backup**:
  ```bash
  mysqldump --single-transaction --routines --triggers -u "$MYSQL_USER" -p "$MYSQL_DATABASE" | gzip > "backup-$(date +%F).sql.gz"
  ```
- **Private receipt screenshots**: Back up `PRIVATE_STORAGE_DIR` on the same schedule with restricted permissions (`chmod 700`).
- **Admin JSON snapshot**: Authenticated admins only via `GET /api/v1/admin/backup` (`Cache-Control: no-store`).

## 6. Post-Deployment Checklist
1. Confirm `GET /api/v1/health` returns `status: "ok"` and `mysql.connected: true`.
2. Confirm `GET /api/v1/admin/backup` returns `401` when logged out.
3. Confirm `ADMIN_INITIAL_EMAIL` logs in and `adminSetupRequired` is `false`.
4. Confirm HTTPS, `manifest.json`, service worker (`/sw.js`), `robots.txt`, and `sitemap.xml` all load cleanly.
5. Schedule nightly MySQL + `PRIVATE_STORAGE_DIR` backups and test restore into a staging database.
