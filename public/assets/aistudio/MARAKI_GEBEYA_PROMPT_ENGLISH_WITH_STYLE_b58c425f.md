# MARAKI GEBEYA
## FINAL MASTER DEVELOPMENT PROMPT — ENGLISH (HARDENED EDITION)

**Tagline:** Buy • Sell • Rent • Discover  
**Project type:** Ethiopia-focused multi-vendor, multi-category marketplace and classifieds platform.

## 1. Role and Mission
Act as a senior software architect, PHP/MySQL engineer, UI/UX designer, cybersecurity specialist, QA engineer, and marketplace product consultant. Deliver a genuinely working application with complete source code, SQL database, hosting-ready files, and installation documentation—not merely a prompt, mockup, or static UI.

## 2. Product Vision
Build Maraki Gebeya, a simple, trusted Ethiopian marketplace connecting buyers, sellers, landlords, tenants, service providers, job seekers, employers, merchants, logistics operators, and organizations. Take broad product inspiration from familiar marketplace concepts such as Engocha, Jiji Ethiopia, and Zemen Gebeya, but create original branding, code, assets, and interface. Never copy third-party branding, proprietary code, images, or exact UI.

## 3. Technology Foundation
- Backend: PHP 8.2+ using a clean, maintainable OOP/MVC architecture.
- Database: MySQL 8+, InnoDB, foreign keys, indexes, utf8mb4.
- Frontend: HTML5, CSS3, Vanilla JavaScript, Fetch API.
- API: documented, versioned REST API with JSON responses.
- PWA: Web App Manifest, Service Worker, IndexedDB, installable experience.
- Do not use WordPress, XAMPP as a production deployment target, Laravel, React, Vue, Angular, Bootstrap, or jQuery.
- Support conventional PHP/MySQL shared hosting first, with an architecture that can scale to VPS/cloud hosting.

## 4. Localization, Accessibility, and Ethiopian Context
- Amharic is the default language; support English, Afaan Oromo, Tigrigna, and Somali.
- Provide a clear language switcher and translation files; avoid hard-coded UI strings.
- Model Ethiopian regions, cities, sub-cities, and local areas in an editable location hierarchy.
- Use ETB by default and support Ethiopian phone-number formatting and local date/time conventions.
- Provide accessible labels, keyboard navigation, readable contrast, and responsive layouts.

## 5. Marketplace Modules
1. Sales: new/used goods, electronics, home items, vehicles, fashion, and more.
2. Rentals: homes, commercial spaces, vehicles, equipment, and other rentable assets.
3. Services: professionals, repairs, education, design, and other services.
4. Jobs: job posts, employer profiles, applications, and CV/resume workflows.
5. Freight & Logistics: shipment requests, vehicles, routes, and service providers.
6. Merchants: business profiles, product catalogs, and branches.
7. Organizations/Enterprises: organization pages, teams, and multi-branch management.

## 6. User Roles and Dashboards
Support Buyer/Seeker, Seller/Landlord, Service Provider, Freight/Logistics Operator, Employer/Recruiter, Merchant, Organization, and Admin/Moderator. Each role must have its own dashboard, navigation, permissions, and permitted workflows. Enterprise accounts must support owner, manager, staff, and read-only roles with scoped permissions.

## 7. Authentication and Verification
- Support phone OTP and email/password authentication.
- Enforce OTP expiry, resend limits, rate limiting, and secure recovery flows.
- Verification tiers: phone verified, identity document reviewed, and business license/TIN reviewed.
- Admins review submitted documents. Store sensitive documents privately and restrict access by role.
- Clearly distinguish verified claims from unverified profile information.

## 8. Three-Step Listing Composer
Create a fast, mobile-first listing flow:
1. Choose category and listing type.
2. Enter title, price, description, condition, location, category attributes, and photos.
3. Preview, confirm, and publish.
Use category-specific dynamic fields. Support drafts, image resizing, safe upload validation, and clear validation errors.

## 9. Search and Discovery
- Fast keyword search and filters for category, price, location, date, condition, verified seller, and relevant category attributes.
- Saved searches, favorites, related listings, and alerts for new matching results.
- Use MySQL FULLTEXT or an appropriate search layer, with a path to scale.
- Use pagination and avoid loading large result sets at once.

