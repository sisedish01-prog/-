/**
 * Live API & Security Regression Suite for Maraki Gebeya
 * Runs against an active server instance (default http://127.0.0.1:3000)
 * Verifies: health endpoint, RBAC enforcement, privilege escalation blocks,
 * CSRF checks, cross-user ownership isolation, account lockout, private
 * payment receipt protection, physical-book PDF rejection, and XSS/SQLi safety.
 *
 * Usage: npx --yes tsx scripts/test-security.ts
 */

import assert from 'node:assert/strict';

const BASE = (process.env.TEST_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

interface ReqRes {
  status: number;
  headers: Headers;
  json: Record<string, any>;
  cookie: string;
}

async function req(
  path: string,
  opts: {
    method?: string;
    body?: unknown;
    cookie?: string;
    csrf?: string;
    headers?: Record<string, string>;
  } = {}
): Promise<ReqRes> {
  const headers: Record<string, string> = {
    ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    ...(opts.cookie ? { Cookie: opts.cookie } : {}),
    ...(opts.csrf ? { 'X-CSRF-Token': opts.csrf } : {}),
    ...(opts.headers || {}),
  };
  const res = await fetch(`${BASE}${path}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const rawSetCookie = res.headers.getSetCookie?.() || [];
  const cookieHeader = rawSetCookie
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
  let json: Record<string, any> = {};
  try {
    json = (await res.json()) as Record<string, any>;
  } catch {
    // ignore non-JSON
  }
  return { status: res.status, headers: res.headers, json, cookie: cookieHeader };
}

async function run(): Promise<void> {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  };

  // 1. Health & Payment Methods
  await check('GET /api/v1/health returns storage driver & honest gateway states', async () => {
    const r = await req('/api/v1/health');
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.ok(r.json.data.storageDriver === 'json_dev' || r.json.data.storageDriver === 'mysql');
    assert.ok(Array.isArray(r.json.data.paymentGateways));
  });

  await check('GET /api/v1/payments/methods lists all 7 Ethiopian methods', async () => {
    const r = await req('/api/v1/payments/methods');
    assert.equal(r.status, 200);
    const ids = r.json.data.methods.map((m: any) => m.id);
    for (const expected of ['telebirr', 'cbe', 'awash', 'dashen', 'abyssinia', 'oromia', 'bank_transfer']) {
      assert.ok(ids.includes(expected), `Missing payment method: ${expected}`);
    }
  });

  // 2. Security Headers
  await check('Security headers present (nosniff, referrer-policy, no x-powered-by)', async () => {
    const r = await req('/api/v1/health');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(r.headers.get('x-powered-by'), null);
  });

  // 3. Unauthenticated admin & sensitive routes blocked
  await check('Unauthenticated /api/v1/admin/backup returns 401', async () => {
    const r = await req('/api/v1/admin/backup');
    assert.equal(r.status, 401);
  });

  await check('Unauthenticated /api/v1/admin/users returns 401', async () => {
    const r = await req('/api/v1/admin/users');
    assert.equal(r.status, 401);
  });

  await check('Unauthenticated PATCH /api/v1/admin/payment-proofs/pay-1 returns 401', async () => {
    const r = await req('/api/v1/admin/payment-proofs/pay-1', {
      method: 'PATCH',
      body: { status: 'approved', reason: 'bypass attempt' },
    });
    assert.equal(r.status, 401);
  });

  await check('Unauthenticated /api/v1/bootstrap redacts auditLogs, reports, verifications, paymentProofs', async () => {
    const r = await req('/api/v1/bootstrap');
    assert.equal(r.status, 200);
    assert.equal(r.json.data.auditLogs.length, 0);
    assert.equal(r.json.data.reports.length, 0);
    assert.equal(r.json.data.verifications.length, 0);
    assert.equal(r.json.data.paymentProofs.length, 0);
  });

  // 4. Privilege escalation blocked on public registration
  await check('POST /api/v1/auth/register blocks admin, super_admin, moderator roles with 403', async () => {
    for (const forbiddenRole of ['admin', 'super_admin', 'moderator']) {
      const r = await req('/api/v1/auth/register', {
        method: 'POST',
        body: {
          name: 'Escalation Test',
          email: `esc-${forbiddenRole}-${Date.now()}@example.com`,
          phone: '0911223344',
          password: 'Password123!',
          role: forbiddenRole,
        },
      });
      assert.equal(r.status, 403, `Expected 403 for role=${forbiddenRole}, got ${r.status}`);
    }
  });

  // 5. Register normal Seller A & Buyer B
  const ts = Date.now();
  const sellerEmail = `sec-seller-${ts}@example.com`;
  const buyerEmail = `sec-buyer-${ts}@example.com`;
  const password = 'SafePassword#2026';

  const regA = await req('/api/v1/auth/register', {
    method: 'POST',
    body: { name: 'Test Seller A', email: sellerEmail, phone: '0911334455', password, role: 'seller' },
  });
  assert.equal(regA.status, 201);
  const sellerCookie = regA.cookie;
  const sellerCsrf = regA.json.data.csrfToken as string;

  const regB = await req('/api/v1/auth/register', {
    method: 'POST',
    body: { name: 'Test Buyer B', email: buyerEmail, phone: '0911667788', password, role: 'buyer' },
  });
  assert.equal(regB.status, 201);
  const buyerCookie = regB.cookie;
  const buyerCsrf = regB.json.data.csrfToken as string;

  // 6. Non-admin blocked from admin endpoints
  await check('Authenticated seller blocked from /api/v1/admin/backup (403)', async () => {
    const r = await req('/api/v1/admin/backup', { cookie: sellerCookie });
    assert.equal(r.status, 403);
  });

  await check('Authenticated seller blocked from /api/v1/admin/users (403)', async () => {
    const r = await req('/api/v1/admin/users', { cookie: sellerCookie });
    assert.equal(r.status, 403);
  });

  // 7. CSRF protection enforced
  await check('Mutating cookie request without CSRF token or matching Origin is rejected (403)', async () => {
    const r = await req('/api/v1/listings', {
      method: 'POST',
      cookie: sellerCookie,
      body: {
        title: 'No CSRF Listing',
        description: 'Should be rejected by CSRF check.',
        listingType: 'sales',
        locationId: 'loc-bole',
        priceEtb: 1200,
      },
    });
    assert.equal(r.status, 403);
    assert.equal(r.json.error?.code, 'CSRF_INVALID');
  });

  // 8. Physical book PDF rejection & fake SVG upload rejection
  await check('Physical books reject PDF/eBook digital listings (400)', async () => {
    const r = await req('/api/v1/listings', {
      method: 'POST',
      cookie: sellerCookie,
      csrf: sellerCsrf,
      body: {
        title: 'Ethiopian History PDF Download',
        description: 'Instant ebook digital download PDF file.',
        listingType: 'books',
        locationId: 'loc-bole',
        priceEtb: 250,
      },
    });
    assert.equal(r.status, 400);
  });

  await check('Listing rejects malicious SVG/HTML data URL image (400)', async () => {
    const r = await req('/api/v1/listings', {
      method: 'POST',
      cookie: sellerCookie,
      csrf: sellerCsrf,
      body: {
        title: 'Valid Test Camera',
        description: 'Good condition DSLR camera in Bole Addis Ababa.',
        listingType: 'sales',
        locationId: 'loc-bole',
        priceEtb: 15000,
        images: ['data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+'],
      },
    });
    assert.equal(r.status, 400);
  });

  // 9. Create valid listing as Seller A, verify Buyer B cannot edit or delete it
  let createdListingId = '';
  await check('Seller A can create listing with valid CSRF token (201)', async () => {
    const r = await req('/api/v1/listings', {
      method: 'POST',
      cookie: sellerCookie,
      csrf: sellerCsrf,
      body: {
        title: 'Security Verification Coffee Grinder',
        description: 'Tested unit created by automated verification suite.',
        listingType: 'sales',
        locationId: 'loc-bole',
        priceEtb: 4500,
      },
    });
    assert.equal(r.status, 201);
    createdListingId = r.json.data.id;
    assert.ok(createdListingId);
  });

  await check('Buyer B cannot edit Seller A listing (403)', async () => {
    const r = await req(`/api/v1/listings/${createdListingId}`, {
      method: 'PUT',
      cookie: buyerCookie,
      csrf: buyerCsrf,
      body: { title: 'Tampered Title' },
    });
    assert.equal(r.status, 403);
  });

  await check('Buyer B cannot delete Seller A listing (403)', async () => {
    const r = await req(`/api/v1/listings/${createdListingId}`, {
      method: 'DELETE',
      cookie: buyerCookie,
      csrf: buyerCsrf,
    });
    assert.equal(r.status, 403);
  });

  // 10. Payment proof private screenshot upload (valid 1x1 PNG) stays pending & private
  const tinyPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2Z0AAAAASUVORK5CYII=';
  let proofId = '';
  await check('Payment proof with PNG receipt stays pending and blocks non-admin download', async () => {
    const r = await req('/api/v1/payment-proofs', {
      method: 'POST',
      cookie: sellerCookie,
      csrf: sellerCsrf,
      body: {
        planName: 'Pro Seller',
        amountEtb: 950,
        paymentMethod: 'dashen',
        transactionReference: `DASH-${ts}`,
        receiptDataUrl: tinyPng,
      },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.status, 'pending');
    assert.equal(r.json.data.receiptAttached, true);
    proofId = r.json.data.id;

    const dl = await req(`/api/v1/admin/payment-proofs/${proofId}/screenshot`, {
      cookie: sellerCookie,
    });
    assert.equal(dl.status, 403);

    const dlAnon = await req(`/api/v1/admin/payment-proofs/${proofId}/screenshot`);
    assert.equal(dlAnon.status, 401);
  });

  // 11. SQLi-like search input stays safe (200 JSON)
  await check('Search query with SQLi/XSS characters handled safely', async () => {
    const q = encodeURIComponent("' OR 1=1 -- <script>alert(1)</script>");
    const r = await req(`/api/v1/listings?q=${q}`);
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
  });

  // 12. Cleanup created listing as Seller A
  await check('Seller A can delete own listing (200)', async () => {
    const r = await req(`/api/v1/listings/${createdListingId}`, {
      method: 'DELETE',
      cookie: sellerCookie,
      csrf: sellerCsrf,
    });
    assert.equal(r.status, 200);
  });

  // 13. Account lockout after 5 failed logins (423)
  await check('Account locks after 5 consecutive failed logins (423)', async () => {
    const lockEmail = `lock-test-${ts}@example.com`;
    await req('/api/v1/auth/register', {
      method: 'POST',
      body: { name: 'Lockout Test', email: lockEmail, phone: '0911998877', password, role: 'buyer' },
    });
    for (let i = 0; i < 5; i += 1) {
      const bad = await req('/api/v1/auth/login', {
        method: 'POST',
        body: { email: lockEmail, password: 'WrongPassword!' },
      });
      assert.equal(bad.status, 401);
    }
    const locked = await req('/api/v1/auth/login', {
      method: 'POST',
      body: { email: lockEmail, password },
    });
    assert.equal(locked.status, 423);
  });

  console.log(`\nALL ${passed} SECURITY & API CHECKS PASSED.`);
}

run().catch((err) => {
  console.error('SECURITY TEST FAILED:', err);
  process.exit(1);
});
