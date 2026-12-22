import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ApiEnvelope,
  AppSnapshot,
  AuditLogEntry,
  AuthUser,
  BranchItem,
  InventoryItem,
  JobApplicationItem,
  ListingItem,
  LocationNode,
  NotificationItem,
  PaymentProofItem,
  ReportItem,
  ReviewItem,
  SupportTicket,
} from './src/types.ts';
import { ETHIOPIA_LOCATIONS, createInitialSeed } from './src/data/seed.ts';
import { buildListingSearchText, detectRiskSignals, filterAndSortListings } from './src/utils/search.ts';
import {
  checkPaymentProofDuplicates,
  isValidEthiopianPhone,
  validateComposerInput,
} from './src/utils/format.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, '.data');
const DB_FILE = path.join(DATA_DIR, 'maraki_state.json');
const USERS_FILE = path.join(DATA_DIR, 'maraki_users.json');

const isProd = process.env.NODE_ENV === 'production';

interface StoredUser extends AuthUser {
  passwordHash: string;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function loadState(): AppSnapshot {
  const seed = createInitialSeed();
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as Partial<AppSnapshot>;
      if (Array.isArray(parsed.listings) && parsed.listings.length > 0) {
        const existingIds = new Set(parsed.listings.map((item) => item.id));
        const newSeedListings = seed.listings.filter((item) => !existingIds.has(item.id));
        const normalizedListings = parsed.listings.map((item) =>
          item.id === 'lst-1036' && item.subcategoryId === 'sub-design'
            ? { ...item, subcategoryId: 'sub-tech-repair' }
            : item
        );
        const merged: AppSnapshot = {
          ...seed,
          ...parsed,
          listings: [...normalizedListings, ...newSeedListings],
          locations: Array.isArray(parsed.locations) && parsed.locations.length > 0 ? parsed.locations : seed.locations,
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : seed.notifications,
          jobApplications: Array.isArray(parsed.jobApplications) ? parsed.jobApplications : seed.jobApplications,
          notificationPrefs: parsed.notificationPrefs ?? seed.notificationPrefs,
        };
        if (newSeedListings.length > 0) {
          persistState(merged);
        }
        return merged;
      }
    }
  } catch {
    // Fall back to fresh seed
  }
  persistState(seed);
  return seed;
}

function persistState(snapshot: AppSnapshot): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
  } catch {
    // Read-only filesystem fallback — stays in memory
  }
}

function loadUsers(): StoredUser[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8')) as StoredUser[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function persistUsers(users: StoredUser[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch {
    // ignore
  }
}

function publicUser(u: StoredUser): AuthUser {
  const { passwordHash: _ignored, ...rest } = u;
  return rest;
}

let db: AppSnapshot = loadState();
const users: StoredUser[] = loadUsers();
const sessions = new Map<string, { userId: string; csrfToken: string; expiresAt: number }>();

const idempotencyStore = new Map<string, ListingItem>();
const viewDedup = new Map<string, number>();
const otpStore = new Map<string, { codeHash: string; expiresAt: number; attempts: number }>();

function sendJson<T>(res: express.Response, status: number, payload: ApiEnvelope<T>): void {
  res.status(status).json(payload);
}

function appendAudit(actor: string, action: string, entityType: string, entityId: string, detail: string): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    action,
    entityType,
    entityId,
    detail,
    createdAt: new Date().toISOString(),
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 250) db.auditLogs.length = 250;
  return entry;
}

