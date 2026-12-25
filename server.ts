import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AdminUserSummary,
  ApiEnvelope,
  AppSnapshot,
  AuditLogEntry,
  AuthUser,
  BannerSettings,
  BannerSlide,
  BranchItem,
  InventoryItem,
  JobApplicationItem,
  ListingItem,
  LocationNode,
  NotificationItem,
  OrderItem,
  PaymentProofItem,
  PlanOption,
  PlatformSettings,
  ProformaLineItem,
  ProformaRequest,
  ProformaTargetType,
  ReportItem,
  ReviewItem,
  SocialChannelConfig,
  SocialPlatform,
  SocialPostQueueItem,
  SupportTicket,
  UserRole,
} from './src/types.ts';
import { DEFAULT_BANNER_SETTINGS, ETHIOPIA_LOCATIONS, createInitialSeed } from './src/data/seed.ts';
import { clampSlideDurationSec, extractYouTubeId, sanitizeBannerImageUrl } from './src/utils/youtube.ts';
import {
  MAX_PROFORMA_ITEMS,
  calculateProformaTotals,
  clampMoney,
  clampQty,
  generateProformaReference,
} from './src/utils/proforma.ts';
import { buildListingSearchText, detectRiskSignals, filterAndSortListings } from './src/utils/search.ts';
import {
  checkPaymentProofDuplicates,
  isValidEthiopianPhone,
  validateComposerInput,
} from './src/utils/format.ts';
import {
  checkMySqlHealth,
  closeMySqlPool,
  getStorageDriver,
  isMySqlConfigured,
} from './server/db/mysql.ts';
import {
  LOCKOUT_DURATION_MS,
  MAX_FAILED_LOGINS,
  SlidingWindowRateLimiter,
  buildSessionCookieHeaders,
  canAccessDashboard,
  clearSessionCookieHeaders,
  extractClientIp,
  hashPassword,
  hashToken,
  isAdminRole,
  isEnterpriseRole,
  isPublicRegisterRole,
  isSecureRequest,
  isStaffRole,
  isValidRole,
  parseCookies,
  resolvePrivateReceiptPath,
  sanitizeListingImages,
  savePrivateReceipt,
  validateCsrf,
  verifyPassword,
} from './server/security.ts';
import {
  ETHIOPIAN_PAYMENT_METHODS,
  PAYMENT_MODE,
  getPaymentGatewayStatuses,
  isValidPaymentMethod,
} from './server/payments.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, '.data');
const DB_FILE = path.join(DATA_DIR, 'maraki_state.json');
const USERS_FILE = path.join(DATA_DIR, 'maraki_users.json');
const ORDERS_FILE = path.join(DATA_DIR, 'maraki_orders.json');
const PRIVATE_META_FILE = path.join(DATA_DIR, 'maraki_private_meta.json');
const BANNER_UPLOAD_DIR = path.resolve(DATA_DIR, 'banner_uploads');

const isProd = process.env.NODE_ENV === 'production';

interface StoredUser extends AuthUser {
  passwordHash: string;
  failedLogins: number;
  lockedUntil?: string;
}

interface SessionRecord {
  userId: string;
  csrfToken: string;
  expiresAt: number;
}

interface PrivateMeta {
  receiptFiles: Record<string, string>; // paymentProofId -> stored filename inside PRIVATE_STORAGE_DIR
}

interface ResetTokenRecord {
  userId: string;
  tokenHash: string;
  expiresAt: number;
  purpose: 'password_reset' | 'email_verify';
}

declare global {
  namespace Express {
    interface Request {
      authUser?: StoredUser;
      authCsrf?: string;
      authSid?: string;
    }
  }
}

function loadJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
    }
  } catch {
    // ignore corrupt dev file and fall back safely
  }
  return fallback;
}

function saveJsonFile(filePath: string, payload: unknown): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), { encoding: 'utf-8', mode: 0o600 });
  } catch {
    // Read-only filesystem fallback — stays in memory
  }
}

function loadState(): AppSnapshot {
  const seed = createInitialSeed();
  const parsed = loadJsonFile<Partial<AppSnapshot> | null>(DB_FILE, null);
  if (parsed && Array.isArray(parsed.listings) && parsed.listings.length > 0) {
    const existingIds = new Set(parsed.listings.map((item) => item.id));
    const newSeedListings = seed.listings.filter((item) => !existingIds.has(item.id));
    const normalizedListings = parsed.listings.map((item) =>
      item.id === 'lst-1036' && item.subcategoryId === 'sub-design'
        ? { ...item, subcategoryId: 'sub-tech-repair' }
        : item
    );
    const existingLocIds = new Set(Array.isArray(parsed.locations) ? parsed.locations.map((loc) => loc.id) : []);
    const mergedLocations =
      Array.isArray(parsed.locations) && parsed.locations.length > 0
        ? [...parsed.locations, ...seed.locations.filter((loc) => !existingLocIds.has(loc.id))]
        : seed.locations;
    const merged: AppSnapshot = {
      ...seed,
      ...parsed,
      listings: [...normalizedListings, ...newSeedListings],
      locations: mergedLocations,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : seed.notifications,
      jobApplications: Array.isArray(parsed.jobApplications) ? parsed.jobApplications : seed.jobApplications,
      notificationPrefs: parsed.notificationPrefs ?? seed.notificationPrefs,
      plans: Array.isArray(parsed.plans) && parsed.plans.length > 0 ? parsed.plans : seed.plans,
      platformSettings: parsed.platformSettings?.socialChannels
        ? {
            plansEnabled: typeof parsed.platformSettings.plansEnabled === 'boolean' ? parsed.platformSettings.plansEnabled : seed.platformSettings.plansEnabled,
            socialAutoQueue: typeof parsed.platformSettings.socialAutoQueue === 'boolean' ? parsed.platformSettings.socialAutoQueue : seed.platformSettings.socialAutoQueue,
            socialChannels: parsed.platformSettings.socialChannels,
            bannerSettings: parsed.platformSettings.bannerSettings && Array.isArray(parsed.platformSettings.bannerSettings.slides)
              ? {
                  autoSlideEnabled: typeof parsed.platformSettings.bannerSettings.autoSlideEnabled === 'boolean'
                    ? parsed.platformSettings.bannerSettings.autoSlideEnabled
                    : DEFAULT_BANNER_SETTINGS.autoSlideEnabled,
                  slideIntervalSec: clampSlideDurationSec(
                    parsed.platformSettings.bannerSettings.slideIntervalSec,
                    DEFAULT_BANNER_SETTINGS.slideIntervalSec
                  ),
                  includeLatestListings: typeof parsed.platformSettings.bannerSettings.includeLatestListings === 'boolean'
                    ? parsed.platformSettings.bannerSettings.includeLatestListings
                    : DEFAULT_BANNER_SETTINGS.includeLatestListings,
                  latestListingsCount: Math.max(
                    1,
                    Math.min(10, Math.round(Number(parsed.platformSettings.bannerSettings.latestListingsCount) || DEFAULT_BANNER_SETTINGS.latestListingsCount))
                  ),
                  slides: parsed.platformSettings.bannerSettings.slides,
                }
              : DEFAULT_BANNER_SETTINGS,
          }
        : seed.platformSettings,
      socialQueue: Array.isArray(parsed.socialQueue) ? parsed.socialQueue : seed.socialQueue,
      proformaRequests: Array.isArray(parsed.proformaRequests)
        ? parsed.proformaRequests
        : seed.proformaRequests ?? [],
    };
    if (newSeedListings.length > 0) saveJsonFile(DB_FILE, merged);
    return merged;
  }
  saveJsonFile(DB_FILE, seed);
  return seed;
}

function persistState(snapshot: AppSnapshot): void {
  saveJsonFile(DB_FILE, snapshot);
}

function loadUsers(): StoredUser[] {
  const raw = loadJsonFile<Partial<StoredUser>[]>(USERS_FILE, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((u): u is Partial<StoredUser> & { id: string; email: string; passwordHash: string } =>
      Boolean(u && typeof u.id === 'string' && typeof u.email === 'string' && typeof u.passwordHash === 'string')
    )
    .map((u) => ({
      id: u.id,
      name: u.name || 'User',
      email: u.email.toLowerCase(),
      phone: u.phone || '+251900000000',
      role: u.role && isValidRole(u.role) ? u.role : 'buyer',
      verificationTier: u.verificationTier || 'none',
      marketingConsent: Boolean(u.marketingConsent),
      emailVerified: Boolean(u.emailVerified),
      phoneVerified: Boolean(u.phoneVerified),
      createdAt: u.createdAt || new Date().toISOString(),
      passwordHash: u.passwordHash,
      failedLogins: Number(u.failedLogins || 0),
      lockedUntil: u.lockedUntil,
    }));
}

function persistUsers(list: StoredUser[]): void {
  saveJsonFile(USERS_FILE, list);
}

function publicUser(u: StoredUser): AuthUser {
  const { passwordHash: _ignored, failedLogins: _fl, lockedUntil: _lu, ...rest } = u;
  return rest;
}

function adminUserSummary(u: StoredUser): AdminUserSummary {
  const { passwordHash: _ignored, ...rest } = u;
  return rest;
}

let db: AppSnapshot = loadState();
const users: StoredUser[] = loadUsers();
const orders: OrderItem[] = loadJsonFile<OrderItem[]>(ORDERS_FILE, []);
const privateMeta: PrivateMeta = loadJsonFile<PrivateMeta>(PRIVATE_META_FILE, { receiptFiles: {} });

function bootstrapEnvAdmin(): void {
  const adminEmail = process.env.ADMIN_INITIAL_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD ?? '';
  if (!adminEmail || adminPassword.length < 10) return;
  if (users.some((u) => u.email === adminEmail)) return;
  const adminUser: StoredUser = {
    id: `usr-admin-${crypto.randomUUID().slice(0, 8)}`,
    name: 'Maraki Super Admin',
    email: adminEmail,
    phone: '+251911000001',
    role: 'super_admin',
    verificationTier: 'business_tin',
    marketingConsent: false,
    emailVerified: true,
    phoneVerified: true,
    passwordHash: hashPassword(adminPassword),
    failedLogins: 0,
    createdAt: new Date().toISOString(),
  };
  users.push(adminUser);
  persistUsers(users);
  console.log('Initialized administrator account from ADMIN_INITIAL_EMAIL environment variable.');
}

function hasAnyAdminAccount(): boolean {
  return users.some((u) => isAdminRole(u.role));
}

const sessions = new Map<string, SessionRecord>();
const idempotencyStore = new Map<string, ListingItem>();
const viewDedup = new Map<string, number>();
const otpStore = new Map<string, { codeHash: string; expiresAt: number; attempts: number }>();
const resetTokens = new Map<string, ResetTokenRecord>();

const authLimiter = new SlidingWindowRateLimiter();
const uploadLimiter = new SlidingWindowRateLimiter();
const otpLimiter = new SlidingWindowRateLimiter();
const writeLimiter = new SlidingWindowRateLimiter();

function sendJson<T>(res: express.Response, status: number, payload: ApiEnvelope<T>): void {
  res.status(status).json(payload);
}

function sanitizeText(val: unknown, maxLen = 2000): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function appendAudit(
  actor: string,
  action: string,
  entityType: string,
  entityId: string,
  detail: string,
  meta?: { actorUserId?: string; ipAddress?: string; result?: 'success' | 'denied' | 'failed' }
): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    actorUserId: meta?.actorUserId,
    action,
    entityType,
    entityId,
    detail,
    ipAddress: meta?.ipAddress,
    result: meta?.result ?? 'success',
    createdAt: new Date().toISOString(),
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 400) db.auditLogs.length = 400;
  return entry;
}

const sseClients = new Set<express.Response>();