## 10. Communication and Leads
- Click-to-reveal phone numbers, WhatsApp/Telegram deep links, SMS fallback, and lightweight internal messaging.
- Respect user privacy and consent; protect contact endpoints against scraping and spam.
- Record leads, contact events, response status, and user reports with appropriate access controls.

## 11. Zero-Commission Business Model
Buyers and sellers arrange goods transactions directly outside the platform. Maraki Gebeya does not deduct a transaction commission and does not provide buyer-to-seller escrow or settlement. Platform revenue comes from subscriptions, promoted listings, featured placement, and merchant/enterprise packages.

## 12. Platform Billing and Payment Management
- Design payment integration interfaces for Telebirr, bank transfer, and other approved methods for platform subscriptions and boosts only.
- If a live payment API is unavailable, provide manual payment-proof submission and admin review.
- Enable live payments only after valid provider credentials, merchant approval, callback verification, and end-to-end testing.
- Track plans, entitlements, billing periods, receipts, adjustments/refunds, and audit logs.
- Never claim a payment gateway is live when credentials or provider approval are missing.

## 13. Social Media Publishing Hub
Provide a controlled sharing/publishing hub for Telegram, Facebook, Instagram, TikTok, X, and WhatsApp. For each provider, verify official API availability, OAuth permissions, account type requirements, rate limits, and platform policies. Where automated publishing is not permitted or configured, provide a manual share workflow. Protect tokens and record publishing status/errors. Never promise unsupported automation.

## 14. Listing Lifecycle and Metrics
Track creation/update/expiry dates, views, contact leads, and listing status. Support expiry reminders, renewal, relisting, and sold/rented/closed states. Count views server-side with deduplication and bot protection; do not trust client-side counters or offline-supplied view totals.

## 15. Reviews and Reputation
Provide ratings, reviews, replies, reporting, moderation, and dispute workflows. Define eligibility clearly to reduce fake reviews. Keep moderation actions auditable.

## 16. Fraud Prevention and Trust Center
Detect suspicious duplicate listings, spam, malicious links, unusual pricing patterns, and suspicious account activity. Provide report/block/suspend/appeal workflows, moderation queues, and admin audit trails. Use risk signals as review aids, not as unsupported accusations.

## 17. Notifications
Support in-app notifications and optional email, SMS, and push providers. Include user preferences, delivery status, retry handling, and notification logs. Do not send marketing messages without the required consent.

## 18. Admin Control Center
Provide comprehensive controls for users, roles, listings, categories, locations, verifications, subscriptions, payment proofs, reports, reviews, content, and settings. Include granular permissions, mandatory strong authentication for privileged users, session controls, and immutable audit events where practical. Admins can approve, reject, edit, remove, suspend, and restore within documented policy.

## 19. Analytics and Reporting
Report user growth, active listings, views, leads, subscription revenue, boosts, category trends, regional demand, and moderation activity. Filter by date, region, category, and role. Support CSV export while masking personal data where appropriate.

## 20. Enterprise, Branches, and Inventory
Support multiple branches, staff accounts, role-scoped access, branch-level listing controls, SKU, stock quantity, low-stock alerts, product variants, and stock movement history. Inventory features must not imply that the platform processes buyer-to-seller payments.

## 21. Offline and Low-Bandwidth Experience
- Build an installable PWA with cached public pages, offline listing drafts, and IndexedDB.
- Synchronize drafts when connectivity returns, with explicit conflict handling and idempotency keys to prevent duplicate submissions.
- The server remains the source of truth. Never treat offline payment, verification, or server-side approval as successful.
- Provide foreground retry when Background Sync is unsupported.
- Optimize images (WebP/AVIF where supported), lazy-load media, compress assets, paginate results, and minimize requests.

## 22. Brand and Image Watermarking
Create original Maraki Gebeya branding, logo, colors, typography, and responsive UI. Add a subtle Maraki brand mark and listing ID to optimized public image copies only. Preserve original uploads privately and unmodified. Validate MIME type, extension, size, dimensions, and scan uploads where infrastructure permits.

## 23. SEO and Sharing
Implement readable URLs, canonical tags, sitemap.xml, robots.txt, meta descriptions, Open Graph previews, and structured data where appropriate. Give each public listing a shareable landing page. Provide consent and unsubscribe controls for marketing communications.

