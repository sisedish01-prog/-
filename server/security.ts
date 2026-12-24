import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type express from 'express';
import type { UserRole } from '../src/types.ts';

export const PUBLIC_REGISTER_ROLES: readonly UserRole[] = [
  'buyer',
  'seller',
  'property_owner',
  'service_provider',
  'logistics_operator',
  'employer',
  'bookseller',
  'merchant',
  'enterprise',
];

export const ADMIN_ROLES: readonly UserRole[] = ['super_admin', 'admin'];
export const STAFF_ROLES: readonly UserRole[] = ['super_admin', 'admin', 'moderator'];
export const ENTERPRISE_ROLES: readonly UserRole[] = ['enterprise', 'merchant', 'admin', 'super_admin'];
export const DASHBOARD_ROLES: readonly UserRole[] = [
  'super_admin',
  'admin',
  'moderator',
  'seller',
  'property_owner',
  'service_provider',
  'logistics_operator',
  'employer',
  'bookseller',
  'merchant',
  'enterprise',
];

export const ALL_ROLES: readonly UserRole[] = [
  'super_admin',
  'admin',
  'moderator',
  ...PUBLIC_REGISTER_ROLES,
];

export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60_000;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export function isPublicRegisterRole(role: string): role is UserRole {
  return (PUBLIC_REGISTER_ROLES as readonly string[]).includes(role);
}

export function isValidRole(role: string): role is UserRole {
  return (ALL_ROLES as readonly string[]).includes(role);
}

export function isStaffRole(role: UserRole): boolean {
  return (STAFF_ROLES as readonly string[]).includes(role);
}