function broadcastSseEvent(event: string, data: unknown): void {
  const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(frame);
    } catch {
      sseClients.delete(client);
    }
  }
}

function buildPublicListingAlerts(limit = 20): NotificationItem[] {
  const livePublic = db.notifications.filter((n) => n.isPublic && n.listingId);
  const seenListingIds = new Set(livePublic.map((n) => n.listingId!));
  const recentSeeded: NotificationItem[] = [...db.listings]
    .filter((l) => l.status === 'active' && !seenListingIds.has(l.id))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .map((l) => ({
      id: `pub-lst-${l.id}`,
      title: l.titleAm || l.title,
      body: `${l.locationLabel} · ${new Intl.NumberFormat('en-US').format(l.priceEtb)} ETB`,
      channel: 'in_app',
      read: false,
      isPublic: true,
      listingId: l.id,
      listingCode: l.listingCode,
      listingType: l.listingType,
      priceEtb: l.priceEtb,
      locationLabel: l.locationLabel,
      createdAt: l.createdAt,
    }));
  return [...livePublic, ...recentSeeded]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

function pushNotification(
  title: string,
  body: string,
  channel: NotificationItem['channel'] = 'in_app',
  meta?: Partial<Pick<NotificationItem, 'isPublic' | 'listingId' | 'listingCode' | 'listingType' | 'priceEtb' | 'locationLabel'>>
): NotificationItem {
  const item: NotificationItem = {
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    body,
    channel,
    read: false,
    ...meta,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(item);
  if (db.notifications.length > 100) db.notifications.length = 100;
  return item;
}

function getSession(req: express.Request): { sid: string; user: StoredUser; csrfToken: string } | null {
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
  return { sid, user, csrfToken: sess.csrfToken };
}

function createSessionCookie(req: express.Request, res: express.Response, userId: string): string {
  const sid = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const maxAgeSec = 7 * 86400;
  sessions.set(sid, { userId, csrfToken, expiresAt: Date.now() + maxAgeSec * 1000 });
  res.setHeader('Set-Cookie', buildSessionCookieHeaders(sid, csrfToken, maxAgeSec, isSecureRequest(req)));
  return csrfToken;
}

function invalidateUserSessions(userId: string): void {
  for (const [sid, record] of sessions.entries()) {
    if (record.userId === userId) sessions.delete(sid);
  }
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const sess = getSession(req);
  if (!sess) {
    sendJson(res, 401, {
      success: false,
      data: null,
      error: { code: 'AUTH_REQUIRED', message: 'Please sign in to continue.' },
    });
    return;
  }
  req.authUser = sess.user;
  req.authCsrf = sess.csrfToken;
  req.authSid = sess.sid;

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
  if (isMutation && !validateCsrf(req, sess.csrfToken)) {
    appendAudit(sess.user.name, 'CSRF_REJECTED', 'http', req.path, `Blocked ${req.method} ${req.path}`, {
      actorUserId: sess.user.id,
      ipAddress: extractClientIp(req),
      result: 'denied',
    });
    persistState(db);
    sendJson(res, 403, {
      success: false,
      data: null,
      error: { code: 'CSRF_INVALID', message: 'Security token missing or invalid. Refresh and try again.' },
    });
    return;
  }
  next();
}

function requireRoles(allowedRoles: readonly UserRole[], actionLabel: string) {
  return (req: express.Request, res: express.Response, next: express.NextFunction): void => {
    const user = req.authUser;
    if (!user || !allowedRoles.includes(user.role)) {
      appendAudit(user?.name || 'Anonymous', 'ACCESS_DENIED', 'route', req.path, `Role=${user?.role || 'none'} denied ${actionLabel}`, {
        actorUserId: user?.id,
        ipAddress: extractClientIp(req),
        result: 'denied',
      });
      persistState(db);
      sendJson(res, 403, {
        success: false,
        data: null,
        error: { code: 'FORBIDDEN', message: `You do not have permission to ${actionLabel}.` },
      });
      return;
    }
    next();
  };
}

const requireStaff = requireRoles(['super_admin', 'admin', 'moderator'], 'access moderation tools');
const requireAdmin = requireRoles(['super_admin', 'admin'], 'access administrator controls');
const requireEnterpriseOrAdmin = requireRoles(
  ['enterprise', 'merchant', 'admin', 'super_admin'],
  'manage enterprise branches and inventory'
);

function sanitizedSnapshotForCaller(caller: StoredUser | null): AppSnapshot {
  const isStaff = caller ? isStaffRole(caller.role) : false;
  const isEnt = caller ? isEnterpriseRole(caller.role) : false;
  const canDash = caller ? canAccessDashboard(caller.role) : false;
  const publicProofs: PaymentProofItem[] = isStaff
    ? db.paymentProofs.map((p) => ({
        ...p,
        receiptAttached: Boolean(privateMeta.receiptFiles[p.id]),
      }))
    : caller
      ? db.paymentProofs
          .filter((p) => p.userId === caller.id)
          .map((p) => ({ ...p, receiptAttached: Boolean(privateMeta.receiptFiles[p.id]) }))
      : [];

  const ownJobIds =
    caller && !isStaff
      ? new Set(db.listings.filter((l) => l.userId === caller.id && l.listingType === 'jobs').map((l) => l.id))
      : null;

  return {
    ...db,
    paymentProofs: publicProofs,
    verifications: isStaff ? db.verifications : caller ? db.verifications.filter((v) => v.userId === caller.id) : [],
    auditLogs: isStaff ? db.auditLogs : [],
    reports: isStaff ? db.reports : [],
    tickets: isStaff ? db.tickets : [],
    inventory: isEnt ? db.inventory : [],
    stockMovements: isEnt ? db.stockMovements : [],
    jobApplications: isStaff
      ? db.jobApplications
      : ownJobIds && canDash
        ? db.jobApplications.filter((a) => ownJobIds.has(a.listingId))
        : [],
    notifications: isStaff ? db.notifications : buildPublicListingAlerts(20),
    messages: caller ? db.messages : [],
    plans: isStaff
      ? db.plans
      : db.platformSettings.plansEnabled
        ? db.plans.filter((p) => p.active !== false)
        : [],
    platformSettings: isStaff
      ? {
          ...db.platformSettings,
          bannerSettings: db.platformSettings.bannerSettings ?? DEFAULT_BANNER_SETTINGS,
        }
      : {
          plansEnabled: db.platformSettings.plansEnabled,
          socialAutoQueue: false,
          socialChannels: [],
          bannerSettings: db.platformSettings.bannerSettings ?? DEFAULT_BANNER_SETTINGS,
        },
    socialQueue: isStaff ? db.socialQueue : [],
    proformaRequests: isStaff
      ? (db.proformaRequests ?? [])
      : caller
        ? (db.proformaRequests ?? []).filter(
            (p) => p.sellerId === caller.id || p.requesterId === caller.id
          )
        : [],
  };
}

const VALID_SOCIAL_PLATFORMS: SocialPlatform[] = ['telegram', 'facebook', 'instagram', 'tiktok'];

function sanitizeSafeExternalUrl(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid url
  }
  return '';
}

function buildSocialCaptionFromListing(item: ListingItem): string {
  const priceText = `${new Intl.NumberFormat('en-US').format(item.priceEtb)} ብር (ETB)`;
  const titleLine = item.titleAm ? `${item.titleAm}\n${item.title}` : item.title;
  const tagMap: Record<ListingItem['listingType'], string> = {
    sales: '#ሽያጭ #SalesEthiopia',
    rentals: '#ኪራይ #RentAddis',
    services: '#አገልግሎት #ServicesEthiopia',
    jobs: '#ስራ #EthiopiaJobs',
    logistics: '#ጭነት #LogisticsEthiopia',
    books: '#መፅሃፍት #EthiopianBooks',
  };
  return [
    `🛍️ ማራኪ ገበያ — ${item.listingCode}`,
    titleLine,
    `💰 ዋጋ: ${priceText}${item.negotiable ? ' (ተደራዳሪ)' : ''}`,
    `📍 ቦታ: ${item.locationLabel}`,
    item.seller?.phone ? `📞 ስልክ: ${item.seller.phone}` : '',
    `🔗 ዝርዝር: https://maraki-gebeya.ai.studio/?listing=${encodeURIComponent(item.listingCode)}`,
    `#ማራኪገበያ #MarakiGebeya ${tagMap[item.listingType]}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function enqueueSocialPostForListing(item: ListingItem): SocialPostQueueItem {
  const now = new Date().toISOString();
  const entry: SocialPostQueueItem = {
    id: `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    listingId: item.id,
    listingCode: item.listingCode,
    title: item.titleAm || item.title,
    caption: buildSocialCaptionFromListing(item),
    imageUrl: item.images?.[0],
    listingUrl: `https://maraki-gebeya.ai.studio/?listing=${encodeURIComponent(item.listingCode)}`,
    platforms: {
      telegram: 'pending',
      facebook: 'pending',
      instagram: 'pending',
      tiktok: 'pending',
    },
    createdAt: now,
    updatedAt: now,
  };
  db.socialQueue.unshift(entry);
  if (db.socialQueue.length > 100) db.socialQueue.length = 100;
  return entry;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function injectListingSocialMeta(html: string, req: express.Request): string {
  const base = `${req.protocol}://${req.get('host')}`;
  const code = typeof req.query.listing === 'string' ? req.query.listing.trim() : '';
  const listing = code ? db.listings.find((l) => l.listingCode.toLowerCase() === code.toLowerCase()) : undefined;
  if (!listing) {
    return html.replace('</head>', `<link rel="canonical" href="${escapeXml(base)}/" /></head>`);
  }
  const title = escapeXml(
    `${listing.title} (${new Intl.NumberFormat('en-US').format(listing.priceEtb)} ETB) | Maraki Gebeya`
  );
  const desc = escapeXml(listing.description.slice(0, 158));
  const url = escapeXml(`${base}/?listing=${encodeURIComponent(listing.listingCode)}`);
  const imgRaw = listing.images[0]
    ? listing.images[0].startsWith('http')
      ? listing.images[0]
      : `${base}${listing.images[0]}`
    : '';
  const imgTag = imgRaw
    ? `<meta property="og:image" content="${escapeXml(imgRaw)}" /><meta name="twitter:image" content="${escapeXml(imgRaw)}" />`
    : '';
  return html
    .replace(/<title>.*?<\/title>/i, `<title>${title}</title>`)
    .replace(/<meta\s+name="description"\s+content=".*?"\s*\/>/i, `<meta name="description" content="${desc}" />`)
    .replace(/<meta\s+property="og:title"\s+content=".*?"\s*\/>/i, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta\s+property="og:description"\s+content=".*?"\s*\/>/i, `<meta property="og:description" content="${desc}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content=".*?"\s*\/>/i, `<meta name="twitter:title" content="${title}" />`)
    .replace(/<meta\s+name="twitter:description"\s+content=".*?"\s*\/>/i, `<meta name="twitter:description" content="${desc}" />`)
    .replace('</head>', `<link rel="canonical" href="${url}" /><meta property="og:url" content="${url}" />${imgTag}</head>`);
}

async function startServer(): Promise<void> {
  const storageDriver = getStorageDriver();
  if (storageDriver === 'mysql') {
    const health = await checkMySqlHealth();
    if (!health.connected) {
      throw new Error(
        `STORAGE_DRIVER=mysql is active, but MySQL connection failed: ${health.error || 'unknown error'}. Configure MYSQL_HOST/MYSQL_DATABASE/MYSQL_USER/MYSQL_PASSWORD or set STORAGE_DRIVER=json_dev for local sandbox testing.`
      );
    }
    console.log(`Connected to MySQL (${health.database || 'unknown'}) version ${health.serverVersion || 'unknown'}`);
  } else {
    console.warn(
      'Running with STORAGE_DRIVER=json_dev (local JSON persistence). Set MYSQL_* env vars and STORAGE_DRIVER=mysql for production MySQL.'
    );
  }

  bootstrapEnvAdmin();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProd && isSecureRequest(req)) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Health & Readiness endpoint (honest runtime status, zero secrets)
  app.get('/api/v1/health', async (_req, res) => {
    const mysql = await checkMySqlHealth();
    sendJson(res, 200, {
      success: true,
      data: {
        status: 'ok',
        uptimeSec: Math.round(process.uptime()),
        storageDriver: getStorageDriver(),
        mysql,
        paymentMode: PAYMENT_MODE,
        paymentGateways: getPaymentGatewayStatuses(),
        adminConfigured: hasAnyAdminAccount(),
      },
      error: null,
    });
  });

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
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeXml(base)}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url><url><loc>${escapeXml(base)}/?view=plans</loc><changefreq>monthly</changefreq><priority>0.6</priority></url><url><loc>${escapeXml(base)}/?view=directory</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>${urls}</urlset>`
      );
  });

  // Auth status & one-time first-run admin setup
  app.get('/api/v1/auth/status', (_req, res) => {
    const envAdminSet = Boolean(process.env.ADMIN_INITIAL_PASSWORD && process.env.ADMIN_INITIAL_PASSWORD.length >= 10);
    sendJson(res, 200, {
      success: true,
      data: {
        adminSetupRequired: !hasAnyAdminAccount() && !envAdminSet,
        storageDriver: getStorageDriver(),
        mysqlConfigured: isMySqlConfigured(),
      },
      error: null,
    });
  });

  app.post('/api/v1/auth/setup-admin', (req, res) => {
    const envAdminSet = Boolean(process.env.ADMIN_INITIAL_PASSWORD && process.env.ADMIN_INITIAL_PASSWORD.length >= 10);
    if (hasAnyAdminAccount() || envAdminSet) {
      return sendJson(res, 403, {
        success: false,
        data: null,
        error: { code: 'SETUP_LOCKED', message: 'Administrator setup has already been completed.' },
      });
    }
    const name = sanitizeText(req.body?.name, 80);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 24);
    const password = String(req.body?.password ?? '');
    if (name.length < 2 || !email.includes('@') || !isValidEthiopianPhone(phone) || password.length < 10) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Enter a valid name, email, Ethiopian phone (+2519/09...), and a strong password (min 10 chars).',
        },
      });
    }
    const adminUser: StoredUser = {
      id: `usr-admin-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone,
      role: 'super_admin',
      verificationTier: 'business_tin',
      marketingConsent: false,
      emailVerified: true,
      phoneVerified: false,
      passwordHash: hashPassword(password),
      failedLogins: 0,
      createdAt: new Date().toISOString(),
    };
    users.push(adminUser);
    persistUsers(users);
    const csrfToken = createSessionCookie(req, res, adminUser.id);
    appendAudit(name, 'INITIAL_ADMIN_CLAIMED', 'user', adminUser.id, 'First-run super administrator created', {
      actorUserId: adminUser.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 201, { success: true, data: { user: publicUser(adminUser), csrfToken }, error: null });
  });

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
    const ip = extractClientIp(req);
    const rate = authLimiter.allow(`reg:${ip}`, 10, 15 * 60_000);
    if (!rate.ok) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return sendJson(res, 429, {
        success: false,
        data: null,
        error: { code: 'RATE_LIMITED', message: `Too many registrations. Try again in ${rate.retryAfterSec}s.` },
      });
    }

    const name = sanitizeText(req.body?.name, 80);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 24);
    const password = String(req.body?.password ?? '');
    const requestedRole = sanitizeText(req.body?.role || 'buyer', 32).toLowerCase();
    const marketingConsent = Boolean(req.body?.marketingConsent);

    if (!isPublicRegisterRole(requestedRole)) {
      appendAudit(email || 'Anonymous', 'PRIVILEGED_ROLE_REGISTER_BLOCKED', 'user', 'pending', `Blocked role=${requestedRole}`, {
        ipAddress: ip,
        result: 'denied',
      });
      persistState(db);
      return sendJson(res, 403, {
        success: false,
        data: null,
        error: {
          code: 'ROLE_FORBIDDEN',
          message: 'Public registration cannot assign administrator or moderator roles.',
        },
      });
    }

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
      id: `usr-${crypto.randomUUID().slice(0, 12)}`,
      name,
      email,
      phone,
      role: requestedRole,
      verificationTier: 'none',
      marketingConsent,
      emailVerified: false,
      phoneVerified: false,
      passwordHash: hashPassword(password),
      failedLogins: 0,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    persistUsers(users);
    const csrfToken = createSessionCookie(req, res, newUser.id);
    appendAudit(name, 'USER_REGISTERED', 'user', newUser.id, `Registered role=${requestedRole}`, {
      actorUserId: newUser.id,
      ipAddress: ip,
      result: 'success',
    });
    pushNotification('Welcome to Maraki Gebeya', `Account created for ${name}. Verify your phone to build buyer trust.`);
    persistState(db);
    sendJson(res, 201, { success: true, data: { user: publicUser(newUser), csrfToken }, error: null });
  });

  app.post('/api/v1/auth/login', (req, res) => {
    const ip = extractClientIp(req);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = String(req.body?.password ?? '');

    const rate = authLimiter.allow(`login:${ip}`, 15, 5 * 60_000);
    if (!rate.ok) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return sendJson(res, 429, {
        success: false,
        data: null,
        error: { code: 'RATE_LIMITED', message: `Too many sign-in attempts. Wait ${rate.retryAfterSec}s.` },
      });
    }

    const user = users.find((u) => u.email === email);
    if (user && user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      const waitMin = Math.max(1, Math.ceil((new Date(user.lockedUntil).getTime() - Date.now()) / 60_000));
      appendAudit(user.name, 'LOGIN_BLOCKED_LOCKED', 'user', user.id, `Account locked (${waitMin}m remaining)`, {
        actorUserId: user.id,
        ipAddress: ip,
        result: 'denied',
      });
      persistState(db);
      return sendJson(res, 423, {
        success: false,
        data: null,
        error: {
          code: 'ACCOUNT_LOCKED',
          message: `Account temporarily locked after repeated failures. Try again in ${waitMin} minute(s).`,
        },
      });
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      if (user) {
        user.failedLogins = (user.failedLogins || 0) + 1;
        if (user.failedLogins >= MAX_FAILED_LOGINS) {
          user.lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString();
          appendAudit(user.name, 'ACCOUNT_LOCKED', 'user', user.id, `Locked for 15 min after ${user.failedLogins} failed logins`, {
            actorUserId: user.id,
            ipAddress: ip,
            result: 'failed',
          });
        } else {
          appendAudit(user.name, 'LOGIN_FAILED', 'user', user.id, `Failed attempt ${user.failedLogins}/${MAX_FAILED_LOGINS}`, {
            actorUserId: user.id,
            ipAddress: ip,
            result: 'failed',
          });
        }
        persistUsers(users);
        persistState(db);
      }
      return sendJson(res, 401, {
        success: false,
        data: null,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      });
    }

    user.failedLogins = 0;
    user.lockedUntil = undefined;
    persistUsers(users);
    const csrfToken = createSessionCookie(req, res, user.id);
    appendAudit(user.name, 'USER_LOGIN', 'user', user.id, 'Authenticated via scrypt session cookie', {
      actorUserId: user.id,
      ipAddress: ip,
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: { user: publicUser(user), csrfToken }, error: null });
  });

  app.post('/api/v1/auth/logout', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies.mg_sid) sessions.delete(cookies.mg_sid);
    res.setHeader('Set-Cookie', clearSessionCookieHeaders(isSecureRequest(req)));
    sendJson(res, 200, { success: true, data: { loggedOut: true }, error: null });
  });

  // Password Reset (hashed single-use token, 30 min TTL)
  app.post('/api/v1/auth/password-reset/request', (req, res) => {
    const ip = extractClientIp(req);
    const rate = authLimiter.allow(`reset:${ip}`, 6, 15 * 60_000);
    if (!rate.ok) {
      return sendJson(res, 429, {
        success: false,
        data: null,
        error: { code: 'RATE_LIMITED', message: 'Too many reset requests. Please wait before trying again.' },
      });
    }
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const user = users.find((u) => u.email === email);
    const smtpConfigured = Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim());
    let sandboxToken: string | undefined;

    if (user) {
      const rawToken = crypto.randomBytes(20).toString('hex');
      resetTokens.set(hashToken(rawToken), {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: Date.now() + 30 * 60_000,
        purpose: 'password_reset',
      });
      appendAudit(user.name, 'PASSWORD_RESET_REQUESTED', 'user', user.id, 'Single-use reset token issued', {
        actorUserId: user.id,
        ipAddress: ip,
        result: 'success',
      });
      persistState(db);
      if (!smtpConfigured && !isProd) {
        sandboxToken = rawToken;
      }
    }

    sendJson(res, 200, {
      success: true,
      data: {
        driver: smtpConfigured ? 'SMTP' : 'LogEmailDriver (Sandbox — configure SMTP_* for email delivery)',
        message: 'If an account matches that email, reset instructions have been issued.',
        ...(sandboxToken ? { sandboxToken } : {}),
      },
      error: null,
    });
  });

  app.post('/api/v1/auth/password-reset/confirm', (req, res) => {
    const token = sanitizeText(req.body?.token, 128);
    const newPassword = String(req.body?.newPassword ?? '');
    if (token.length < 16 || newPassword.length < 8) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Provide a valid reset token and password (min 8 chars).' },
      });
    }
    const key = hashToken(token);
    const rec = resetTokens.get(key);
    if (!rec || rec.purpose !== 'password_reset' || Date.now() > rec.expiresAt) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'INVALID_TOKEN', message: 'Reset token is invalid or expired.' },
      });
    }
    const user = users.find((u) => u.id === rec.userId);
    if (!user) {
      resetTokens.delete(key);
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Account not found.' } });
    }
    user.passwordHash = hashPassword(newPassword);
    user.failedLogins = 0;
    user.lockedUntil = undefined;
    resetTokens.delete(key);
    invalidateUserSessions(user.id);
    persistUsers(users);
    appendAudit(user.name, 'PASSWORD_RESET_COMPLETED', 'user', user.id, 'Password updated and old sessions revoked', {
      actorUserId: user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: { reset: true }, error: null });
  });

  // Payment Methods (100% Manual Verification Only)
  app.get('/api/v1/payments/methods', (_req, res) => {
    sendJson(res, 200, {
      success: true,
      data: {
        paymentMode: PAYMENT_MODE,
        methods: ETHIOPIAN_PAYMENT_METHODS,
        gateways: getPaymentGatewayStatuses(),
      },
      error: null,
    });
  });

  // Real-time Server-Sent Events (SSE) for instant new-listing alerts to buyers & guests
  app.get('/api/v1/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Public new-listing notifications (safe for guests/buyers — zero private data)
  app.get('/api/v1/notifications/public', (req, res) => {
    const typeFilter = sanitizeText(req.query.type || 'all', 24);
    const all = buildPublicListingAlerts(30);
    const filtered = typeFilter && typeFilter !== 'all' ? all.filter((n) => n.listingType === typeFilter) : all;
    sendJson(res, 200, {
      success: true,
      data: filtered,
      meta: { total: filtered.length },
      error: null,
    });
  });

  // Bootstrap state (sensitive queues strictly filtered by caller role)
  app.get('/api/v1/bootstrap', (req, res) => {
    const sess = getSession(req);
    const snapshot = sanitizedSnapshotForCaller(sess?.user ?? null);
    sendJson(res, 200, {
      success: true,
      data: snapshot,
      meta: { total: snapshot.listings.length },
      error: null,
    });
  });

  // Listings Search & Filter
  app.get('/api/v1/listings', (req, res) => {
    const query = sanitizeText(req.query.q, 120);
    const listingType = sanitizeText(req.query.type || 'all', 24) as 'all' | ListingItem['listingType'];
    const subcategoryId = sanitizeText(req.query.subcategory || 'all', 40);
    const locationId = sanitizeText(req.query.location || 'all', 40);
    const locationQuery = sanitizeText(req.query.locationQuery || req.query.locationText || '', 120);
    const condition = sanitizeText(req.query.condition || 'all', 24);
    const verifiedOnly = req.query.verified === 'true';
    const sellerId = sanitizeText(req.query.sellerId || '', 60) || undefined;
    const shopsOnly = req.query.shopsOnly === 'true';
    const sortBy = sanitizeText(req.query.sort || 'newest', 24) as
      | 'newest'
      | 'price_asc'
      | 'price_desc'
      | 'most_viewed';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const page = Math.max(1, Number(req.query.page || 1));
    const perPage = Math.min(50, Math.max(1, Number(req.query.per_page || 24)));

    const filtered = filterAndSortListings(
      db.listings,
      {
        query,
        listingType,
        subcategoryId,
        locationId,
        locationQuery: locationQuery || undefined,
        condition,
        verifiedOnly,
        shopsOnly,
        sellerId,
        minPrice,
        maxPrice,
        sortBy,
      },
      db.locations
    );
    const start = (page - 1) * perPage;
    sendJson(res, 200, {
      success: true,
      data: filtered.slice(start, start + perPage),
      meta: { page, per_page: perPage, total: filtered.length },
      error: null,
    });
  });

  // Create Listing (Authenticated, CSRF-checked, Image MIME/magic-byte validated)
  app.post('/api/v1/listings', requireAuth, (req, res) => {
    const user = req.authUser!;
    const ip = extractClientIp(req);
    const rate = writeLimiter.allow(`post-lst:${user.id}`, 20, 10 * 60_000);
    if (!rate.ok) {
      return sendJson(res, 429, {
        success: false,
        data: null,
        error: { code: 'RATE_LIMITED', message: 'Posting limit reached. Please wait a moment.' },
      });
    }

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
    const subcategoryLabel = sanitizeText(req.body?.subcategoryLabel || req.body?.customSubcategory || '', 80) || undefined;
    const locationId = sanitizeText(req.body?.locationId, 40);
    const customLocationLabel = sanitizeText(req.body?.locationLabel || req.body?.customLocation || '', 120);
    const priceEtb = Number(req.body?.priceEtb ?? 0);
    const negotiable = Boolean(req.body?.negotiable);

    const fieldErrors = validateComposerInput({ title, description, priceEtb, listingType, locationId });
    const matchedLoc = db.locations.find((l) => l.id === locationId) ?? ETHIOPIA_LOCATIONS.find((l) => l.id === locationId);
    if ((locationId === 'loc-custom' || !matchedLoc) && customLocationLabel.length < 2) {
      fieldErrors.locationId = 'Select a location or enter a custom area (at least 2 characters).';
    }
    if (
      listingType === 'books' &&
      /\b(pdf|epub|ebook|e-book|kindle|digital download|soft copy|softcopy)\b/i.test(`${title} ${description}`)
    ) {
      fieldErrors.title = 'Printed physical books only — digital/PDF/eBook files are not allowed.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Please correct the highlighted fields.', fields: fieldErrors },
      });
    }

    const { images, rejectedCount } = sanitizeListingImages(req.body?.images);
    if (rejectedCount > 0 && images.length === 0 && Array.isArray(req.body?.images) && req.body.images.length > 0) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'INVALID_IMAGE', message: 'Only JPEG, PNG, or WebP images up to 2MB are allowed.' },
      });
    }

    const nextNum = 1043 + db.listings.length;
    const now = new Date().toISOString();
    const riskSignals = detectRiskSignals({
      title,
      description,
      priceEtb,
      existingTitles: db.listings.map((l) => l.title),
    });

    const newListing: ListingItem = {
      id: `lst-${nextNum}-${Date.now().toString(36).slice(-3)}`,
      listingCode: `MG-${nextNum}`,
      userId: user.id,
      seller: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        verificationTier: user.verificationTier,
        memberSince: user.createdAt.slice(0, 7),
        responseRate: 100,
        rating: 5.0,
        reviewCount: 0,
      },
      categoryId,
      subcategoryId: subcategoryId || (subcategoryLabel ? 'sub-custom' : undefined),
      subcategoryLabel: subcategoryId === 'sub-custom' || (!subcategoryId && subcategoryLabel) ? subcategoryLabel : undefined,
      listingType,
      status: riskSignals.includes('suspicious_external_link_or_prepayment') ? 'flagged' : 'active',
      title,
      description,
      priceEtb: Number.isFinite(priceEtb) ? Math.max(0, Math.round(priceEtb)) : 0,
      negotiable,
      locationId: matchedLoc ? matchedLoc.id : 'loc-custom',
      locationLabel: matchedLoc ? matchedLoc.labelEn : customLocationLabel || 'Addis Ababa · Bole',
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
      user.name,
      riskSignals.length ? 'LISTING_RISK_FLAGGED' : 'LISTING_PUBLISHED',
      'listing',
      newListing.id,
      `Published ${newListing.listingCode}: ${newListing.title}`,
      { actorUserId: user.id, ipAddress: ip, result: 'success' }
    );
    const notif = pushNotification(
      newListing.title,
      `${newListing.locationLabel} · ${new Intl.NumberFormat('en-US').format(newListing.priceEtb)} ETB`,
      'in_app',
      newListing.status === 'active'
        ? {
            isPublic: true,
            listingId: newListing.id,
            listingCode: newListing.listingCode,
            listingType: newListing.listingType,
            priceEtb: newListing.priceEtb,
            locationLabel: newListing.locationLabel,
          }
        : undefined
    );
    if (newListing.status === 'active') {
      broadcastSseEvent('new_listing', notif);
      if (db.platformSettings.socialAutoQueue) {
        enqueueSocialPostForListing(newListing);
      }
    }
    if (idempotencyKey) idempotencyStore.set(idempotencyKey, newListing);
    persistState(db);

    sendJson(res, 201, { success: true, data: newListing, error: null });
  });

  // Edit Listing (Owner or Staff only + 409 Conflict detection)
  app.put('/api/v1/listings/:id', requireAuth, (req, res) => {
    const user = req.authUser!;
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    if (item.userId !== user.id && !isStaffRole(user.role)) {
      appendAudit(user.name, 'LISTING_EDIT_DENIED', 'listing', item.id, 'Cross-user edit blocked', {
        actorUserId: user.id,
        ipAddress: extractClientIp(req),
        result: 'denied',
      });
      persistState(db);
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'You can only edit your own listings.' } });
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
    if (
      item.listingType === 'books' &&
      /\b(pdf|epub|ebook|e-book|kindle|digital download|soft copy|softcopy)\b/i.test(`${title} ${description}`)
    ) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Printed physical books only — digital/PDF/eBook files are not allowed.' },
      });
    }

    const priceEtb = Number(req.body?.priceEtb ?? item.priceEtb);
    const locationId = sanitizeText(req.body?.locationId || item.locationId, 40);
    const customLocationLabel = sanitizeText(req.body?.locationLabel || req.body?.customLocation || '', 120);
    const loc = db.locations.find((l) => l.id === locationId) ?? ETHIOPIA_LOCATIONS.find((l) => l.id === locationId);

    item.title = title;
    item.description = description;
    item.priceEtb = Number.isFinite(priceEtb) ? Math.max(0, Math.round(priceEtb)) : item.priceEtb;
    item.negotiable = Boolean(req.body?.negotiable ?? item.negotiable);
    if (loc) {
      item.locationId = loc.id;
      item.locationLabel = loc.labelEn;
    } else if (customLocationLabel.length >= 2) {
      item.locationId = 'loc-custom';
      item.locationLabel = customLocationLabel;
    } else if (locationId === 'loc-custom' && item.locationId === 'loc-custom') {
      // Preserve existing custom location label when none provided on partial update
      item.locationId = 'loc-custom';
    } else {
      item.locationId = locationId;
    }
    if (typeof req.body?.subcategoryId === 'string' || typeof req.body?.subcategoryLabel === 'string') {
      const nextSubId = sanitizeText(req.body?.subcategoryId || '', 40) || undefined;
      const nextSubLabel = sanitizeText(req.body?.subcategoryLabel || req.body?.customSubcategory || '', 80) || undefined;
      if (nextSubId === 'sub-custom' || (!nextSubId && nextSubLabel)) {
        item.subcategoryId = 'sub-custom';
        item.subcategoryLabel = nextSubLabel;
      } else {
        item.subcategoryId = nextSubId;
        item.subcategoryLabel = undefined;
      }
    }
    if (typeof req.body?.attributes === 'object' && req.body.attributes) item.attributes = req.body.attributes;
    if (Array.isArray(req.body?.images)) {
      const { images } = sanitizeListingImages(req.body.images);
      item.images = images;
    }
    item.updatedAt = new Date().toISOString();
    item.searchText = buildListingSearchText(item);
    appendAudit(user.name, 'LISTING_UPDATED', 'listing', item.id, `Edited ${item.listingCode}`, {
      actorUserId: user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Delete Listing (Owner or Staff only)
  app.delete('/api/v1/listings/:id', requireAuth, (req, res) => {
    const user = req.authUser!;
    const idx = db.listings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const target = db.listings[idx];
    if (target.userId !== user.id && !isStaffRole(user.role)) {
      appendAudit(user.name, 'LISTING_DELETE_DENIED', 'listing', target.id, 'Cross-user delete blocked', {
        actorUserId: user.id,
        ipAddress: extractClientIp(req),
        result: 'denied',
      });
      persistState(db);
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'You can only delete your own listings.' } });
    }
    const [removed] = db.listings.splice(idx, 1);
    appendAudit(user.name, 'LISTING_DELETED', 'listing', removed.id, `Deleted ${removed.listingCode}: ${removed.title}`, {
      actorUserId: user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: { deletedId: removed.id }, error: null });
  });

  // Renew / Relist (+60 days) — Owner or Staff only
  app.post('/api/v1/listings/:id/renew', requireAuth, (req, res) => {
    const user = req.authUser!;
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    if (item.userId !== user.id && !isStaffRole(user.role)) {
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Owner or moderator permission required.' } });
    }
    item.status = 'active';
    item.expiresAt = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);
    item.updatedAt = new Date().toISOString();
    appendAudit(user.name, 'LISTING_RENEWED', 'listing', item.id, `Renewed ${item.listingCode} until ${item.expiresAt}`, {
      actorUserId: user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    pushNotification(`Renewed ${item.listingCode}`, `Expiry extended to ${item.expiresAt}.`);
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Listing lifecycle status — Owner or Staff only
  app.patch('/api/v1/listings/:id/status', requireAuth, (req, res) => {
    const user = req.authUser!;
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    if (item.userId !== user.id && !isStaffRole(user.role)) {
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Owner or moderator permission required.' } });
    }
    const status = sanitizeText(req.body?.status, 20) as ListingItem['status'];
    const allowed: ListingItem['status'][] = ['active', 'sold', 'rented', 'closed', 'flagged'];
    if (!allowed.includes(status)) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'INVALID_STATUS', message: 'Unsupported listing status.' } });
    }
    item.status = status;
    item.updatedAt = new Date().toISOString();
    appendAudit(user.name, 'LISTING_STATUS_CHANGED', 'listing', item.id, `Status -> ${status}`, {
      actorUserId: user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Promote / Boost Listing (Owner or Staff; never offline)
  app.post('/api/v1/listings/:id/boost', requireAuth, (req, res) => {
    const user = req.authUser!;
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    if (item.userId !== user.id && !isStaffRole(user.role)) {
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Owner or administrator permission required.' } });
    }
    const rawDays = Number(req.body?.days ?? 7);
    const allowedDays = [0, 7, 14, 30];
    const days = allowedDays.includes(rawDays) ? rawDays : 7;
    if (days === 0) {
      item.featured = false;
      item.boostedUntil = undefined;
      appendAudit(user.name, 'LISTING_BOOST_STOPPED', 'listing', item.id, `Stopped promotion for ${item.listingCode}`, {
        actorUserId: user.id,
        ipAddress: extractClientIp(req),
        result: 'success',
      });
      pushNotification(`Promotion ended: ${item.listingCode}`, 'Listing returned to standard ranking.');
    } else {
      item.featured = true;
      item.boostedUntil = new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);
      appendAudit(user.name, 'LISTING_BOOSTED', 'listing', item.id, `Promoted ${item.listingCode} for ${days} days until ${item.boostedUntil}`, {
        actorUserId: user.id,
        ipAddress: extractClientIp(req),
        result: 'success',
      });
      pushNotification(`Promoted ${item.listingCode}`, `Featured placement active until ${item.boostedUntil}.`);
    }
    item.updatedAt = new Date().toISOString();
    persistState(db);
    sendJson(res, 200, { success: true, data: item, error: null });
  });

  // Server-side hourly deduplicated view counter (public)
  app.post('/api/v1/listings/:id/view', (req, res) => {
    const item = db.listings.find((l) => l.id === req.params.id);
    if (!item) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const viewerKey = `${extractClientIp(req)}:${item.id}`;
    const last = viewDedup.get(viewerKey) ?? 0;
    if (Date.now() - last > 3600_000) {
      item.views += 1;
      viewDedup.set(viewerKey, Date.now());
      persistState(db);
    }
    sendJson(res, 200, { success: true, data: { views: item.views }, error: null });
  });

  // Orders (direct buyer-seller requests, authenticated)
  app.get('/api/v1/orders', requireAuth, (req, res) => {
    const user = req.authUser!;
    const list = isStaffRole(user.role)
      ? orders
      : orders.filter((o) => o.buyerId === user.id || o.sellerId === user.id);
    sendJson(res, 200, { success: true, data: list, error: null });
  });

  app.post('/api/v1/orders', requireAuth, (req, res) => {
    const user = req.authUser!;
    const listingId = sanitizeText(req.body?.listingId, 60);
    const quantity = Math.min(100, Math.max(1, Math.round(Number(req.body?.quantity || 1))));
    const note = sanitizeText(req.body?.note, 500);
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
    }
    const now = new Date().toISOString();
    const order: OrderItem = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      listingId: listing.id,
      listingCode: listing.listingCode,
      listingTitle: listing.title,
      buyerId: user.id,
      buyerName: user.name,
      sellerId: listing.userId,
      sellerName: listing.seller.name,
      quantity,
      totalEtb: Math.round(listing.priceEtb * quantity),
      status: 'requested',
      note,
      createdAt: now,
      updatedAt: now,
    };
    orders.unshift(order);
    saveJsonFile(ORDERS_FILE, orders);
    appendAudit(user.name, 'ORDER_REQUESTED', 'order', order.id, `${listing.listingCode} x${quantity}`, {
      actorUserId: user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    pushNotification(`New order request`, `${user.name} requested ${quantity}x ${listing.title}.`);
    persistState(db);
    sendJson(res, 201, { success: true, data: order, error: null });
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

  app.patch('/api/v1/jobs/applications/:id', requireAuth, (req, res) => {
    const user = req.authUser!;
    const appItem = db.jobApplications.find((a) => a.id === req.params.id);
    if (!appItem) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Application not found.' } });
    }
    const listing = db.listings.find((l) => l.id === appItem.listingId);
    if ((!listing || listing.userId !== user.id) && !isStaffRole(user.role)) {
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Only the employer or staff can update applications.' } });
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
    const sess = getSession(req);
    const listingId = sanitizeText(req.body?.listingId, 40);
    const body = sanitizeText(req.body?.body, 1000);
    const channel = sanitizeText(req.body?.channel || 'in_app', 24) as
      | 'in_app'
      | 'whatsapp'
      | 'telegram'
      | 'sms'
      | 'phone_reveal';
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing || !body) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Listing and message body are required.' },
      });
    }
    const msg = {
      id: `msg-${Date.now()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      senderName: sess?.user.name || sanitizeText(req.body?.senderName || 'Guest Buyer', 60),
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
    const sess = getSession(req);
    const listingId = sanitizeText(req.body?.listingId, 40);
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating || 5))));
    const comment = sanitizeText(req.body?.comment, 800);
    const authorName = sess?.user.name || sanitizeText(req.body?.authorName || 'Verified Buyer', 60);
    if (!listingId || comment.length < 4) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Enter at least 4 characters.' },
      });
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

  app.post('/api/v1/reviews/:id/reply', requireAuth, (req, res) => {
    const user = req.authUser!;
    const rev = db.reviews.find((r) => r.id === req.params.id);
    if (!rev) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Review not found.' } });
    }
    const listing = db.listings.find((l) => l.id === rev.listingId);
    if ((!listing || listing.userId !== user.id) && !isStaffRole(user.role)) {
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Only the seller or staff can reply.' } });
    }
    rev.sellerReply = sanitizeText(req.body?.reply, 400);
    persistState(db);
    sendJson(res, 200, { success: true, data: rev, error: null });
  });

  // Notifications & Preferences (authenticated)
  app.post('/api/v1/notifications/read-all', requireAuth, (_req, res) => {
    db.notifications.forEach((n) => {
      n.read = true;
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: db.notifications, error: null });
  });

  app.patch('/api/v1/notifications/prefs', requireAuth, (req, res) => {
    db.notificationPrefs = {
      inApp: Boolean(req.body?.inApp ?? db.notificationPrefs.inApp),
      sms: Boolean(req.body?.sms ?? db.notificationPrefs.sms),
      email: Boolean(req.body?.email ?? db.notificationPrefs.email),
      marketingConsent: Boolean(req.body?.marketingConsent ?? db.notificationPrefs.marketingConsent),
    };
    persistState(db);
    sendJson(res, 200, { success: true, data: db.notificationPrefs, error: null });
  });

  // Manual Payment Proof Submission (Authenticated, private receipt storage, NEVER auto-approved)
  app.post('/api/v1/payment-proofs', requireAuth, (req, res) => {
    const user = req.authUser!;
    const ip = extractClientIp(req);
    const rate = uploadLimiter.allow(`pay:${user.id}`, 10, 15 * 60_000);
    if (!rate.ok) {
      return sendJson(res, 429, {
        success: false,
        data: null,
        error: { code: 'RATE_LIMITED', message: 'Too many payment submissions. Please wait before retrying.' },
      });
    }

    const planName = sanitizeText(req.body?.planName, 60);
    const amountEtb = Math.round(Number(req.body?.amountEtb || 0));
    const paymentMethodRaw = sanitizeText(req.body?.paymentMethod || 'telebirr', 30);
    const transactionReference = sanitizeText(req.body?.transactionReference, 60).toUpperCase();
    const receiptDataUrl = typeof req.body?.receiptDataUrl === 'string' ? req.body.receiptDataUrl : '';

    if (!isValidPaymentMethod(paymentMethodRaw)) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'INVALID_METHOD', message: 'Unsupported Ethiopian payment method.' },
      });
    }
    if (!planName || !Number.isFinite(amountEtb) || amountEtb <= 0 || transactionReference.length < 4) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Provide a valid plan, amount, and transaction reference.' },
      });
    }

    let receiptHashSha256 = sanitizeText(req.body?.receiptHashSha256, 128);
    let storedReceiptName: string | null = null;
    if (receiptDataUrl) {
      const saved = savePrivateReceipt(__dirname, receiptDataUrl);
      if (!saved) {
        return sendJson(res, 400, {
          success: false,
          data: null,
          error: { code: 'INVALID_RECEIPT', message: 'Receipt must be a valid JPEG, PNG, or WebP image (max 2MB).' },
        });
      }
      storedReceiptName = saved.storedName;
      receiptHashSha256 = saved.sha256;
    }
    if (!receiptHashSha256) {
      receiptHashSha256 = hashToken(`${paymentMethodRaw}:${transactionReference}:${amountEtb}`);
    }

    const dup = checkPaymentProofDuplicates(
      { paymentMethod: paymentMethodRaw, transactionReference, receiptHashSha256 },
      db.paymentProofs
    );
    const item: PaymentProofItem = {
      id: `pay-${Date.now()}-${crypto.randomUUID().slice(0, 4)}`,
      userId: user.id,
      userName: user.name,
      planName,
      amountEtb,
      paymentMethod: paymentMethodRaw,
      transactionReference,
      receiptHashSha256,
      receiptAttached: Boolean(storedReceiptName),
      duplicateRefFlag: dup.duplicateRefFlag,
      duplicateHashFlag: dup.duplicateHashFlag,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };

    if (storedReceiptName) {
      privateMeta.receiptFiles[item.id] = storedReceiptName;
      saveJsonFile(PRIVATE_META_FILE, privateMeta);
    }

    db.paymentProofs.unshift(item);
    appendAudit(
      user.name,
      dup.duplicateRefFlag || dup.duplicateHashFlag ? 'DUPLICATE_RECEIPT_FLAGGED' : 'PAYMENT_PROOF_SUBMITTED',
      'payment_proof',
      item.id,
      `${planName} via ${paymentMethodRaw} (${transactionReference})${storedReceiptName ? ' [receipt attached]' : ''}`,
      { actorUserId: user.id, ipAddress: ip, result: 'success' }
    );
    pushNotification(
      dup.duplicateRefFlag || dup.duplicateHashFlag ? 'Duplicate receipt flagged' : 'Payment proof submitted',
      `${transactionReference} (${planName}) awaiting manual admin verification.`
    );
    persistState(db);
    sendJson(res, 201, { success: true, data: item, error: null });
  });

  // =========================================================================
  // Protected Admin & Moderation APIs (ALL require auth + RBAC + audit logs)
  // =========================================================================

  app.get('/api/v1/admin/users', requireAuth, requireAdmin, (_req, res) => {
    sendJson(res, 200, {
      success: true,
      data: users.map(adminUserSummary),
      meta: { total: users.length },
      error: null,
    });
  });

  app.patch('/api/v1/admin/users/:id/role', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const target = users.find((u) => u.id === req.params.id);
    if (!target) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'User not found.' } });
    }
    const nextRole = sanitizeText(req.body?.role, 32).toLowerCase();
    if (!isValidRole(nextRole)) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'INVALID_ROLE', message: 'Invalid role.' } });
    }
    if ((nextRole === 'super_admin' || target.role === 'super_admin') && actor.role !== 'super_admin') {
      return sendJson(res, 403, {
        success: false,
        data: null,
        error: { code: 'SUPER_ADMIN_ONLY', message: 'Only a Super Administrator can modify super_admin roles.' },
      });
    }
    const previous = target.role;
    target.role = nextRole;
    persistUsers(users);
    appendAudit(actor.name, 'USER_ROLE_CHANGED', 'user', target.id, `${previous} -> ${nextRole}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: adminUserSummary(target), error: null });
  });

  app.get('/api/v1/admin/audit-logs', requireAuth, requireStaff, (_req, res) => {
    sendJson(res, 200, {
      success: true,
      data: db.auditLogs,
      meta: { total: db.auditLogs.length },
      error: null,
    });
  });

  // Private payment receipt download (Admin only, strictly path-confined)
  app.get('/api/v1/admin/payment-proofs/:id/screenshot', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const storedName = privateMeta.receiptFiles[req.params.id];
    if (!storedName) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'No receipt screenshot attached.' } });
    }
    const resolved = resolvePrivateReceiptPath(__dirname, storedName);
    if (!resolved) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Receipt file unavailable.' } });
    }
    appendAudit(actor.name, 'RECEIPT_VIEWED', 'payment_proof', req.params.id, 'Accessed private receipt image', {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    res.setHeader('Content-Type', resolved.mime);
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Content-Disposition', `inline; filename="${path.basename(resolved.fullPath)}"`);
    fs.createReadStream(resolved.fullPath).pipe(res);
  });

  app.patch('/api/v1/admin/payment-proofs/:id', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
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
    proof.reviewedBy = `${actor.name} (${actor.role})`;
    proof.reviewedAt = new Date().toISOString();
    appendAudit(actor.name, `PAYMENT_PROOF_${decision.toUpperCase()}`, 'payment_proof', proof.id, `${proof.transactionReference}: ${reason}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    pushNotification(`Payment proof ${decision}`, `${proof.transactionReference} was ${decision}: ${reason}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: proof, error: null });
  });

  app.post('/api/v1/admin/payment-proofs/:id/refund', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const proof = db.paymentProofs.find((p) => p.id === req.params.id);
    if (!proof) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Payment proof not found.' } });
    }
    const reason = sanitizeText(req.body?.reason, 300);
    if (proof.status !== 'approved' || reason.length < 4) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'INVALID_REFUND', message: 'Only approved payments can be refunded with a clear reason.' },
      });
    }
    proof.status = 'refunded';
    proof.refundReason = reason;
    proof.refundedAt = new Date().toISOString();
    appendAudit(actor.name, 'PAYMENT_REFUNDED', 'payment_proof', proof.id, `${proof.transactionReference}: ${reason}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    pushNotification(`Payment refunded`, `${proof.transactionReference}: ${reason}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: proof, error: null });
  });

  app.patch('/api/v1/admin/verifications/:id', requireAuth, requireStaff, (req, res) => {
    const actor = req.authUser!;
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
      const u = users.find((x) => x.id === reqItem.userId);
      if (u) {
        u.verificationTier = reqItem.requestedTier;
        persistUsers(users);
      }
    }
    appendAudit(actor.name, `VERIFICATION_${decision.toUpperCase()}`, 'verification', reqItem.id, `${reqItem.userName} (${reqItem.requestedTier}): ${reason}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    pushNotification(`Verification ${decision}`, `${reqItem.userName} (${reqItem.requestedTier}) — ${reason}`);
    persistState(db);
    sendJson(res, 200, { success: true, data: reqItem, error: null });
  });

  app.patch('/api/v1/admin/reports/:id', requireAuth, requireStaff, (req, res) => {
    const actor = req.authUser!;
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
    appendAudit(actor.name, `REPORT_${status.toUpperCase()}`, 'report', rpt.id, `${rpt.listingTitle}: ${note}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: rpt, error: null });
  });

  app.patch('/api/v1/admin/tickets/:id', requireAuth, requireStaff, (req, res) => {
    const actor = req.authUser!;
    const tkt = db.tickets.find((t) => t.id === req.params.id);
    if (!tkt) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Ticket not found.' } });
    }
    const reply = sanitizeText(req.body?.reply, 600);
    const status = sanitizeText(req.body?.status || 'answered', 20) as SupportTicket['status'];
    if (reply) tkt.reply = reply;
    tkt.status = status;
    appendAudit(actor.name, 'TICKET_UPDATED', 'ticket', tkt.id, `${tkt.subject} -> ${status}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    pushNotification(`Support ticket ${status}`, tkt.subject);
    persistState(db);
    sendJson(res, 200, { success: true, data: tkt, error: null });
  });

  app.post('/api/v1/admin/locations', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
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
    appendAudit(actor.name, 'LOCATION_ADDED', 'location', node.id, node.labelEn, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 201, { success: true, data: node, error: null });
  });

  // Public Plans Feed (respects admin plansEnabled toggle)
  app.get('/api/v1/plans', (_req, res) => {
    const enabled = Boolean(db.platformSettings.plansEnabled);
    sendJson(res, 200, {
      success: true,
      data: {
        plansEnabled: enabled,
        plans: enabled ? db.plans.filter((p) => p.active !== false) : [],
      },
      error: null,
    });
  });

  // Admin: Create Plan
  app.post('/api/v1/admin/plans', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const nameEn = sanitizeText(req.body?.nameEn, 80);
    const nameAm = sanitizeText(req.body?.nameAm, 80) || nameEn;
    const priceEtb = Math.max(0, Math.round(Number(req.body?.priceEtb ?? 0)));
    const period = sanitizeText(req.body?.period, 30) || '/month';
    const listingLimit = sanitizeText(req.body?.listingLimit, 80) || '10 active listings';
    const listingLimitAm = sanitizeText(req.body?.listingLimitAm, 80) || listingLimit;
    const boostCredits = Math.max(0, Math.round(Number(req.body?.boostCredits ?? 0)));
    const rawFeatures = Array.isArray(req.body?.features) ? req.body.features : [];
    const features = rawFeatures
      .map((f: unknown) => sanitizeText(f, 120))
      .filter((f: string) => f.length > 0)
      .slice(0, 12);
    const rawFeaturesAm = Array.isArray(req.body?.featuresAm) ? req.body.featuresAm : [];
    const featuresAm = rawFeaturesAm
      .map((f: unknown) => sanitizeText(f, 120))
      .filter((f: string) => f.length > 0)
      .slice(0, 12);

    if (!nameEn || Number.isNaN(priceEtb)) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Plan name and valid ETB price are required.' } });
    }

    const plan: PlanOption = {
      id: `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      nameEn,
      nameAm,
      priceEtb,
      period,
      listingLimit,
      listingLimitAm,
      boostCredits,
      features: features.length > 0 ? features : ['0% transaction commission'],
      featuresAm: featuresAm.length > 0 ? featuresAm : features.length > 0 ? features : ['0% የሽያጭ ኮሚሽን'],
      highlighted: Boolean(req.body?.highlighted),
      active: req.body?.active !== false,
    };
    db.plans.push(plan);
    appendAudit(actor.name, 'PLAN_CREATED', 'plan', plan.id, `${plan.nameEn} (${plan.priceEtb} ETB)`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 201, { success: true, data: plan, error: null });
  });

  // Admin: Edit / Activate / Deactivate Plan
  app.put('/api/v1/admin/plans/:id', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const plan = db.plans.find((p) => p.id === req.params.id);
    if (!plan) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Plan not found.' } });
    }
    if (req.body?.nameEn !== undefined) plan.nameEn = sanitizeText(req.body.nameEn, 80) || plan.nameEn;
    if (req.body?.nameAm !== undefined) plan.nameAm = sanitizeText(req.body.nameAm, 80) || plan.nameAm;
    if (req.body?.priceEtb !== undefined) {
      const p = Number(req.body.priceEtb);
      if (!Number.isNaN(p) && p >= 0) plan.priceEtb = Math.round(p);
    }
    if (req.body?.period !== undefined) plan.period = sanitizeText(req.body.period, 30) || plan.period;
    if (req.body?.listingLimit !== undefined) plan.listingLimit = sanitizeText(req.body.listingLimit, 80) || plan.listingLimit;
    if (req.body?.listingLimitAm !== undefined) plan.listingLimitAm = sanitizeText(req.body.listingLimitAm, 80) || plan.listingLimitAm;
    if (req.body?.boostCredits !== undefined) {
      const c = Number(req.body.boostCredits);
      if (!Number.isNaN(c) && c >= 0) plan.boostCredits = Math.round(c);
    }
    if (Array.isArray(req.body?.features)) {
      plan.features = req.body.features.map((f: unknown) => sanitizeText(f, 120)).filter((f: string) => f.length > 0).slice(0, 12);
    }
    if (Array.isArray(req.body?.featuresAm)) {
      plan.featuresAm = req.body.featuresAm.map((f: unknown) => sanitizeText(f, 120)).filter((f: string) => f.length > 0).slice(0, 12);
    }
    if (typeof req.body?.highlighted === 'boolean') plan.highlighted = req.body.highlighted;
    if (typeof req.body?.active === 'boolean') plan.active = req.body.active;

    appendAudit(actor.name, 'PLAN_UPDATED', 'plan', plan.id, `${plan.nameEn} active=${plan.active !== false} price=${plan.priceEtb}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: plan, error: null });
  });

  // Admin: Delete Plan
  app.delete('/api/v1/admin/plans/:id', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const idx = db.plans.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Plan not found.' } });
    }
    const [removed] = db.plans.splice(idx, 1);
    appendAudit(actor.name, 'PLAN_DELETED', 'plan', removed.id, removed.nameEn, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: { deletedId: removed.id }, error: null });
  });

  // Admin: Platform Settings (plansEnabled toggle, socialAutoQueue, Maraki social channels)
  app.patch('/api/v1/admin/settings', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const next: PlatformSettings = {
      plansEnabled:
        typeof req.body?.plansEnabled === 'boolean'
          ? req.body.plansEnabled
          : db.platformSettings.plansEnabled,
      socialAutoQueue:
        typeof req.body?.socialAutoQueue === 'boolean'
          ? req.body.socialAutoQueue
          : db.platformSettings.socialAutoQueue,
      socialChannels: db.platformSettings.socialChannels.map((c) => ({ ...c })),
    };

    if (Array.isArray(req.body?.socialChannels)) {
      const updatedMap = new Map<SocialPlatform, SocialChannelConfig>();
      for (const c of next.socialChannels) updatedMap.set(c.platform, c);
      for (const raw of req.body.socialChannels) {
        const platform = raw?.platform as SocialPlatform;
        if (!VALID_SOCIAL_PLATFORMS.includes(platform)) continue;
        const current = updatedMap.get(platform);
        if (!current) continue;
        const safeUrl = raw?.channelUrl !== undefined ? sanitizeSafeExternalUrl(raw.channelUrl) : current.channelUrl;
        updatedMap.set(platform, {
          ...current,
          handle: raw?.handle !== undefined ? sanitizeText(raw.handle, 80) : current.handle,
          channelUrl: safeUrl || current.channelUrl,
          enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : current.enabled,
        });
      }
      next.socialChannels = VALID_SOCIAL_PLATFORMS.map((p) => updatedMap.get(p)!).filter(Boolean);
    }

    db.platformSettings = {
      ...next,
      bannerSettings: db.platformSettings.bannerSettings ?? DEFAULT_BANNER_SETTINGS,
    };
    appendAudit(
      actor.name,
      'PLATFORM_SETTINGS_UPDATED',
      'settings',
      'platform',
      `plansEnabled=${next.plansEnabled} socialAutoQueue=${next.socialAutoQueue}`,
      { actorUserId: actor.id, ipAddress: extractClientIp(req), result: 'success' }
    );
    persistState(db);
    sendJson(res, 200, { success: true, data: db.platformSettings, error: null });
  });

  // Admin: Banner & Auto-Slide YouTube Video Settings (Admin-only write, public read in bootstrap)
  app.patch('/api/v1/admin/banner', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const current = db.platformSettings.bannerSettings ?? DEFAULT_BANNER_SETTINGS;

    const autoSlideEnabled =
      typeof req.body?.autoSlideEnabled === 'boolean'
        ? req.body.autoSlideEnabled
        : current.autoSlideEnabled;
    const slideIntervalSec = clampSlideDurationSec(
      req.body?.slideIntervalSec !== undefined ? req.body.slideIntervalSec : current.slideIntervalSec,
      current.slideIntervalSec
    );
    const includeLatestListings =
      typeof req.body?.includeLatestListings === 'boolean'
        ? req.body.includeLatestListings
        : current.includeLatestListings;
    const rawCount = Number(req.body?.latestListingsCount ?? current.latestListingsCount);
    const latestListingsCount = Number.isFinite(rawCount)
      ? Math.max(1, Math.min(10, Math.round(rawCount)))
      : current.latestListingsCount;

    let slides: BannerSlide[] = current.slides.map((s) => ({ ...s }));
    if (Array.isArray(req.body?.slides)) {
      const sanitized: BannerSlide[] = [];
      for (const raw of req.body.slides.slice(0, 20)) {
        if (!raw || typeof raw !== 'object') continue;
        const kind = raw.kind === 'youtube' ? 'youtube' : raw.kind === 'image' ? 'image' : null;
        if (!kind) continue;

        const id = sanitizeText(raw.id, 64) || `bnr-${crypto.randomUUID().slice(0, 8)}`;
        const titleAm = sanitizeText(raw.titleAm, 120);
        const titleEn = sanitizeText(raw.titleEn, 120) || undefined;
        const subtitleAm = sanitizeText(raw.subtitleAm, 180) || undefined;
        const subtitleEn = sanitizeText(raw.subtitleEn, 180) || undefined;
        const active = raw.active !== false;
        const durationSec =
          raw.durationSec !== undefined && raw.durationSec !== null && raw.durationSec !== ''
            ? clampSlideDurationSec(raw.durationSec, slideIntervalSec)
            : undefined;

        if (kind === 'youtube') {
          const videoId = extractYouTubeId(raw.youtubeId || raw.mediaUrl);
          if (!videoId) {
            return sendJson(res, 400, {
              success: false,
              data: null,
              error: {
                code: 'INVALID_YOUTUBE_URL',
                message: 'እባክዎ ትክክለኛ የYouTube ሊንክ ያስገቡ (Please enter a valid YouTube URL).',
              },
            });
          }
          sanitized.push({
            id,
            kind: 'youtube',
            titleAm: titleAm || 'Maraki Gebeya Video',
            titleEn,
            subtitleAm,
            subtitleEn,
            mediaUrl: `https://www.youtube.com/watch?v=${videoId}`,
            youtubeId: videoId,
            durationSec,
            active,
          });
        } else {
          const safeImg = sanitizeBannerImageUrl(raw.mediaUrl);
          if (!safeImg) {
            return sendJson(res, 400, {
              success: false,
              data: null,
              error: {
                code: 'INVALID_IMAGE_URL',
                message: 'እባክዎ ትክክለኛ የምስል ሊንክ ያስገቡ (Please enter a valid image URL or path).',
              },
            });
          }
          sanitized.push({
            id,
            kind: 'image',
            titleAm: titleAm || 'ማራኪ ገበያ',
            titleEn,
            subtitleAm,
            subtitleEn,
            mediaUrl: safeImg,
            durationSec,
            active,
          });
        }
      }
      slides = sanitized;
    }

    const updated: BannerSettings = {
      autoSlideEnabled,
      slideIntervalSec,
      includeLatestListings,
      latestListingsCount,
      slides,
    };

    db.platformSettings = {
      ...db.platformSettings,
      bannerSettings: updated,
    };
    appendAudit(
      actor.name,
      'BANNER_SETTINGS_UPDATED',
      'banner',
      'hero',
      `auto=${autoSlideEnabled} interval=${slideIntervalSec}s latest=${includeLatestListings}(${latestListingsCount}) slides=${slides.length}`,
      { actorUserId: actor.id, ipAddress: extractClientIp(req), result: 'success' }
    );
    persistState(db);
    broadcastSseEvent('banner_updated', updated);
    sendJson(res, 200, { success: true, data: updated, error: null });
  });

  // Admin: Upload a Banner Photo (strict MIME + magic-byte validation, random UUID filename, 5MB max)
  const MAX_BANNER_IMAGE_BYTES = 5 * 1024 * 1024;
  const ALLOWED_BANNER_MIMES = new Map<string, string>([
    ['image/jpeg', 'jpg'],
    ['image/png', 'png'],
    ['image/webp', 'webp'],
    ['image/gif', 'gif'],
  ]);
  const BANNER_EXT_TO_MIME: Record<string, string> = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
  };

  function detectBannerMagicMime(buf: Buffer): string | null {
    if (buf.length < 12) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    ) {
      return 'image/png';
    }
    if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
      return 'image/webp';
    }
    const gifHeader = buf.subarray(0, 6).toString('ascii');
    if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') return 'image/gif';
    return null;
  }

  app.post('/api/v1/admin/banner/upload', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const rawDataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
    const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(rawDataUrl);
    if (!match) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: {
          code: 'INVALID_IMAGE_TYPE',
          message: 'የሚፈቀዱት የፎቶ ዓይነቶች JPG, PNG, WebP ወይም GIF ብቻ ናቸው።',
        },
      });
    }

    const declaredMime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_BANNER_IMAGE_BYTES) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: {
          code: 'IMAGE_TOO_LARGE',
          message: 'የፎቶው መጠን ከ 5MB መብለጥ የለበትም።',
        },
      });
    }

    const sniffedMime = detectBannerMagicMime(buffer);
    const ext = sniffedMime && sniffedMime === declaredMime ? ALLOWED_BANNER_MIMES.get(sniffedMime) : undefined;
    if (!ext) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: {
          code: 'INVALID_IMAGE_CONTENT',
          message: 'የተመረጠው ፋይል ትክክለኛ ምስል አይደለም።',
        },
      });
    }

    if (!fs.existsSync(BANNER_UPLOAD_DIR)) {
      fs.mkdirSync(BANNER_UPLOAD_DIR, { recursive: true, mode: 0o700 });
    }
    const filename = `bnr-${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(BANNER_UPLOAD_DIR, filename);
    if (!targetPath.startsWith(BANNER_UPLOAD_DIR + path.sep)) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'INVALID_PATH', message: 'የማይፈቀድ የፋይል መንገድ።' },
      });
    }

    fs.writeFileSync(targetPath, buffer, { mode: 0o600 });
    const url = `/api/v1/banner-media/${filename}`;
    appendAudit(
      actor.name,
      'BANNER_IMAGE_UPLOADED',
      'banner',
      filename,
      `bytes=${buffer.length} mime=${sniffedMime}`,
      { actorUserId: actor.id, ipAddress: extractClientIp(req), result: 'success' }
    );
    sendJson(res, 201, { success: true, data: { url }, error: null });
  });

  app.get('/api/v1/banner-media/:filename', (req, res) => {
    const filename = req.params.filename;
    const match = /^bnr-[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.exec(filename);
    if (!match) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(BANNER_UPLOAD_DIR, filename);
    if (!resolved.startsWith(BANNER_UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', BANNER_EXT_TO_MIME[match[1]] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // Admin: Queue a Social Media Post (No-API Publisher)
  app.post('/api/v1/admin/social/queue', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const listingId = typeof req.body?.listingId === 'string' ? req.body.listingId : '';
    const customTitle = sanitizeText(req.body?.title, 120);
    const customCaption = sanitizeText(req.body?.caption, 1500);

    let entry: SocialPostQueueItem;
    if (listingId) {
      const item = db.listings.find((l) => l.id === listingId);
      if (!item) {
        return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Listing not found.' } });
      }
      entry = enqueueSocialPostForListing(item);
      if (customCaption) entry.caption = customCaption;
      if (customTitle) entry.title = customTitle;
    } else {
      if (!customTitle || !customCaption) {
        return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Title and caption are required for a custom social post.' } });
      }
      const now = new Date().toISOString();
      entry = {
        id: `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: customTitle,
        caption: customCaption,
        listingUrl: 'https://maraki-gebeya.ai.studio/',
        platforms: { telegram: 'pending', facebook: 'pending', instagram: 'pending', tiktok: 'pending' },
        createdAt: now,
        updatedAt: now,
      };
      db.socialQueue.unshift(entry);
      if (db.socialQueue.length > 100) db.socialQueue.length = 100;
    }

    appendAudit(actor.name, 'SOCIAL_POST_QUEUED', 'social_queue', entry.id, entry.title, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 201, { success: true, data: entry, error: null });
  });

  // Admin: Mark a Social Platform Status (posted / skipped / pending)
  app.patch('/api/v1/admin/social/queue/:id', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const entry = db.socialQueue.find((q) => q.id === req.params.id);
    if (!entry) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Queue item not found.' } });
    }
    const platform = req.body?.platform as SocialPlatform;
    const status = req.body?.status;
    if (!VALID_SOCIAL_PLATFORMS.includes(platform) || !['pending', 'posted', 'skipped'].includes(status)) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Valid platform and status are required.' } });
    }
    entry.platforms[platform] = status;
    entry.updatedAt = new Date().toISOString();
    appendAudit(actor.name, 'SOCIAL_STATUS_UPDATED', 'social_queue', entry.id, `${platform} -> ${status}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: entry, error: null });
  });

  app.delete('/api/v1/admin/social/queue/:id', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    const idx = db.socialQueue.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Queue item not found.' } });
    }
    const [removed] = db.socialQueue.splice(idx, 1);
    appendAudit(actor.name, 'SOCIAL_POST_DELETED', 'social_queue', removed.id, removed.title, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 200, { success: true, data: { deletedId: removed.id }, error: null });
  });

  app.get('/api/v1/admin/backup', requireAuth, requireAdmin, (req, res) => {
    const actor = req.authUser!;
    appendAudit(actor.name, 'BACKUP_EXPORTED', 'system', 'snapshot', 'Downloaded sanitized JSON backup', {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Content-Disposition', 'attachment; filename="maraki-gebeya-backup.json"');
    res.type('application/json').send(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          exportedBy: actor.email,
          storageDriver: getStorageDriver(),
          usersCount: users.length,
          ordersCount: orders.length,
          data: db,
        },
        null,
        2
      )
    );
  });

  // Enterprise Branches & SKU Inventory (Enterprise, Merchant, or Admin only)
  app.post('/api/v1/enterprise/branches', requireAuth, requireEnterpriseOrAdmin, (req, res) => {
    const actor = req.authUser!;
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
    appendAudit(actor.name, 'BRANCH_CREATED', 'branch', branch.id, `${name} (${location})`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    sendJson(res, 201, { success: true, data: branch, error: null });
  });

  app.post('/api/v1/enterprise/inventory', requireAuth, requireEnterpriseOrAdmin, (req, res) => {
    const actor = req.authUser!;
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
      actor: actor.name,
      createdAt: item.updatedAt,
    });
    persistState(db);
    sendJson(res, 201, { success: true, data: item, error: null });
  });

  app.post('/api/v1/enterprise/inventory/:id/adjust', requireAuth, requireEnterpriseOrAdmin, (req, res) => {
    const actor = req.authUser!;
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
      actor: actor.name,
      createdAt: inv.updatedAt,
    };
    db.stockMovements.unshift(movement);
    if (inv.quantity <= inv.lowStockThreshold) {
      pushNotification(`Low-stock alert: ${inv.sku}`, `${inv.name} has ${inv.quantity} left (threshold ${inv.lowStockThreshold}).`);
    }
    persistState(db);
    sendJson(res, 200, { success: true, data: { item: inv, movement }, error: null });
  });

  // Proforma Requests & B2B RFQ (strictly separated for Merchant shops vs Enterprise organizations)
  function visibleProformasFor(caller: StoredUser, targetType?: ProformaTargetType): ProformaRequest[] {
    const all = db.proformaRequests ?? [];
    const byType = targetType ? all.filter((p) => p.targetType === targetType) : all;
    if (isStaffRole(caller.role)) return byType;
    return byType.filter((p) => p.sellerId === caller.id || p.requesterId === caller.id);
  }

  app.get('/api/v1/proformas', requireAuth, (req, res) => {
    const caller = req.authUser!;
    const rawType = sanitizeText(req.query.targetType, 20);
    const targetType = rawType === 'merchant' || rawType === 'enterprise' ? rawType : undefined;
    sendJson(res, 200, {
      success: true,
      data: visibleProformasFor(caller, targetType),
      error: null,
    });
  });

  app.post('/api/v1/proformas', (req, res) => {
    const sess = getSession(req);
    const targetTypeRaw = sanitizeText(req.body?.targetType, 20);
    if (targetTypeRaw !== 'merchant' && targetTypeRaw !== 'enterprise') {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'targetType must be merchant or enterprise.' },
      });
    }
    const targetType: ProformaTargetType = targetTypeRaw;
    const sellerId = sanitizeText(req.body?.sellerId, 80);
    const matchedListing = db.listings.find(
      (l) => l.seller.id === sellerId && l.seller.role === targetType
    );
    const fallbackName = sanitizeText(req.body?.sellerName, 120);
    if (!sellerId || (!matchedListing && !fallbackName)) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Valid merchant or organization target is required.' },
      });
    }
    const sellerName = matchedListing
      ? matchedListing.seller.orgName || matchedListing.seller.name
      : fallbackName;

    const requesterName = sanitizeText(req.body?.requesterName, 100);
    const requesterPhone = sanitizeText(req.body?.requesterPhone, 40);
    const requesterEmail = sanitizeText(req.body?.requesterEmail, 120) || undefined;
    const requesterCompany = sanitizeText(req.body?.requesterCompany, 140) || undefined;
    const requesterTin = sanitizeText(req.body?.requesterTin, 40) || undefined;
    const title = sanitizeText(req.body?.title, 160);
    const notes = sanitizeText(req.body?.notes, 600) || undefined;
    const deliveryLocation = sanitizeText(req.body?.deliveryLocation, 140) || undefined;
    const neededByDate = sanitizeText(req.body?.neededByDate, 20) || undefined;
    const paymentTerms = targetType === 'enterprise' ? sanitizeText(req.body?.paymentTerms, 40) || undefined : undefined;
    const deliveryTerms = targetType === 'enterprise' ? sanitizeText(req.body?.deliveryTerms, 40) || undefined : undefined;
    const includeVat = Boolean(req.body?.includeVat);

    if (requesterName.length < 2 || requesterPhone.length < 7) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Requester name and phone number are required.' },
      });
    }
    if (targetType === 'enterprise' && (!requesterCompany || requesterCompany.length < 2)) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'Company/organization name is required for an enterprise RFQ.' },
      });
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const items: ProformaLineItem[] = rawItems
      .slice(0, MAX_PROFORMA_ITEMS)
      .map((it: Record<string, unknown>, idx: number) => ({
        id: `pi-${Date.now().toString(36)}-${idx}-${crypto.randomBytes(2).toString('hex')}`,
        name: sanitizeText(it?.name, 140),
        specification: sanitizeText(it?.specification, 160) || undefined,
        quantity: clampQty(it?.quantity),
        unit: sanitizeText(it?.unit, 20) || 'pcs',
      }))
      .filter((it: ProformaLineItem) => it.name.length > 0);

    if (items.length === 0) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'VALIDATION_ERROR', message: 'At least one requested item is required.' },
      });
    }

    if (!Array.isArray(db.proformaRequests)) db.proformaRequests = [];
    const existingOfType = db.proformaRequests.filter((p) => p.targetType === targetType).length;
    const seq = (targetType === 'enterprise' ? 2001 : 1001) + existingOfType;
    const now = new Date().toISOString();
    const record: ProformaRequest = {
      id: `prf-${targetType === 'enterprise' ? 'e' : 'm'}-${crypto.randomUUID().slice(0, 8)}`,
      referenceCode: generateProformaReference(targetType, seq),
      targetType,
      sellerId,
      sellerName,
      requesterId: sess?.user.id,
      requesterName,
      requesterPhone,
      requesterEmail,
      requesterCompany,
      requesterTin,
      title: title || items[0].name,
      notes,
      deliveryLocation,
      neededByDate,
      paymentTerms,
      deliveryTerms,
      includeVat,
      items,
      status: 'requested',
      createdAt: now,
      updatedAt: now,
    };

    db.proformaRequests.unshift(record);
    pushNotification(
      targetType === 'enterprise' ? `New Enterprise RFQ: ${record.referenceCode}` : `New Shop Proforma: ${record.referenceCode}`,
      `${requesterCompany || requesterName} requested pricing for ${items.length} item(s) from ${sellerName}.`
    );
    appendAudit(sess?.user.name || requesterName, 'PROFORMA_REQUESTED', 'proforma', record.id, `${record.referenceCode} → ${sellerName}`, {
      actorUserId: sess?.user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    broadcastSseEvent('proforma_updated', { id: record.id, targetType: record.targetType, status: record.status });
    sendJson(res, 201, { success: true, data: record, error: null });
  });

  app.post('/api/v1/proformas/:id/quote', requireAuth, (req, res) => {
    const actor = req.authUser!;
    const list = db.proformaRequests ?? [];
    const record = list.find((p) => p.id === req.params.id);
    if (!record) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Proforma request not found.' } });
    }
    if (!isStaffRole(actor.role) && actor.id !== record.sellerId) {
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Only the target shop/organization or admin can price this proforma.' } });
    }
    if (record.status === 'accepted' || record.status === 'cancelled') {
      return sendJson(res, 409, { success: false, data: null, error: { code: 'CONFLICT', message: 'Accepted or cancelled proformas cannot be re-quoted.' } });
    }

    const rawPriceItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const priceMap = new Map<string, { unitPriceEtb: number; available: boolean; itemNote?: string }>();
    for (const raw of rawPriceItems) {
      const id = sanitizeText(raw?.id, 60);
      if (!id) continue;
      priceMap.set(id, {
        unitPriceEtb: clampMoney(raw?.unitPriceEtb),
        available: raw?.available !== false,
        itemNote: sanitizeText(raw?.itemNote, 200) || undefined,
      });
    }

    record.items = record.items.map((item) => {
      const p = priceMap.get(item.id);
      if (!p) return item;
      return {
        ...item,
        available: p.available,
        unitPriceEtb: p.available ? p.unitPriceEtb : undefined,
        itemNote: p.itemNote,
      };
    });

    const includeVat = typeof req.body?.includeVat === 'boolean' ? req.body.includeVat : Boolean(record.includeVat);
    const discountEtb = clampMoney(req.body?.discountEtb ?? 0);
    const deliveryFeeEtb = clampMoney(req.body?.deliveryFeeEtb ?? 0, 50_000_000);
    const totals = calculateProformaTotals(record.items, { includeVat, discountEtb, deliveryFeeEtb });

    if (totals.pricedCount === 0 && totals.unavailableCount === 0) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Provide unit prices for requested items.' } });
    }

    record.includeVat = includeVat;
    record.discountEtb = totals.discountEtb;
    record.deliveryFeeEtb = totals.deliveryFeeEtb;
    record.subtotalEtb = totals.subtotalEtb;
    record.vatAmountEtb = totals.vatAmountEtb;
    record.totalEtb = totals.totalEtb;
    record.validUntil = sanitizeText(req.body?.validUntil, 20) || undefined;
    record.sellerTin = sanitizeText(req.body?.sellerTin, 40) || undefined;
    record.quoteReference = sanitizeText(req.body?.quoteReference, 60) || undefined;
    record.sellerNote = sanitizeText(req.body?.sellerNote, 600) || undefined;
    record.status = 'quoted';
    const now = new Date().toISOString();
    record.quotedAt = now;
    record.updatedAt = now;

    pushNotification(
      `Proforma quoted: ${record.referenceCode}`,
      `${record.sellerName} sent pricing totaling ${totals.totalEtb.toLocaleString('en-US')} ETB.`
    );
    appendAudit(actor.name, 'PROFORMA_QUOTED', 'proforma', record.id, `${record.referenceCode} = ${totals.totalEtb} ETB`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    broadcastSseEvent('proforma_updated', { id: record.id, targetType: record.targetType, status: record.status });
    sendJson(res, 200, { success: true, data: record, error: null });
  });

  app.post('/api/v1/proformas/:id/respond', requireAuth, (req, res) => {
    const actor = req.authUser!;
    const record = (db.proformaRequests ?? []).find((p) => p.id === req.params.id);
    if (!record) {
      return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Proforma request not found.' } });
    }
    if (!isStaffRole(actor.role) && actor.id !== record.requesterId) {
      return sendJson(res, 403, { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Only the requester or admin can respond to this quote.' } });
    }
    const nextStatus = sanitizeText(req.body?.status, 20);
    if (nextStatus !== 'accepted' && nextStatus !== 'declined' && nextStatus !== 'cancelled') {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'VALIDATION_ERROR', message: 'Status must be accepted, declined, or cancelled.' } });
    }
    record.status = nextStatus;
    const now = new Date().toISOString();
    record.respondedAt = now;
    record.updatedAt = now;

    pushNotification(
      `Proforma ${nextStatus}: ${record.referenceCode}`,
      `${record.requesterCompany || record.requesterName} marked ${record.referenceCode} as ${nextStatus}.`
    );
    appendAudit(actor.name, `PROFORMA_${nextStatus.toUpperCase()}`, 'proforma', record.id, `${record.referenceCode}`, {
      actorUserId: actor.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
    persistState(db);
    broadcastSseEvent('proforma_updated', { id: record.id, targetType: record.targetType, status: record.status });
    sendJson(res, 200, { success: true, data: record, error: null });
  });

  // Reports & Support Tickets
  app.post('/api/v1/reports', (req, res) => {
    const sess = getSession(req);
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
    appendAudit(sess?.user.name || 'Community Member', 'LISTING_REPORTED', 'report', rpt.id, `${listing.listingCode}: ${reason}`, {
      actorUserId: sess?.user.id,
      ipAddress: extractClientIp(req),
      result: 'success',
    });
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

  // Phone OTP sandbox (rate-limited, LogSmsDriver unless ETHIO_SMS_* set)
  app.post('/api/v1/auth/otp/request', (req, res) => {
    const ip = extractClientIp(req);
    const rate = otpLimiter.allow(`otp:${ip}`, 6, 10 * 60_000);
    if (!rate.ok) {
      return sendJson(res, 429, {
        success: false,
        data: null,
        error: { code: 'RATE_LIMITED', message: 'Too many OTP requests. Please wait before trying again.' },
      });
    }
    const phone = sanitizeText(req.body?.phone, 24);
    if (!isValidEthiopianPhone(phone)) {
      return sendJson(res, 400, {
        success: false,
        data: null,
        error: { code: 'INVALID_PHONE', message: 'Enter a valid Ethiopian phone (+2519... or 09...)' },
      });
    }
    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(phone, { codeHash: hashToken(code), expiresAt: Date.now() + 5 * 60_000, attempts: 0 });
    const smsConfigured = Boolean(process.env.ETHIO_SMS_ENDPOINT?.trim() && process.env.ETHIO_SMS_API_KEY?.trim());
    sendJson(res, 200, {
      success: true,
      data: {
        driver: smsConfigured ? 'EthioSmsGateway' : 'LogSmsDriver (Sandbox — live SMS requires ETHIO_SMS_* credentials)',
        expiresInSec: 300,
        ...(!smsConfigured && !isProd ? { sandboxCode: code } : {}),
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
    if (hashToken(code) !== entry.codeHash) {
      return sendJson(res, 400, { success: false, data: null, error: { code: 'OTP_INVALID', message: 'Incorrect verification code.' } });
    }
    otpStore.delete(phone);
    const sess = getSession(req);
    if (sess) {
      sess.user.phoneVerified = true;
      if (sess.user.verificationTier === 'none') {
        sess.user.verificationTier = 'phone';
      }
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

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maraki Gebeya server listening on http://localhost:${PORT} (driver=${storageDriver})`);
  });

  const shutdown = async () => {
    server.close();
    await closeMySqlPool().catch(() => {});
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