## 24. Security Requirements
- Hash passwords with Argon2id or bcrypt.
- Use secure, HTTP-only, SameSite cookies; CSRF protection; output escaping; and prepared SQL statements.
- Enforce server-side RBAC and object-level authorization on every protected action.
- Add rate limits, login throttling, brute-force protections, secure headers, and HTTPS enforcement.
- Validate uploads and store private files outside the public web root where possible.
- Keep secrets in environment/configuration outside source control. Never ship real API keys or passwords.
- Minimize personal data and provide documented retention, export, and deletion workflows.

## 25. Backup and Disaster Recovery
Provide scheduled database and upload backups, encrypted off-site copies where possible, retention policies, backup logs, restore tests, and a documented recovery procedure.

## 26. Customer Support
Provide FAQs, help pages, support tickets, attachments, ticket status, admin replies, user reports, complaints, and resolution history.

## 27. Privacy, Legal, and Content Policies
Include Terms of Service, Privacy Policy, acceptable-use rules, prohibited-item rules, content moderation policy, and consent controls where required. Collect personal data only for stated purposes and document retention/deletion. Flag jurisdiction-specific legal, tax, payment, and advertising requirements for qualified local review.

## 28. Database Design
Design normalized, indexed, relational tables at minimum for: users, roles, permissions, user_roles, profiles, organizations, branches, categories, category_attributes, listings, listing_images, listing_attributes, locations, saved_searches, favorites, conversations, messages, leads, reviews, reports, verifications, subscriptions, plans, payments, payment_proofs, boosts, social_accounts, social_posts, notifications, device_tokens, inventory_items, stock_movements, support_tickets, audit_logs, and app_settings.
Include primary/foreign keys, timestamps, constraints, indexes, SQL schema/migrations, and seed data. Include a safe first-admin setup process; do not hard-code a public default admin password.

## 29. REST API and Code Organization
Use versioned endpoints with authentication, authorization, validation, pagination, filtering, and consistent error formats. Separate routes, controllers, services, repositories/models, middleware, validators, and views. Document endpoint permissions and request/response examples.

## 30. Testing and Quality Assurance
Provide unit, integration, feature, security, upload, authorization, payment-proof, offline-sync, and responsive tests. Test mobile, tablet, desktop, slow networks, and supported browsers. Include acceptance tests for every user role and record known limitations.

## 31. Hosting and Installation
- Deliver a hosting-ready PHP/MySQL ZIP with a clear web root, routing configuration (such as .htaccess where appropriate), and environment example.
- Provide an installer or exact steps for database creation, SQL import/migrations, configuration, storage permissions, HTTPS, and initial admin creation.
- Separate development and production settings; disable debug output in production.
- Include deployment checklist, backup/restore, update/rollback, and troubleshooting documentation.

## 32. Implementation Phases
1. Architecture, database, authentication, and roles.
2. UI system, localization, categories, and listing composer.
3. Search, locations, favorites, and communication.
4. Dashboards, admin moderation, and verification.
5. Subscriptions, boosts, and payment-proof workflow.
6. PWA/offline, notifications, and social-sharing integrations.
7. Analytics, enterprise branches/inventory, and support.
8. Security hardening, QA, documentation, and deployment ZIP.

## 33. Required Deliverables
1. Complete PHP source code.
2. MySQL schema, migrations, and seed data.
3. Upload/storage structure and configuration examples.
4. Responsive frontend and role-based dashboards.
5. PWA manifest, service worker, and offline drafts.
6. REST API documentation.
7. Installation and deployment guide.
8. Safe environment/config example with no real secrets.
9. Test instructions and backup/restore guide.
10. Organized deployment ZIP.

## 34. Final Acceptance Criteria
- Users can register, sign in, create/edit/delete listings, search, filter, save, and share.
- All permissions are enforced on the server; users cannot access another user's private records by changing URLs or request IDs.
- SQL imports cleanly and the installation guide works on a fresh compatible PHP/MySQL host.
- External services requiring credentials or approvals are clearly marked “configuration required”; untested features must not be represented as complete.
- Test all integrations with real authorized accounts before claiming they are operational.

## 35. Production Hardening & Specification Addendum (Mandatory)