function pushNotification(title: string, body: string, channel: NotificationItem['channel'] = 'in_app'): void {
  db.notifications.unshift({
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    body,
    channel,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 80) db.notifications.length = 80;
}

function sanitizeText(val: unknown, maxLen: number = 2000): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function getSession(req: express.Request): { user: StoredUser; csrfToken: string } | null {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies.mg_sid;
  if (!sid) return null;
  const sess = sessions.get(sid);
  if (!sess || Date.now() > sess.expiresAt) {
    sessions.delete(sid);
    return null;
  }
  const user = users.find((u) => u.id === sess.userId);
  if (!user) return null;
  return { user, csrfToken: sess.csrfToken };
}

function setSessionCookie(res: express.Response, userId: string): string {
  const sid = crypto.randomBytes(24).toString('hex');
  const csrfToken = crypto.randomBytes(16).toString('hex');
  sessions.set(sid, { userId, csrfToken, expiresAt: Date.now() + 7 * 86400_000 });
  res.setHeader('Set-Cookie', [
    `mg_sid=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${7 * 86400}`,
    `mg_csrf=${csrfToken}; SameSite=Lax; Path=/; Max-Age=${7 * 86400}`,
  ]);
  return csrfToken;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const escapeXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

  const injectListingSocialMeta = (html: string, req: express.Request): string => {
    const base = `${req.protocol}://${req.get('host')}`;
    const code = typeof req.query.listing === 'string' ? req.query.listing.trim() : '';
    const listing = code ? db.listings.find((l) => l.listingCode.toLowerCase() === code.toLowerCase()) : undefined;
    if (!listing) {
      return html.replace('</head>', `<link rel="canonical" href="${escapeXml(base)}/" /></head>`);
    }
    const title = escapeXml(`${listing.title} (${new Intl.NumberFormat('en-US').format(listing.priceEtb)} ETB) | Maraki Gebeya`);
    const desc = escapeXml(listing.description.slice(0, 158));
    const url = escapeXml(`${base}/?listing=${encodeURIComponent(listing.listingCode)}`);
    const imgRaw = listing.images[0] ? (listing.images[0].startsWith('http') ? listing.images[0] : `${base}${listing.images[0]}`) : '';
    const imgTag = imgRaw ? `<meta property="og:image" content="${escapeXml(imgRaw)}" /><meta name="twitter:image" content="${escapeXml(imgRaw)}" />` : '';
    return html
      .replace(/<title>.*?<\/title>/i, `<title>${title}</title>`)
      .replace(/<meta\s+name="description"\s+content=".*?"\s*\/>/i, `<meta name="description" content="${desc}" />`)
      .replace(/<meta\s+property="og:title"\s+content=".*?"\s*\/>/i, `<meta property="og:title" content="${title}" />`)
      .replace(/<meta\s+property="og:description"\s+content=".*?"\s*\/>/i, `<meta property="og:description" content="${desc}" />`)
      .replace(/<meta\s+name="twitter:title"\s+content=".*?"\s*\/>/i, `<meta name="twitter:title" content="${title}" />`)
      .replace(/<meta\s+name="twitter:description"\s+content=".*?"\s*\/>/i, `<meta name="twitter:description" content="${desc}" />`)
      .replace('</head>', `<link rel="canonical" href="${url}" /><meta property="og:url" content="${url}" />${imgTag}</head>`);
  };

  // SEO endpoints: sitemap.xml & robots.txt
  app.get('/robots.txt', (req, res) => {
    const base = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${base}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = `${req.protocol}://${req.get('host')}`;
    const urls = db.listings
      .filter((l) => l.status === 'active')
      .map(
        (l) =>
          `<url><loc>${escapeXml(`${base}/?listing=${encodeURIComponent(l.listingCode)}`)}</loc><lastmod>${l.updatedAt.slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>${l.featured ? '0.9' : '0.7'}</priority></url>`
      )
      .join('');
    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeXml(base)}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url><url><loc>${escapeXml(base)}/?view=plans</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>${urls}</urlset>`
      );
  });

  // Auth endpoints (Email + Password hashed with scrypt, HTTP-only session cookie, CSRF token)
  app.get('/api/v1/auth/me', (req, res) => {
    const sess = getSession(req);
    if (!sess) {
      return sendJson(res, 200, { success: true, data: { user: null, csrfToken: null }, error: null });
    }
    sendJson(res, 200, {
      success: true,
      data: { user: publicUser(sess.user), csrfToken: sess.csrfToken },
      error: null,
    });
  });

  app.post('/api/v1/auth/register', (req, res) => {
    const name = sanitizeText(req.body?.name, 80);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 24);
    const password = String(req.body?.password ?? '');
    const role = (sanitizeText(req.body?.role || 'seller', 30) as AuthUser['role']);
    const marketingConsent = Boolean(req.body?.marketingConsent);

    if (name.length < 2 || !email.includes('@') || !isValidEthiopianPhone(phone) || password.length < 8) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Enter a valid name, email, Ethiopian phone (+2519/09...), and password (min 8 chars).',
        },
      });
    }
    if (users.some((u) => u.email === email)) {
      return sendJson(res, 409, {
        success: false,
        data: null,
        error: { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' },
      });
    }
    const newUser: StoredUser = {
      id: `usr-${Date.now()}`,
      name,
      email,
      phone,
      role,
      verificationTier: 'none',
      marketingConsent,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    persistUsers(users);
    const csrfToken = setSessionCookie(res, newUser.id);
    appendAudit(name, 'USER_REGISTERED', 'user', newUser.id, `Registered role=${role}`);
    pushNotification('Welcome to Maraki Gebeya', `Account created for ${name}. Verify your phone to build buyer trust.`);
    persistState(db);
    sendJson(res, 201, { success: true, data: { user: publicUser(newUser), csrfToken }, error: null });
  });

  app.post('/api/v1/auth/login', (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return sendJson(res, 401, {
        success: false,
        data: null,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      });
    }
    const csrfToken = setSessionCookie(res, user.id);
    appendAudit(user.name, 'USER_LOGIN', 'user', user.id, 'Authenticated via email/password session cookie');
    persistState(db);
    sendJson(res, 200, { success: true, data: { user: publicUser(user), csrfToken }, error: null });
  });

  app.post('/api/v1/auth/logout', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies.mg_sid) sessions.delete(cookies.mg_sid);
    res.setHeader('Set-Cookie', [
      'mg_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
      'mg_csrf=; SameSite=Lax; Path=/; Max-Age=0',
    ]);
    sendJson(res, 200, { success: true, data: { loggedOut: true }, error: null });
  });

  // Bootstrap state
  app.get('/api/v1/bootstrap', (_req, res) => {
    sendJson(res, 200, {
      success: true,
      data: db,
      meta: { total: db.listings.length },
      error: null,
    });
  });

  // Listings Search & Filter
  app.get('/api/v1/listings', (req, res) => {
    const query = sanitizeText(req.query.q, 120);
    const listingType = sanitizeText(req.query.type || 'all', 24) as 'all' | ListingItem['listingType'];
    const subcategoryId = sanitizeText(req.query.subcategory || 'all', 40);
    const locationId = sanitizeText(req.query.location || 'all', 40);
    const condition = sanitizeText(req.query.condition || 'all', 24);
    const verifiedOnly = req.query.verified === 'true';
    const sellerId = sanitizeText(req.query.sellerId || '', 60) || undefined;
    const shopsOnly = req.query.shopsOnly === 'true';
    const sortBy = sanitizeText(req.query.sort || 'newest', 24) as 'newest' | 'price_asc' | 'price_desc' | 'most_viewed';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const page = Math.max(1, Number(req.query.page || 1));
    const perPage = Math.min(50, Math.max(1, Number(req.query.per_page || 24)));

    const filtered = filterAndSortListings(db.listings, {
      query,
      listingType,
      subcategoryId,
      locationId,
      condition,
      verifiedOnly,
      shopsOnly,
      sellerId,
      minPrice,
      maxPrice,
      sortBy,
    });
    const start = (page - 1) * perPage;
    sendJson(res, 200, {
      success: true,
      data: filtered.slice(start, start + perPage),
      meta: { page, per_page: perPage, total: filtered.length },
      error: null,
    });
  });

  // Create Listing (with Idempotency-Key & offline conflict check)
  app.post('/api/v1/listings', (req, res) => {
    const idempotencyKey = sanitizeText(req.header('Idempotency-Key') || req.body?.clientUuid, 100);
    if (idempotencyKey && idempotencyStore.has(idempotencyKey)) {
      return sendJson(res, 200, {
        success: true,
        data: idempotencyStore.get(idempotencyKey)!,
        error: null,
      });
    }

    const baseListingId = sanitizeText(req.body?.baseListingId, 40);
    const baseUpdatedAt = sanitizeText(req.body?.baseUpdatedAt, 60);
    if (baseListingId && baseUpdatedAt) {
      const existing = db.listings.find((l) => l.id === baseListingId);
      if (existing && new Date(existing.updatedAt).getTime() > new Date(baseUpdatedAt).getTime()) {
        return sendJson(res, 409, {
          success: false,
          data: existing,
          error: {
            code: 'SYNC_CONFLICT',
            message: 'Server listing was updated after your offline draft was saved.',
          },
        });
      }
    }

    const title = sanitizeText(req.body?.title, 160);
    const description = sanitizeText(req.body?.description, 2500);
    const listingType = sanitizeText(req.body?.listingType || 'sales', 24) as ListingItem['listingType'];
    const categoryId = sanitizeText(req.body?.categoryId || `cat-${listingType}`, 40);
    const subcategoryId = sanitizeText(req.body?.subcategoryId, 40) || undefined;
    const locationId = sanitizeText(req.body?.locationId, 40);
    const priceEtb = Number(req.body?.priceEtb ?? 0);
    const negotiable = Boolean(req.body?.negotiable);

    const fieldErrors = validateComposerInput({ title, description, priceEtb, listingType, locationId });
    if (listingType === 'books' && /\b(pdf|epub|ebook|e-book|kindle|digital download|soft copy|softcopy)\b/i.test(`${title} ${description}`)) {
      fieldErrors.title = 'Printed physical books only — digital/PDF/eBook files are not allowed.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Please correct the highlighted fields.', fields: fieldErrors },
      });
    }

    const loc = db.locations.find((l) => l.id === locationId) ?? ETHIOPIA_LOCATIONS.find((l) => l.id === locationId);
    const sess = getSession(req);
    const nextNum = 1043 + db.listings.length;
    const now = new Date().toISOString();
    const riskSignals = detectRiskSignals({
      title,
      description,
      priceEtb,
      existingTitles: db.listings.map((l) => l.title),
    });
    const images = Array.isArray(req.body?.images)
      ? req.body.images.filter((s: unknown): s is string => typeof s === 'string' && s.length < 3_000_000).slice(0, 4)
      : [];

    const newListing: ListingItem = {
      id: `lst-${nextNum}-${Date.now().toString(36).slice(-3)}`,
      listingCode: `MG-${nextNum}`,
      userId: sess?.user.id || 'usr-current',
      seller: {
        id: sess?.user.id || 'usr-current',
        name: sess?.user.name || sanitizeText(req.body?.sellerName || 'Meron Desta', 80),
        phone: sess?.user.phone || sanitizeText(req.body?.sellerPhone || '+251911500600', 20),
        role: sess?.user.role || 'seller',
        verificationTier: sess?.user.verificationTier || 'phone',
        memberSince: (sess?.user.createdAt || '2025-06').slice(0, 7),
        responseRate: 100,
        rating: 5.0,
        reviewCount: 0,
      },
      categoryId,
      subcategoryId,
      listingType,
      status: riskSignals.includes('suspicious_external_link_or_prepayment') ? 'flagged' : 'active',
      title,
      description,
      priceEtb: Number.isFinite(priceEtb) ? Math.max(0, Math.round(priceEtb)) : 0,
      negotiable,
      locationId,
      locationLabel: loc ? loc.labelEn : 'Addis Ababa · Bole',
      images,
      featured: false,
      views: 0,
      leadsCount: 0,
      attributes: typeof req.body?.attributes === 'object' && req.body.attributes ? req.body.attributes : {},
      searchText: '',
      riskSignals,
      expiresAt: new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10),
      createdAt: now,
      updatedAt: now,
    };
    newListing.searchText = buildListingSearchText(newListing);

    db.listings.unshift(newListing);
    appendAudit(
      newListing.seller.name,
      riskSignals.length ? 'LISTING_RISK_FLAGGED' : 'LISTING_PUBLISHED',
      'listing',
      newListing.id,
      `Published ${newListing.listingCode}: ${newListing.title}`
    );
    pushNotification(`Listing ${newListing.listingCode} live`, `${newListing.title} is now visible across Ethiopia.`);
    if (idempotencyKey) idempotencyStore.set(idempotencyKey, newListing);
    persistState(db);

    sendJson(res, 201, { success: true, data: newListing, error: null });
  });

  // Edit Listing (with 409 Conflict detection when baseUpdatedAt is stale)
  app.put('/api/v1/listings/:id', (req, res) => {
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const baseUpdatedAt = sanitizeText(req.body?.baseUpdatedAt, 60);
    if (baseUpdatedAt && !req.body?.forceOverwrite && new Date(item.updatedAt).getTime() > new Date(baseUpdatedAt).getTime()) {
      return sendJson(res, 409, {
        success: false,
        data: item,
        error: {
          code: 'SYNC_CONFLICT',
          message: 'This listing changed on the server. Review both versions before overwriting.',
        },
      });
    }
    const title = sanitizeText(req.body?.title || item.title, 160);
    const description = sanitizeText(req.body?.description || item.description, 2500);
    const priceEtb = Number(req.body?.priceEtb ?? item.priceEtb);
    const locationId = sanitizeText(req.body?.locationId || item.locationId, 40);
    const loc = db.locations.find((l) => l.id === locationId);

    item.title = title;
    item.description = description;
    item.priceEtb = Number.isFinite(priceEtb) ? Math.max(0, Math.round(priceEtb)) : item.priceEtb;
    item.negotiable = Boolean(req.body?.negotiable ?? item.negotiable);
    item.locationId = locationId;
    if (loc) item.locationLabel = loc.labelEn;
    if (typeof req.body?.attributes === 'object' && req.body.attributes) item.attributes = req.body.attributes;
    if (Array.isArray(req.body?.images)) item.images = req.body.images.slice(0, 4);
    item.updatedAt = new Date().toISOString();
    item.searchText = buildListingSearchText(item);
    appendAudit(item.seller.name, 'LISTING_UPDATED', 'listing', item.id, `Edited ${item.listingCode}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Delete Listing
  app.delete('/api/v1/listings/:id', (req, res) => {
    const idx = db.listings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const [removed] = db.listings.splice(idx, 1);
    appendAudit('Owner/Admin', 'LISTING_DELETED', 'listing', removed.id, `Deleted ${removed.listingCode}: ${removed.title}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: { deletedId: removed.id }, error: null });
  });

  // Renew / Relist (+60 days)
  app.post('/api/v1/listings/:id/renew', (req, res) => {
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    item.status = 'active';
    item.expiresAt = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);
    item.updatedAt = new Date().toISOString();
    appendAudit('Seller', 'LISTING_RENEWED', 'listing', item.id, `Renewed ${item.listingCode} until ${item.expiresAt}`);
    pushNotification(`Renewed ${item.listingCode}`, `Expiry extended to ${item.expiresAt}.`);
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Listing lifecycle status
  app.patch('/api/v1/listings/:id/status', (req, res) => {
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const status = sanitizeText(req.body?.status, 20) as ListingItem['status'];
    const allowed: ListingItem['status'][] = ['active', 'sold', 'rented', 'closed', 'flagged'];
    if (!allowed.includes(status)) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'INVALID_STATUS', message: 'Unsupported listing status.' } });
    }
    item.status = status;
    item.updatedAt = new Date().toISOString();
    appendAudit(sanitizeText(req.body?.actor || 'Seller', 60), 'LISTING_STATUS_CHANGED', 'listing', item.id, `Status -> ${status}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Promote / Boost Listing (7 / 14 / 30 days, or 0 to stop)
  app.post('/api/v1/listings/:id/boost', (req, res) => {
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const rawDays = Number(req.body?.days ?? 7);
    const allowedDays = [0, 7, 14, 30];
    const days = allowedDays.includes(rawDays) ? rawDays : 7;
    if (days === 0) {
      item.featured = false;
      item.boostedUntil = undefined;
      appendAudit('Seller', 'LISTING_BOOST_STOPPED', 'listing', item.id, `Stopped promotion for ${item.listingCode}`);
      pushNotification(`Promotion ended: ${item.listingCode}`, 'Listing returned to standard ranking.');
    } else {
      item.featured = true;
      item.boostedUntil = new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);
      appendAudit('Seller', 'LISTING_BOOSTED', 'listing', item.id, `Promoted ${item.listingCode} for ${days} days until ${item.boostedUntil}`);
      pushNotification(`Promoted ${item.listingCode}`, `Featured placement active until ${item.boostedUntil}.`);
    }
    item.updatedAt = new Date().toISOString();
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Server-side hourly deduplicated view counter
  app.post('/api/v1/listings/:id/view', (req, res) => {
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const viewerKey = `${req.ip || 'local'}:${item.id}`;
    const last = viewDedup.get(viewerKey) ?? 0;
    if (Date.now() - last > 3600_000) {
      item.views += 1;
      viewDedup.set(viewerKey, Date.now());
      persistState(db);
    }
    sendJson(res, 200, { success: true, data: { views: item.views }, error: null });
  });

  // Job Applications workflow
  app.post('/api/v1/jobs/:id/apply', (req, res) => {
    const listing = db.listings.find((l) => l.id === req.params.id);
    if (!listing) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Job listing not found.' } });
    }
    const applicantName = sanitizeText(req.body?.applicantName, 100);
    const phone = sanitizeText(req.body?.phone, 24);
    const cvReference = sanitizeText(req.body?.cvReference, 180) || 'No CV file attached';
    const coverNote = sanitizeText(req.body?.coverNote, 1200);
    if (applicantName.length < 2 || !isValidEthiopianPhone(phone) || coverNote.length < 8) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Enter name, valid Ethiopian phone, and short cover note.' },
      });
    }
    const application: JobApplicationItem = {
      id: `app-${Date.now()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      applicantName,
      phone,
      cvReference,
      coverNote,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    db.jobApplications.unshift(application);
    listing.leadsCount += 1;
    pushNotification(`New job application`, `${applicantName} applied for ${listing.title}.`);
    persistState(db);
    sendJson(res, 201, { success: true, data: application, error: null });
  });

  app.patch('/api/v1/jobs/applications/:id', (req, res) => {
    const appItem = db.jobApplications.find((a) => a.id === req.params.id);
    if (!appItem) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Application not found.' } });
    }
    const status = sanitizeText(req.body?.status, 20) as JobApplicationItem['status'];
    if (status === 'submitted' || status === 'shortlisted' || status === 'rejected') {
      appItem.status = status;
      persistState(db);
    }
    sendJson(res, 200, { success: true, data: appItem, error: null });
  });

  // Messages & leads
  app.post('/api/v1/messages', (req, res) => {
    const listingId = sanitizeText(req.body?.listingId, 40);
    const body = sanitizeText(req.body?.body, 1000);
    const channel = sanitizeText(req.body?.channel || 'in_app', 24) as 'in_app' | 'whatsapp' | 'telegram' | 'sms' | 'phone_reveal';
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing || !body) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Listing and message body are required.' } });
    }
    const msg = {
      id: `msg-${Date.now()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      senderName: sanitizeText(req.body?.senderName || 'You (Buyer)', 60),
      senderRole: 'buyer' as const,
      body,
      channel,
      createdAt: new Date().toISOString(),
    };
    db.messages.unshift(msg);
    listing.leadsCount += 1;
    if (channel === 'in_app') {
      pushNotification(`New message on ${listing.listingCode}`, `${msg.senderName}: ${body.slice(0, 80)}`);
    }
    persistState(db);
    sendJson(res, 201, { success: true, data: msg, error: null });
  });

  // Reviews & Seller Replies
  app.post('/api/v1/reviews', (req, res) => {
    const listingId = sanitizeText(req.body?.listingId, 40);
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating || 5))));
    const comment = sanitizeText(req.body?.comment, 800);
    const authorName = sanitizeText(req.body?.authorName || 'Verified Buyer', 60);
    if (!listingId || comment.length < 4) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Enter at least 4 characters.' } });
    }
    const review: ReviewItem = {
      id: `rev-${Date.now()}`,
      listingId,
      authorName,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    const listing = db.listings.find((l) => l.id === listingId);
    if (listing) {
      const totalScore = listing.seller.rating * listing.seller.reviewCount + rating;
      listing.seller.reviewCount += 1;
      listing.seller.rating = Math.round((totalScore / listing.seller.reviewCount) * 10) / 10;
    }
    persistState(db);
    sendJson(res, 201, { success: true, data: review, error: null });
  });

  app.post('/api/v1/reviews/:id/reply', (req, res) => {
    const rev = db.reviews.find((r) => r.id === req.params.id);
    if (!rev) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Review not found.' } });
    }
    rev.sellerReply = sanitizeText(req.body?.reply, 400);
    persistState(db);
    sendJson(res, 200, { success: true, data: rev, error: null });
  });

  // Notifications & Preferences
  app.post('/api/v1/notifications/read-all', (_req, res) => {
    db.notifications.forEach((n) => {
      n.read = true;
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: db.notifications, error: null });
  });

  app.patch('/api/v1/notifications/prefs', (req, res) => {
    db.notificationPrefs = {
      inApp: Boolean(req.body?.inApp ?? db.notificationPrefs.inApp),
      sms: Boolean(req.body?.sms ?? db.notificationPrefs.sms),
      email: Boolean(req.body?.email ?? db.notificationPrefs.email),
      marketingConsent: Boolean(req.body?.marketingConsent ?? db.notificationPrefs.marketingConsent),
    };
    persistState(db);
    sendJson(res, 200, { success: true, data: db.notificationPrefs, error: null });
  });

  // Manual Payment Proof Submission (Zero-Commission Billing with SHA-256 & unique reference check)
  app.post('/api/v1/payment-proofs', (req, res) => {
    const planName = sanitizeText(req.body?.planName, 60);
    const amountEtb = Number(req.body?.amountEtb || 0);
    const paymentMethod = sanitizeText(req.body?.paymentMethod || 'telebirr', 24) as PaymentProofItem['paymentMethod'];
    const transactionReference = sanitizeText(req.body?.transactionReference, 60).toUpperCase();
    const receiptHashSha256 =
      sanitizeText(req.body?.receiptHashSha256, 128) ||
      crypto.createHash('sha256').update(`${paymentMethod}:${transactionReference}:${amountEtb}`).digest('hex');

    if (!planName || amountEtb <= 0 || transactionReference.length < 4) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Provide a valid plan, amount, and transaction reference.' },
      });
    }

    const dup = checkPaymentProofDuplicates({ paymentMethod, transactionReference, receiptHashSha256 }, db.paymentProofs);
    const item: PaymentProofItem = {
      id: `pay-${Date.now()}`,
      userId: 'usr-current',
      userName: sanitizeText(req.body?.userName || 'Meron Desta', 60),
      planName,
      amountEtb,
      paymentMethod,
      transactionReference,
      receiptHashSha256,
      duplicateRefFlag: dup.duplicateRefFlag,
      duplicateHashFlag: dup.duplicateHashFlag,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };
    db.paymentProofs.unshift(item);
    if (dup.duplicateRefFlag || dup.duplicateHashFlag) {
      appendAudit('Trust System', 'DUPLICATE_RECEIPT_FLAGGED', 'payment_proof', item.id, `Duplicate ref/hash on ${paymentMethod} ${transactionReference}`);
      pushNotification('Duplicate receipt flagged', `${paymentMethod.toUpperCase()} ref ${transactionReference} needs careful admin review.`);
    } else {
      appendAudit(item.userName, 'PAYMENT_PROOF_SUBMITTED', 'payment_proof', item.id, `${planName} via ${paymentMethod} (${transactionReference})`);
      pushNotification('Payment proof submitted', `${transactionReference} (${planName}) awaiting admin confirmation.`);
    }
    persistState(db);
    sendJson(res, 201, { success: true, data: item, error: null });
  });

  // Admin review queues
  app.patch('/api/v1/admin/payment-proofs/:id', (req, res) => {
    const proof = db.paymentProofs.find((p) => p.id === req.params.id);
    if (!proof) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Payment proof not found.' } });
    }
    const decision = sanitizeText(req.body?.status, 20) as 'approved' | 'rejected';
    const reason = sanitizeText(req.body?.reason, 300);
    if ((decision !== 'approved' && decision !== 'rejected') || reason.length < 4) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'A decision and reason (min 4 characters) are required.' },
      });
    }
    proof.status = decision;
    proof.reason = reason;
    proof.reviewedBy = 'Admin · Moderator';
    proof.reviewedAt = new Date().toISOString();
    appendAudit('Admin · Moderator', `PAYMENT_PROOF_${decision.toUpperCase()}`, 'payment_proof', proof.id, `${proof.transactionReference}: ${reason}`);
    pushNotification(`Payment proof ${decision}`, `${proof.transactionReference} was ${decision}: ${reason}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: proof, error: null });
  });

  app.patch('/api/v1/admin/verifications/:id', (req, res) => {
    const reqItem = db.verifications.find((v) => v.id === req.params.id);
    if (!reqItem) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Verification request not found.' } });
    }
    const decision = sanitizeText(req.body?.status, 20) as 'approved' | 'rejected';
    const reason = sanitizeText(req.body?.reason, 240) || 'Reviewed by verification team';
    reqItem.status = decision;
    reqItem.reason = reason;
    if (decision === 'approved') {
      db.listings.forEach((l) => {
        if (l.userId === reqItem.userId) {
          l.seller.verificationTier = reqItem.requestedTier;
        }
      });
    }
    appendAudit('Admin · Moderator', `VERIFICATION_${decision.toUpperCase()}`, 'verification', reqItem.id, `${reqItem.userName} (${reqItem.requestedTier}): ${reason}`);
    pushNotification(`Verification ${decision}`, `${reqItem.userName} (${reqItem.requestedTier}) — ${reason}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: reqItem, error: null });
  });

  app.patch('/api/v1/admin/reports/:id', (req, res) => {
    const rpt = db.reports.find((r) => r.id === req.params.id);
    if (!rpt) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Report not found.' } });
    }
    const status = sanitizeText(req.body?.status, 20) as 'dismissed' | 'actioned';
    const note = sanitizeText(req.body?.moderatorNote, 240) || 'Reviewed by moderator';
    rpt.status = status;
    rpt.moderatorNote = note;
    if (status === 'actioned') {
      const target = db.listings.find((l) => l.id === rpt.listingId);
      if (target) target.status = 'flagged';
    }
    appendAudit('Admin · Moderator', `REPORT_${status.toUpperCase()}`, 'report', rpt.id, `${rpt.listingTitle}: ${note}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: rpt, error: null });
  });

  app.patch('/api/v1/admin/tickets/:id', (req, res) => {
    const tkt = db.tickets.find((t) => t.id === req.params.id);
    if (!tkt) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Ticket not found.' } });
    }
    const reply = sanitizeText(req.body?.reply, 600);
    const status = sanitizeText(req.body?.status || 'answered', 20) as SupportTicket['status'];
    if (reply) tkt.reply = reply;
    tkt.status = status;
    appendAudit('Admin · Support', 'TICKET_UPDATED', 'ticket', tkt.id, `${tkt.subject} -> ${status}`);
    pushNotification(`Support ticket ${status}`, tkt.subject);
    persistState(db);
    sendJson(res, 200, { success: true, data: tkt, error: null });
  });

  app.post('/api/v1/admin/locations', (req, res) => {
    const region = sanitizeText(req.body?.region, 60);
    const city = sanitizeText(req.body?.city, 60);
    const subCity = sanitizeText(req.body?.subCity, 60);
    const labelAm = sanitizeText(req.body?.labelAm, 100) || `${city} · ${subCity}`;
    if (!region || !city || !subCity) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Region, city, and sub-city are required.' } });
    }
    const node: LocationNode = {
      id: `loc-${Date.now().toString(36)}`,
      region,
      city,
      subCity,
      labelAm,
      labelEn: `${city} · ${subCity}`,
    };
    db.locations.push(node);
    appendAudit('Admin', 'LOCATION_ADDED', 'location', node.id, node.labelEn);
    persistState(db);
    sendJson(res, 201, { success: true, data: node, error: null });
  });

  app.get('/api/v1/admin/backup', (_req, res) => {
    res.setHeader('Content-Disposition', 'attachment; filename="maraki-gebeya-backup.json"');
    res.type('application/json').send(JSON.stringify(db, null, 2));
  });

  // Enterprise Branches & SKU Inventory
  app.post('/api/v1/enterprise/branches', (req, res) => {
    const name = sanitizeText(req.body?.name, 100);
    const location = sanitizeText(req.body?.location, 100);
    const manager = sanitizeText(req.body?.manager, 80);
    if (!name || !location) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Branch name and location are required.' } });
    }
    const branch: BranchItem = {
      id: `br-${Date.now().toString(36)}`,
      name,
      location,
      manager: manager || 'Assigned Manager',
      activeListings: 0,
    };
    db.branches.push(branch);
    appendAudit('Enterprise Owner', 'BRANCH_CREATED', 'branch', branch.id, `${name} (${location})`);
    persistState(db);
    sendJson(res, 201, { success: true, data: branch, error: null });
  });

  app.post('/api/v1/enterprise/inventory', (req, res) => {
    const sku = sanitizeText(req.body?.sku, 40).toUpperCase();
    const name = sanitizeText(req.body?.name, 120);
    const variant = sanitizeText(req.body?.variant, 80) || 'Standard';
    const branchId = sanitizeText(req.body?.branchId, 40) || db.branches[0]?.id || 'br-bole';
    const quantity = Math.max(0, Math.round(Number(req.body?.quantity || 0)));
    const lowStockThreshold = Math.max(1, Math.round(Number(req.body?.lowStockThreshold || 5)));
    const unitPriceEtb = Math.max(0, Math.round(Number(req.body?.unitPriceEtb || 0)));
    if (!sku || !name) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'SKU and product name are required.' } });
    }
    const item: InventoryItem = {
      id: `inv-${Date.now().toString(36)}`,
      sku,
      branchId,
      name,
      variant,
      quantity,
      lowStockThreshold,
      unitPriceEtb,
      updatedAt: new Date().toISOString(),
    };
    db.inventory.unshift(item);
    db.stockMovements.unshift({
      id: `mov-${Date.now()}`,
      inventoryId: item.id,
      sku: item.sku,
      delta: quantity,
      reason: 'Initial SKU registration',
      actor: 'Enterprise Owner',
      createdAt: item.updatedAt,
    });
    persistState(db);
    sendJson(res, 201, { success: true, data: item, error: null });
  });

  app.post('/api/v1/enterprise/inventory/:id/adjust', (req, res) => {
    const inv = db.inventory.find((i) => i.id === req.params.id);
    if (!inv) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Inventory SKU not found.' } });
    }
    const delta = Math.round(Number(req.body?.delta || 0));
    const reason = sanitizeText(req.body?.reason || 'Manual stock update', 120);
    if (!delta) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Delta must be non-zero.' } });
    }
    inv.quantity = Math.max(0, inv.quantity + delta);
    inv.updatedAt = new Date().toISOString();
    const movement = {
      id: `mov-${Date.now()}`,
      inventoryId: inv.id,
      sku: inv.sku,
      delta,
      reason,
      actor: sanitizeText(req.body?.actor || 'Owner · Merchant', 60),
      createdAt: inv.updatedAt,
    };
    db.stockMovements.unshift(movement);
    if (inv.quantity <= inv.lowStockThreshold) {
      pushNotification(`Low-stock alert: ${inv.sku}`, `${inv.name} has ${inv.quantity} left (threshold ${inv.lowStockThreshold}).`);
    }
    persistState(db);
    sendJson(res, 200, { success: true, data: { item: inv, movement }, error: null });
  });

  // Reports & Support Tickets
  app.post('/api/v1/reports', (req, res) => {
    const listingId = sanitizeText(req.body?.listingId, 40);
    const listing = db.listings.find((l) => l.id === listingId);
    const reason = sanitizeText(req.body?.reason, 120);
    if (!listing || !reason) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Listing and reason are required.' } });
    }
    const rpt: ReportItem = {
      id: `rpt-${Date.now()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      reason,
      details: sanitizeText(req.body?.details, 500),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(rpt);
    appendAudit('Community Member', 'LISTING_REPORTED', 'report', rpt.id, `${listing.listingCode}: ${reason}`);
    pushNotification('New listing report', `${listing.listingCode}: ${reason}`);
    persistState(db);
    sendJson(res, 201, { success: true, data: rpt, error: null });
  });

  app.post('/api/v1/support/tickets', (req, res) => {
    const subject = sanitizeText(req.body?.subject, 120);
    const message = sanitizeText(req.body?.message, 1200);
    if (subject.length < 3 || message.length < 8) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Subject and message are required.' } });
    }
    const ticket: SupportTicket = {
      id: `tkt-${Date.now()}`,
      subject,
      category: sanitizeText(req.body?.category || 'technical', 20) as SupportTicket['category'],
      status: 'open',
      message,
      createdAt: new Date().toISOString(),
    };
    db.tickets.unshift(ticket);
    pushNotification('New support ticket', subject);
    persistState(db);
    sendJson(res, 201, { success: true, data: ticket, error: null });
  });

  // Saved searches
  app.post('/api/v1/saved-searches', (req, res) => {
    const entry = {
      id: `ss-${Date.now()}`,
      query: sanitizeText(req.body?.query, 100),
      listingType: sanitizeText(req.body?.listingType || 'all', 24) as 'all' | ListingItem['listingType'],
      locationId: sanitizeText(req.body?.locationId || 'all', 40),
      verifiedOnly: Boolean(req.body?.verifiedOnly),
      alertsEnabled: true,
      createdAt: new Date().toISOString(),
    };
    db.savedSearches.unshift(entry);
    persistState(db);
    sendJson(res, 201, { success: true, data: entry, error: null });
  });

  // Phone OTP sandbox (LogSmsDriver)
  app.post('/api/v1/auth/otp/request', (req, res) => {
    const phone = sanitizeText(req.body?.phone, 24);
    if (!isValidEthiopianPhone(phone)) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'INVALID_PHONE', message: 'Enter a valid Ethiopian phone (+2519... or 09...)' },
      });
    }
    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    otpStore.set(phone, { codeHash, expiresAt: Date.now() + 5 * 60_000, attempts: 0 });
    sendJson(res, 200, {
      success: true,
      data: {
        driver: 'LogSmsDriver (Sandbox — live Ethiopian SMS gateway requires credentials)',
        expiresInSec: 300,
        sandboxCode: code,
      },
      error: null,
    });
  });

  app.post('/api/v1/auth/otp/verify', (req, res) => {
    const phone = sanitizeText(req.body?.phone, 24);
    const code = sanitizeText(req.body?.code, 10);
    const entry = otpStore.get(phone);
    if (!entry || Date.now() > entry.expiresAt) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'OTP_EXPIRED', message: 'OTP expired or not requested.' } });
    }
    entry.attempts += 1;
    if (entry.attempts > 5) {
      return sendJson(res, 429, { success: false, data: null, error: { code: 'TOO_MANY_ATTEMPTS', message: 'Too many OTP attempts.' } });
    }
    const candidateHash = crypto.createHash('sha256').update(code).digest('hex');
    if (candidateHash !== entry.codeHash) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'OTP_INVALID', message: 'Incorrect verification code.' } });
    }
    otpStore.delete(phone);
    const sess = getSession(req);
    if (sess && sess.user.verificationTier === 'none') {
      sess.user.verificationTier = 'phone';
      persistUsers(users);
    }
    sendJson(res, 200, { success: true, data: { verified: true, phone }, error: null });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.get('/', async (req, res, next) => {
      if (typeof req.query.listing !== 'string' || !req.query.listing.trim()) return next();
      try {
        const raw = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, raw);
        res.status(200).type('html').send(injectListingSocialMeta(transformed, req));
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
    app.get('*', (req, res) => {
      try {
        const raw = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');
        res.status(200).type('html').send(injectListingSocialMeta(raw, req));
      } catch {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maraki Gebeya server listening on http://localhost:${PORT}`);
  });
}

startServer();
