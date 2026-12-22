# Maraki Gebeya — Architecture, Security & Deployment Guide

## 1. Runtime & Environment Note
This live AI Studio preview runs on **Node.js + Express + React 19 + TypeScript + Tailwind CSS v4** (port 3000) with real server-side `/api/v1/*` routes, persistent state, IndexedDB offline drafts, Service Worker PWA caching, SEO routes (`/sitemap.xml`, `/robots.txt`), and unit tests (`node:test`).

For conventional shared hosting deployment targets using PHP 8.2+ and MySQL 8+, the complete normalized SQL schema is included at `/database/maraki_gebeya_schema.sql`.

## 2. Required Integrations Marked "Configuration Required"
The following external providers require real merchant approval or API keys before going live:
- **Ethiopian SMS OTP Gateway**: Currently uses `LogSmsDriver` sandbox with SHA-256 hashed OTP codes and 5-attempt throttling.
- **Telebirr / CBE / Awash Live Payment APIs**: Manual payment-proof submission with unique reference checking and SHA-256 duplicate receipt detection is active. Entitlements activate only after explicit admin approval.
- **Social Media Auto-Publishing** (Telegram Bot, Facebook Graph, Instagram Content Publishing, TikTok, X): Manual share workflows are active for all channels. Automated posting requires OAuth tokens per provider.

## 3. Security Checklist Implemented
- Passwords hashed with Node `crypto.scryptSync` and random per-user salt (timing-safe comparison).
- HTTP-only, `SameSite=Lax` session cookies + double-submit `X-CSRF-Token` validation on authenticated mutations.
- Phone numbers masked by default (`+251 91 ••• ••78`) and revealed only on explicit click.
- Client-side + server-side input validation; CSV export escaping and identifier masking.
- Idempotency-Key deduplication on listing creation & offline sync + HTTP `409 Conflict` detection on stale edits.
- Server-side hourly view deduplication.
- Immutable `audit_logs` on payment proof reviews, verifications, listing status changes, reports, and risk flags.

## 4. Backup & Disaster Recovery Procedure
1. **Database / State**: Schedule daily encrypted backups (Admin Center includes one-click JSON Snapshot Export for immediate verification).
2. **Uploads**: Keep original unwatermarked uploads outside the public web root (`storage/private/originals/`).
3. **Restore Test**: Restore into a staging environment monthly and verify row counts, `audit_logs` continuity, and image paths.

## 5. PHP 8.2+ / MySQL 8+ Shared Hosting Checklist (Reference)
Required PHP extensions: `pdo_mysql`, `mbstring`, `intl`, `json`, `openssl`, `fileinfo`, `gd` or `imagick`, `curl`.
1. Import `/database/maraki_gebeya_schema.sql` into a MySQL 8+ (`utf8mb4_unicode_ci`) database.
2. Create the initial admin account via a one-time CLI setup script (never ship a hardcoded public admin password).
3. Configure cron for `jobs_queue` image watermarking & expiry reminder workers.
4. Enforce HTTPS, disable `display_errors` in production, and verify `storage/private/` is denied over HTTP.