### A. Listing Polymorphism & Database Extensions
- Use a shared `listings` core table (`id`, `user_id`, `organization_id`, `branch_id`, `category_id`, `location_id`, `listing_type`, `status`, `price_etb`, `negotiable`, `expires_at`, `created_at`, `updated_at`) with type-specific detail tables or validated JSON attributes for:
  - `sales` (condition, brand, model, warranty)
  - `rentals` (billing_period: hourly/daily/monthly/yearly, deposit_etb, availability_date)
  - `services` (service_area, pricing_type, experience_years)
  - `jobs` (salary_min/max, employment_type, deadline, application_method)
  - `logistics` (origin_location_id, destination_location_id, vehicle_type, payload_kg)
- Add missing core tables:
  - `idempotency_keys` (`key`, `user_id`, `endpoint`, `request_hash`, `response_json`, `expires_at`) to prevent duplicate submissions during retries/offline sync.
  - `jobs_queue` (`id`, `type`, `payload_json`, `attempts`, `status`, `run_at`, `last_error`) for async tasks runnable via cron on shared hosting.
  - `otp_codes` (`id`, `phone`, `code_hash`, `purpose`, `attempts`, `expires_at`, `used_at`) — never store plaintext OTPs.
  - `media_variants` (`id`, `listing_image_id`, `variant`, `path`, `mime_type`, `width`, `height`, `size_bytes`).

### B. Multilingual Search & Normalization (Amharic / Afaan Oromo / Tigrigna / Somali)
- Do not rely solely on default MySQL `FULLTEXT` for Ethiopic script (Amharic/Tigrigna).
- Store a normalized `search_text` column per listing (lowercased Latin, trimmed punctuation, stripped common diacritics/homophones where applicable).
- Combine `FULLTEXT` (for Latin/numeric/keyword queries) with indexed `LIKE` / prefix / token matching for Ethiopic script, plus filter indexes on `(status, category_id, location_id, price_etb, created_at)`.
- Document a clean adapter interface (`SearchProviderInterface`) so the site can later migrate to Meilisearch/Elasticsearch/Typesense without refactoring controllers.

### C. Shared-Hosting Media, Watermark & Queue Strategy
- Assume shared hosting has limited CPU/memory and short request timeouts.
- Validate uploads strictly on the server (extension allowlist, `finfo` MIME check, image dimension limits, max file size, strip EXIF/metadata).
- Generate the primary thumbnail synchronously using GD (or Imagick if available), and offload additional WebP/AVIF variants and watermarked copies to the `jobs_queue` processed by a CLI cron script (`php bin/worker.php`).
- If WebP/AVIF encoding is unavailable on the host, gracefully fall back to optimized JPEG/PNG.
- Store original unwatermarked uploads outside the public web root (`storage/private/originals/`).

### D. Manual Payment-Proof Fraud Controls (Zero-Commission Billing)
- Enforce a unique constraint/check on `(payment_method, transaction_reference)` to prevent reusing the same Telebirr or bank transfer reference across accounts.
- Compute and store a SHA-256 hash of every uploaded payment receipt image; flag exact duplicate images for admin review.
- Require admin approval/rejection with a mandatory reason, actor ID, timestamp, and immutable `audit_logs` entry.
- Prevent automatic entitlement activation until status is explicitly `approved` by an authorized admin.

### E. API Security, Auth & CSRF Contract
- Prefix all API endpoints with `/api/v1/` and return a consistent JSON envelope:
  `{ "success": bool, "data": ..., "meta": { "page", "per_page", "total" }, "error": { "code", "message", "fields" } }`.
- For same-origin web/PWA Fetch requests using HTTP-only session cookies, enforce a double-submit or synchronizer CSRF token header (`X-CSRF-Token`).
- For mobile/external API clients (if enabled later), support revocable opaque Bearer tokens stored hashed in the database.
- Implement SMS/OTP provider abstraction (`SmsGatewayInterface`) with a `LogSmsDriver` (dev/sandbox) and clear configuration placeholders for local Ethiopian gateways. Add per-phone and per-IP rate limits with exponential backoff.

