# Maraki Gebeya (ማራኪ ገበያ)

**Buy • Sell • Rent • Discover across Ethiopia — Zero Commission Marketplace**

Maraki Gebeya is a full-stack, mobile-first Ethiopian marketplace built with **React 19 + TypeScript + Tailwind CSS v4 + Express + Node 22**, designed for weak-network resilience (PWA + IndexedDB offline drafts), multilingual usage (Amharic default, English, Afaan Oromo, Tigrigna, Somali), physical books, merchants, multi-branch enterprises, and manual Ethiopian bank verification.

## Features
- **6 Core Verticals (47 Subcategories)**: Sales, Rentals, Services, Jobs, Logistics, and Physical Books (print editions only — digital/PDF/eBook listings blocked server-side).
- **Merchants & Organizations Directory**: Browse verified Ethiopian shops and multi-branch enterprises, and filter listings directly by seller.
- **Zero-Commission Ethiopian Billing**: 4-tier plans (Starter, Pro Seller, Merchant, Enterprise) with manual verification supporting Telebirr, CBE, Awash Bank, Dashen Bank, Bank of Abyssinia, Bank of Oromia, and other Ethiopian banks. Payment screenshots are validated by file signature (JPEG/PNG/WebP ≤ 2MB) and stored in a **private directory** outside `public/`/`dist/`.
- **Offline-First PWA**: Installable Web App Manifest with real PNG icons (`192`, `512`, `maskable 512`, `180` apple-touch-icon), hardened service worker (never caches `/api/` responses), IndexedDB offline drafts, and conflict detection (`409`).
- **Role-Based Access Control & Hardening**: `super_admin`, `admin`, `moderator`, `buyer`, `seller`, `property_owner`, `service_provider`, `logistics_operator`, `employer`, `merchant`, and `enterprise`. Uses `scrypt` password hashing, HTTP-only session cookies (`Secure; SameSite=None; Partitioned` over HTTPS), CSRF verification, sliding-window rate limiting, account lockout (5 failures → 15 min), password reset tokens, and forensic audit logs.
- **Dual Themes & SEO**: Merkato (orange) and Emerald (green) themes, SSR Open Graph meta tags, dynamic `sitemap.xml`, `robots.txt`, and JSON-LD structured data.

## Quick Start (Local / Development)
```bash
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:3000`.

### First-Run Admin Setup
- **Option A (Recommended for production)**: Set `ADMIN_INITIAL_EMAIL` and `ADMIN_INITIAL_PASSWORD` (min 10 characters) in `.env` before starting the server.
- **Option B (Interactive one-time claim)**: When `ADMIN_INITIAL_PASSWORD` is unset and no admin exists yet, open the Sign In dialog and click **Set up** on the "No admin account configured yet" banner. Once created, this route permanently locks itself.

## Production Database Setup (MySQL 8+ / MariaDB)
The repository preserves all **47 core SQL tables** in `database/maraki_gebeya_schema.sql` plus the production upgrade migration in `database/migrations/001_production_upgrade.sql` (adds `books` category, `listing_book_details`, all Ethiopian banks, lockout columns, `user_sessions`, `login_attempts`, `password_resets`, `payment_refunds`, `orders`, and forensic `audit_logs` columns).

```bash
# Configure MYSQL_* and STORAGE_DRIVER=mysql in .env
npm run migrate
npm run seed
npm run build
NODE_ENV=production node server.ts
```

> **Important honesty note**: The sandbox environment used to build this archive does not include a running `mysql`/`mysqld` server, so the `mysql2` connection pool, migration script, and seed script are wired and TypeScript-verified, while live MySQL execution happens once you point `.env` at your MySQL 8+/MariaDB server. When `STORAGE_DRIVER=mysql` is set and MySQL is unreachable, the server fails loudly at startup instead of silently falling back to JSON.

## Scripts
- `npm run dev` — Start Express + Vite dev server on port 3000
- `npm run build` — Build frontend bundle into `dist/`
- `npm start` — Run production server (`node server.ts`, native Node 22 TypeScript stripping)
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm run migrate` — Apply MySQL base schema and migrations
- `npm run seed` — Seed Ethiopian locations, categories, subcategories, plans, and settings
- `npm run test:unit` — Run marketplace domain unit tests
- `npx tsx scripts/test-security.ts` — Run live API & security regression tests against a running server

## Deployment Options
- **Cloud Run / VPS (Ubuntu + Nginx + PM2/systemd) / Render / Railway / cPanel Node.js Selector**: Supported directly (`npm run build && npm start` on `PORT=3000`). Always put HTTPS in front of Node.js.
- **PHP-Only Shared Hosting**: Cannot execute a Node.js/Express backend directly. Use a VPS, Cloud Run, or Node.js-enabled hosting.

## Payments & External Credentials
- **Payments are 100% manual verification ONLY** — automated Telebirr/CBE payment APIs are intentionally disabled. Users transfer via Telebirr or Ethiopian banks, submit the transaction reference and optional receipt screenshot (stored privately), and paid plans activate only after explicit admin approval.

Optional credentials for non-payment services (currently sandbox mode when blank):
- **MySQL 8+/MariaDB**: `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`
- **Ethiopian SMS OTP Gateway**: `ETHIO_SMS_ENDPOINT`, `ETHIO_SMS_API_KEY`
- **SMTP Email (Password Reset & Alerts)**: `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`

See `docs/ARCHITECTURE_AND_DEPLOYMENT.md` for backup procedures, reverse-proxy Nginx config, and operational checklist.