export function isAdminRole(role: UserRole): boolean {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export function isEnterpriseRole(role: UserRole): boolean {
  return (ENTERPRISE_ROLES as readonly string[]).includes(role);
}

export function canAccessDashboard(role: UserRole | null | undefined): boolean {
  return Boolean(role && (DASHBOARD_ROLES as readonly string[]).includes(role));
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function extractClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return String(req.socket.remoteAddress || req.ip || 'unknown').slice(0, 64);
}

export function isSecureRequest(req: express.Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  const origin = String(req.headers.origin || '').toLowerCase();
  return origin.startsWith('https://');
}

export function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function buildSessionCookieHeaders(
  sid: string,
  csrfToken: string,
  maxAgeSec: number,
  secure: boolean
): string[] {
  if (secure) {
    return [
      `mg_sid=${encodeURIComponent(sid)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`,
      `mg_csrf=${encodeURIComponent(csrfToken)}; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`,
    ];
  }
  return [
    `mg_sid=${encodeURIComponent(sid)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}`,
    `mg_csrf=${encodeURIComponent(csrfToken)}; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}`,
  ];
}

export function clearSessionCookieHeaders(secure: boolean): string[] {
  return buildSessionCookieHeaders('', '', 0, secure);
}

export function validateCsrf(req: express.Request, expectedCsrfToken: string): boolean {
  const headerToken = String(req.headers['x-csrf-token'] || '').trim();
  if (headerToken && timingSafeEqualStr(headerToken, expectedCsrfToken)) {
    return true;
  }
  const requestedWith = String(req.headers['x-requested-with'] || '').trim().toLowerCase();
  const origin = String(req.headers.origin || '').trim();
  if (origin && requestedWith === 'fetch') {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      if (originHost && reqHost && originHost === reqHost) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export class SlidingWindowRateLimiter {
  private buckets = new Map<string, number[]>();
  private maxEntries: number;

  constructor(maxEntries = 5000) {
    this.maxEntries = maxEntries;
  }

  allow(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
    const now = Date.now();
    const cutoff = now - windowMs;
    const prev = (this.buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (prev.length >= limit) {
      const oldest = prev[0];
      return { ok: false, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) };
    }
    prev.push(now);
    if (this.buckets.size >= this.maxEntries && !this.buckets.has(key)) {
      const firstKey = this.buckets.keys().next().value;
      if (firstKey) this.buckets.delete(firstKey);
    }
    this.buckets.set(key, prev);
    return { ok: true, retryAfterSec: 0 };
  }
}

export interface DecodedImage {
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
  ext: 'jpg' | 'png' | 'webp';
  buffer: Buffer;
}

export function decodeAndValidateImageDataUrl(raw: string, maxBytes = MAX_IMAGE_BYTES): DecodedImage | null {
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(raw.trim());
  if (!match) return null;
  const declared = match[1] === 'jpg' ? 'jpeg' : match[1];
  let buffer: Buffer;
  try {
    buffer = Buffer.from(match[2], 'base64');
  } catch {
    return null;
  }
  if (buffer.length === 0 || buffer.length > maxBytes) return null;

  // Verify real file signature (magic bytes)
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (declared === 'jpeg' && isJpeg) return { mime: 'image/jpeg', ext: 'jpg', buffer };
  if (declared === 'png' && isPng) return { mime: 'image/png', ext: 'png', buffer };
  if (declared === 'webp' && isWebp) return { mime: 'image/webp', ext: 'webp', buffer };
  return null;
}

export function sanitizeListingImages(raw: unknown): { images: string[]; rejectedCount: number } {
  if (!Array.isArray(raw)) return { images: [], rejectedCount: 0 };
  const valid: string[] = [];
  let rejectedCount = 0;
  for (const item of raw.slice(0, 6)) {
    if (typeof item !== 'string') {
      rejectedCount += 1;
      continue;
    }
    const trimmed = item.trim();
    if (trimmed.startsWith('data:')) {
      if (decodeAndValidateImageDataUrl(trimmed)) {
        valid.push(trimmed);
      } else {
        rejectedCount += 1;
      }
    } else if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
      if (trimmed.length <= 512 && !/[\r\n"<>]/.test(trimmed)) {
        valid.push(trimmed);
      } else {
        rejectedCount += 1;
      }
    } else {
      rejectedCount += 1;
    }
  }
  return { images: valid.slice(0, 4), rejectedCount };
}

export function getPrivateStorageDir(rootDir: string): string {
  const configured = process.env.PRIVATE_STORAGE_DIR?.trim();
  const base = configured ? path.resolve(configured) : path.resolve(rootDir, '.private_uploads');
  if (!fs.existsSync(base)) {
    fs.mkdirSync(base, { recursive: true, mode: 0o700 });
  }
  return base;
}

export function savePrivateReceipt(
  rootDir: string,
  dataUrl: string
): { storedName: string; mime: string; sha256: string; sizeBytes: number } | null {
  const decoded = decodeAndValidateImageDataUrl(dataUrl, MAX_IMAGE_BYTES);
  if (!decoded) return null;
  const baseDir = getPrivateStorageDir(rootDir);
  const storedName = `rcpt-${crypto.randomUUID()}.${decoded.ext}`;
  const fullPath = path.resolve(baseDir, storedName);
  if (!fullPath.startsWith(baseDir + path.sep)) return null;
  fs.writeFileSync(fullPath, decoded.buffer, { mode: 0o600 });
  const sha256 = crypto.createHash('sha256').update(decoded.buffer).digest('hex');
  return { storedName, mime: decoded.mime, sha256, sizeBytes: decoded.buffer.length };
}

export function resolvePrivateReceiptPath(rootDir: string, storedName: string): { fullPath: string; mime: string } | null {
  const cleanName = path.basename(storedName);
  if (!/^rcpt-[a-f0-9-]{36}\.(jpg|png|webp)$/.test(cleanName)) return null;
  const baseDir = getPrivateStorageDir(rootDir);
  const fullPath = path.resolve(baseDir, cleanName);
  if (!fullPath.startsWith(baseDir + path.sep)) return null;
  if (!fs.existsSync(fullPath)) return null;
  const ext = path.extname(cleanName).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  return { fullPath, mime };
}