### F. Offline Draft Sync & Conflict Resolution
- Every offline draft created in IndexedDB must carry a client-generated `client_uuid` (used as the `Idempotency-Key` header on sync) and a `base_updated_at` timestamp when editing an existing listing.
- Conflict rules on sync:
  - If the category/location was deleted or disabled on the server, pause sync and prompt the user to re-select.
  - If the server copy was modified after `base_updated_at`, do not overwrite silently; return HTTP `409 Conflict` with both versions so the user can choose.
  - Server-only fields (`status`, `verified`, `views`, `boosted_until`) are always ignored from client payloads.

### G. Environment Requirements & Phased "Definition of Done"
- Explicitly check and list required PHP extensions in the installer (`pdo_mysql`, `mbstring`, `intl`, `json`, `openssl`, `fileinfo`, `gd` or `imagick`, `curl`).
- Verify MySQL 8+ compatibility and handle `ONLY_FULL_GROUP_BY` and `utf8mb4_unicode_ci` cleanly.
- **Execution rule:** Do NOT generate the entire system in a single incomplete response. Build strictly phase by phase (starting with Phase 1: Architecture, Folder Structure, SQL Schema + Migrations, Auth & RBAC). Each phase must include:
  1. Complete runnable code for that phase (no placeholders or `// TODO`).
  2. Migration/seed instructions.
  3. Security checklist verified for that phase.
  4. Smoke-test steps to confirm it works before moving to the next phase.

---

## 36. Visual Design System & UI/UX Style Guide (Mandatory)

### A. Design Aesthetic: "Modern Afropolitan / Clean Minimalist"
- Prioritize a flat, clean, uncluttered aesthetic with generous whitespace and lightweight card-based layouts to combat information overload and ensure fast rendering on low-bandwidth networks.
- Avoid heavy drop shadows, excessive gradients, or decorative clutter.
- **Mobile-First App-Like Feel:** Even on mobile web, include a sticky Bottom Navigation Bar (Home, Saved, Post FAB, Messages, Profile), a prominent central Floating Action Button (FAB) for posting listings, and horizontally scrollable category pills/icons.

### B. Brand Color Palette
Use CSS Custom Properties (`:root` variables) matching this exact palette:
- **Primary Brand (`--color-primary`):** Deep Forest Emerald / Ethiopian Green (`#0D683A`, hover/light variant `#00875A`) — conveys trust, growth, and Ethiopian identity.
- **Accent / CTA (`--color-accent`):** Warm Amber / Golden Honey (`#E59400`, highlight `#F5A623`) — reserved for primary actions like **Post Listing**, **Continue**, and **Boost / Featured** badges.
- **Text / Dark Neutrals (`--color-text`):** Charcoal Black (`#1A202C` for headings/prices, `#2D3748` for body text) — high contrast for outdoor sunlight readability.
- **Backgrounds (`--color-bg`):** Off-White / Soft Cream (`#F7FAFC` page canvas, `#FFFFFF` card surface).
- **Offline / Warning Banner:** Calm muted amber/yellow tint (`#FEF3C7` background with `#92400E` text) rather than alarming red.

### C. Typography
- **Ethiopic Script (Amharic / Tigrigna):** `Noto Sans Ethiopic` (fallback: `Abyssinica SIL`, sans-serif) for crisp legibility on mobile and low-resolution screens.
- **Latin Script & Numerals (English / Afaan Oromo / Somali / ETB Prices):** `Inter` (fallback: `Roboto`, sans-serif) so prices and phone numbers align cleanly.

### D. Iconography, Photography & Low-Bandwidth UX
- **Icons:** Clean 2px-stroke outline / semi-filled icons (e.g., `Feather` or `Tabler` style) tailored to Ethiopian marketplace categories (Sales, Rentals, Services, Jobs, Freight/Logistics).
- **Verified Badges:** Clear green checkmark badge next to verified sellers and listings.
- **Photography & Watermark:** Support natural daylight local photography with a subtle semi-transparent `MARAKI` brand mark and listing ID watermark on public optimized copies only.
- **Skeleton Loaders:** Display lightweight gray skeleton card placeholders while images and search results load over slow connections.
- **Offline Status Indicator:** Show a calm top banner when offline: *"You are offline — your draft is saved locally."*

---

**Final instruction:** Build the working system in phases from this specification. Do not deliver only a mockup or static page. Connect each implemented feature to its backend/database, test it, document limitations, and provide a deployment-ready package. Where external approval or credentials are required, provide a safe integration interface and a clearly documented manual fallback.
