// api/webhooks/rtdn.js — Google Play RTDN (Pub/Sub push) -> Telegram DM
// Drop-in draft for the keylauncher.app Vercel project (team loitq07).
// NOT deployed, NOT tested live. See README.md in this folder.
//
// Flow: Play publishes a DeveloperNotification to a Cloud Pub/Sub topic ->
// Pub/Sub POSTs the push envelope to this endpoint -> the function verifies
// the push request is really from Google (OIDC JWT, or a shared ?token=
// fallback) -> decodes the notification -> calls the Google Play Developer
// API with a service account to resolve the product and the ACTUAL amount
// charged for that order (orders.get — the notification itself carries NO
// price, and Play prices differ by country, so no fixed price table is
// used) -> sends Lợi a short Vietnamese Telegram DM.
//
// Env vars (set in Vercel, never hardcode here):
//   TELEGRAM_BOT_TOKEN            - BotFather token of the alert bot
//   TELEGRAM_CHAT_ID              - Lợi's personal Telegram chat/user id
//   GOOGLE_SERVICE_ACCOUNT_JSON   - the Play service-account JSON, whole file
//                                   contents pasted as one env var, OR:
//   GOOGLE_SERVICE_ACCOUNT_EMAIL  - service-account client_email (alternative)
//   GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY - service-account private_key, with
//                                   literal "\n" escaped as \\n (alternative)
//   PUBSUB_PUSH_SERVICE_ACCOUNT   - (recommended) email of the service account
//                                   Pub/Sub uses for push auth, e.g.
//                                   pubsub-push@<project>.iam.gserviceaccount.com
//   PUBSUB_AUDIENCE               - (optional) expected OIDC `aud` claim;
//                                   defaults to this endpoint's full URL
//   PUBSUB_SHARED_TOKEN           - (optional fallback) shared secret checked
//                                   against ?token= in the push URL; use only
//                                   if OIDC push auth is not configured
//
// Verified against Google's official docs on 2026-12-11 (see README.md):
//   - RTDN reference: developer.android.com/google/play/billing/rtdn-reference
//   - Setup: developer.android.com/google/play/billing/getting-ready
//   - Play Developer API: developers.google.com/android-publisher/api-ref
//     + orders.get (Order.total = final amount paid by the customer incl.
//     discounts/taxes, in the buyer's currency; LineItem.total per item;
//     verified via the googleapis Dart API reference for Order/LineItem)
//   - Pub/Sub push auth: cloud.google.com/pubsub/docs/authenticate-push-subscriptions

'use strict';

const crypto = require('crypto');

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const ENDPOINT_URL = 'https://www.keylauncher.app/api/webhooks/rtdn';
const ANDROIDPUBLISHER_SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

// Key Launcher + Quiet Words packages. RTDN must be enabled separately
// for EACH app in Play Console, all pointing at the same Pub/Sub topic.
const PACKAGES = new Set([
  'com.loitran.minimalt9launcher.free',
  'com.loitran.minimalt9launcher.pro',
  'com.lousifytech.quietwords',
]);

// Friendly app names for the DM, so one glance tells which app an order
// belongs to (the topic is shared, and voided/chargeback DMs carry no
// product name).
const APP_NAMES = {
  'com.loitran.minimalt9launcher.free': 'Key Launcher',
  'com.loitran.minimalt9launcher.pro': 'Key Launcher',
  'com.lousifytech.quietwords': 'Quiet Words',
};

function appName(packageName) {
  return APP_NAMES[packageName] || packageName || 'không rõ';
}

// Friendly names only — NEVER prices. Play prices differ by country, so a
// fixed USD table would show the wrong amount for non-US buyers. The DM
// price always comes from orders.get (the actual amount charged for that
// order, in the buyer's currency); see resolveOrderTotal below.
const PRODUCTS = [
  { match: 'minimal_t9_pro_lifetime', name: 'Pro Lifetime' },
  { match: 'minimal_t9_pro_yearly', name: 'Pro Yearly' },
  { match: 'minimal_t9_pro_monthly', name: 'Pro Monthly' },
  { match: 'quiet_words_pro_lifetime', name: 'Quiet Words Pro Lifetime' },
];

const SUBSCRIPTION_TYPES = {
  1: { label: 'Khôi phục đăng ký', alert: 'new' }, // SUBSCRIPTION_RECOVERED
  2: { label: 'Gia hạn', alert: 'renewal' }, // SUBSCRIPTION_RENEWED
  3: { label: 'Hủy đăng ký', alert: 'cancel' }, // SUBSCRIPTION_CANCELED
  4: { label: 'Đăng ký mới', alert: 'new' }, // SUBSCRIPTION_PURCHASED
  5: { label: 'Tạm giữ tài khoản', alert: null }, // SUBSCRIPTION_ON_HOLD
  6: { label: 'Trong thời gian gia hạn', alert: null }, // SUBSCRIPTION_IN_GRACE_PERIOD
  7: { label: 'Khôi phục đăng ký', alert: 'new' }, // SUBSCRIPTION_RESTARTED
  8: { label: 'Xác nhận đổi giá', alert: null }, // SUBSCRIPTION_PRICE_CHANGE_CONFIRMED (deprecated)
  9: { label: 'Hoãn gia hạn', alert: null }, // SUBSCRIPTION_DEFERRED
  10: { label: 'Tạm dừng đăng ký', alert: null }, // SUBSCRIPTION_PAUSED
  11: { label: 'Đổi lịch tạm dừng', alert: null }, // SUBSCRIPTION_PAUSE_SCHEDULE_CHANGED
  12: { label: 'Bị thu hồi', alert: 'cancel' }, // SUBSCRIPTION_REVOKED
  13: { label: 'Hết hạn', alert: 'cancel' }, // SUBSCRIPTION_EXPIRED
  17: { label: 'Đổi gói trong bundle', alert: null }, // SUBSCRIPTION_ITEMS_CHANGED
  18: { label: 'Đã lên lịch hủy', alert: null }, // SUBSCRIPTION_CANCELLATION_SCHEDULED
  19: { label: 'Cập nhật đổi giá', alert: null }, // SUBSCRIPTION_PRICE_CHANGE_UPDATED
  20: { label: 'Hủy giao dịch chờ xử lý', alert: 'cancel' }, // SUBSCRIPTION_PENDING_PURCHASE_CANCELED
  21: { label: 'Cập nhật chuyển gói', alert: null }, // SUBSCRIPTION_PLAN_TRANSITION_UPDATED
  22: { label: 'Cập nhật đồng ý tăng giá', alert: null }, // SUBSCRIPTION_PRICE_STEP_UP_CONSENT_UPDATED
};

// ---------------------------------------------------------------------------
// Small helpers (same wording/format as the RevenueCat draft where sensible)
// ---------------------------------------------------------------------------

function timingSafeEqual(a, b) {
  const da = crypto.createHash('sha256').update(String(a)).digest();
  const db = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(da, db);
}

function productName(productId) {
  const id = String(productId || '');
  const base = id.split(':')[0]; // strip Google Play base-plan suffix
  for (const p of PRODUCTS) {
    if (base === p.match || base.startsWith(p.match)) return p.name;
  }
  if (/tip/i.test(id)) return 'Tip (ủng hộ)';
  return id || 'sản phẩm không rõ';
}

function formatMoney(amount, currency) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return null;
  try {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(Number(amount));
  } catch (_) {
    return `${Number(amount)} ${currency || 'USD'}`;
  }
}

// USD conversion for the DM (Lợi, 2026-12-12). The exact charged amount
// in the buyer's currency stays first; the USD figure in parentheses is
// an approximation for quick mental accounting, from a free daily rate
// (open.er-api.com, no key, 160+ currencies). Cached per warm instance.
// Any failure just shows the original amount alone — a missing
// conversion must never block the alert itself.
let fxCache = null; // { rates, fetchedAt }
const FX_TTL_MS = 6 * 60 * 60 * 1000;

async function usdRate(currency) {
  // units of `currency` per 1 USD
  if (!fxCache || Date.now() - fxCache.fetchedAt > FX_TTL_MS) {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.result !== 'success' || !data.rates) {
      throw new Error(`FX lookup failed: HTTP ${res.status}`);
    }
    fxCache = { rates: data.rates, fetchedAt: Date.now() };
  }
  return fxCache.rates[currency] || null;
}

async function formatMoneyWithUsd(amount, currency) {
  const base = formatMoney(amount, currency);
  if (base === null) return null;
  const code = String(currency || 'USD').toUpperCase();
  if (code === 'USD' || !(Number(amount) > 0)) return base;
  try {
    const rate = await usdRate(code);
    if (!rate) return base;
    const usd = formatMoney(Number(amount) / rate, 'USD');
    return usd ? `${base} (≈ ${usd})` : base;
  } catch (err) {
    console.error('[rtdn] USD conversion failed:', err.message);
    return base;
  }
}

function formatTime(ms) {
  if (!ms) return 'không rõ thời gian';
  try {
    return new Date(Number(ms)).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (_) {
    return String(ms);
  }
}

// Google Money type: { currencyCode, units (string), nanos (int) }
function moneyToNumber(money) {
  if (!money) return null;
  const units = Number(money.units || 0);
  const nanos = Number(money.nanos || 0);
  if (Number.isNaN(units) || Number.isNaN(nanos)) return null;
  return units + nanos / 1e9;
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

// ---------------------------------------------------------------------------
// Pub/Sub push authentication (OIDC JWT)
// ---------------------------------------------------------------------------
// Pub/Sub sends NO signature/HMAC on the body. With an authenticated push
// subscription it attaches `Authorization: Bearer <OIDC JWT>`; the JWT proves
// WHO is calling (the push service account), not what was sent. Verify it
// with Google's public keys (fetched from the JWKS endpoint, cached).
// If OIDC is not configured on the subscription, Pub/Sub sends nothing at
// all — then the shared ?token= fallback is the only gate (weaker; prefer OIDC).

let jwksCache = null; // { keys, fetchedAt }

async function getJwks() {
  if (jwksCache && Date.now() - jwksCache.fetchedAt < 3600 * 1000) return jwksCache.keys;
  const res = await fetch(JWKS_URL, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`JWKS fetch failed: HTTP ${res.status}`);
  const jwks = await res.json();
  jwksCache = { keys: jwks.keys || [], fetchedAt: Date.now() };
  return jwksCache.keys;
}

function jwkToPem(jwk) {
  // RSA JWK -> PEM public key via Node's JWK support.
  return crypto.createPublicKey({ key: jwk, format: 'jwk' });
}

async function verifyPushJwt(req) {
  const header = req.headers && (req.headers.authorization || req.headers.Authorization);
  if (!header) return { ok: false, reason: 'no Authorization header' };
  const parts = String(header).split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return { ok: false, reason: 'not a Bearer token' };
  }
  const token = parts[1].trim();
  const segments = token.split('.');
  if (segments.length !== 3) return { ok: false, reason: 'not a JWT' };
  let payload;
  try {
    payload = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8'));
    // Header must carry a key id we can look up.
    JSON.parse(Buffer.from(segments[0], 'base64url').toString('utf8'));
  } catch (_) {
    return { ok: false, reason: 'undecodable JWT' };
  }
  const headerJson = JSON.parse(Buffer.from(segments[0], 'base64url').toString('utf8'));
  if (headerJson.alg !== 'RS256') return { ok: false, reason: 'alg is not RS256' };
  if (!GOOGLE_ISSUERS.has(payload.iss)) return { ok: false, reason: 'bad iss' };
  const expectedAud = process.env.PUBSUB_AUDIENCE || ENDPOINT_URL;
  if (payload.aud !== expectedAud) return { ok: false, reason: 'bad aud' };
  if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  if (payload.email_verified !== true) return { ok: false, reason: 'email not verified' };
  const expectedEmail = process.env.PUBSUB_PUSH_SERVICE_ACCOUNT;
  if (expectedEmail && payload.email !== expectedEmail) {
    return { ok: false, reason: 'wrong push service account' };
  }
  // RS256 signature check against Google's public keys.
  let keys;
  try {
    keys = await getJwks();
  } catch (err) {
    return { ok: false, reason: `JWKS unavailable: ${err.message}` };
  }
  const jwk = keys.find((k) => k.kid === headerJson.kid);
  if (!jwk) return { ok: false, reason: 'unknown kid' };
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${segments[0]}.${segments[1]}`);
  let valid = false;
  try {
    valid = verifier.verify(jwkToPem(jwk), Buffer.from(segments[2], 'base64url'));
  } catch (_) {
    valid = false;
  }
  if (!valid) return { ok: false, reason: 'bad signature' };
  return { ok: true, email: payload.email };
}

function queryToken(req) {
  // Plain Vercel Node functions expose req.query; fall back to parsing the URL.
  if (req.query && req.query.token) return String(req.query.token);
  try {
    return new URL(req.url || '', 'http://localhost').searchParams.get('token');
  } catch (_) {
    return null;
  }
}

async function isAuthenticatedPush(req) {
  // Preferred: OIDC JWT from Pub/Sub. Fallback: shared ?token= secret.
  const jwt = await verifyPushJwt(req);
  if (jwt.ok) return { ok: true, via: 'oidc', email: jwt.email };
  const shared = process.env.PUBSUB_SHARED_TOKEN;
  const token = queryToken(req);
  if (shared && token && timingSafeEqual(token, shared)) {
    return { ok: true, via: 'shared-token' };
  }
  return { ok: false, reason: jwt.reason };
}

// ---------------------------------------------------------------------------
// Google Play Developer API via service account (manual OAuth2 JWT flow)
// ---------------------------------------------------------------------------
// No google-auth-library dependency: build the signed JWT ourselves with
// Node's crypto, exchange it for a short-lived access token, cache it in
// memory until shortly before expiry. The service account needs the
// androidpublisher scope AND, in Play Console, the "View financial data"
// permission (docs: getting-ready, "Configure the Google Play Developer API").

let accessTokenCache = null; // { token, expiresAt }

function loadServiceAccount() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (raw) {
    const sa = JSON.parse(raw);
    if (!sa.client_email || !sa.private_key) throw new Error('service account JSON lacks client_email/private_key');
    return { clientEmail: sa.client_email, privateKey: sa.private_key };
  }
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  let key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  if (email && key) {
    key = key.replace(/\\n/g, '\n');
    return { clientEmail: email, privateKey: key };
  }
  throw new Error('no service account configured (GOOGLE_SERVICE_ACCOUNT_JSON or EMAIL+PRIVATE_KEY)');
}

function signJwt(clientEmail, privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = {
    iss: clientEmail,
    scope: ANDROIDPUBLISHER_SCOPE,
    aud: TOKEN_URL,
    exp: now + 3600,
    iat: now,
  };
  const input = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claim))}`;
  const sig = crypto.sign('RSA-SHA256', Buffer.from(input), privateKey);
  return `${input}.${sig.toString('base64url')}`;
}

async function getAccessToken() {
  if (accessTokenCache && accessTokenCache.expiresAt > Date.now() + 60 * 1000) {
    return accessTokenCache.token;
  }
  const sa = loadServiceAccount();
  const assertion = signJwt(sa.clientEmail, sa.privateKey);
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`Play OAuth token exchange failed: HTTP ${res.status} ${data.error || ''}`.trim());
  }
  accessTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000,
  };
  return accessTokenCache.token;
}

async function playGet(path) {
  const token = await getAccessToken();
  const res = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Play API ${path} failed: HTTP ${res.status} ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data;
}

// Look up the ACTUAL amount charged for one order via orders.get.
// GET /androidpublisher/v3/applications/{packageName}/orders/{orderId}
// returns an Order: { total: Money, lineItems: [{ productId, total: Money,
// listingPrice: Money, ... }], ... } (verified 2026-12-11, see README).
//   - Order.total: "The final amount paid by the customer, taking into
//     account discounts and taxes" — in the BUYER's currency. This is the
//     number that varies by country (a buyer in Vietnam does not pay the
//     US list price).
//   - LineItem.total: the same, per line item; listingPrice is only the
//     Play Store list price, NOT what was charged.
// Prefer the line item matching the product (an order can hold several
// items); fall back to the single line item, then the order-level total.
// Returns { amount, currency } or null when the shape is unexpected — the
// caller then shows "chưa lấy được giá" instead of guessing a price.
async function resolveOrderTotal(packageName, orderId, productId) {
  if (!orderId) return null;
  const order = await playGet(
    `/applications/${encodeURIComponent(packageName)}` +
      `/orders/${encodeURIComponent(orderId)}`,
  );
  const items = Array.isArray(order.lineItems) ? order.lineItems : [];
  let money = null;
  if (productId) {
    const base = String(productId).split(':')[0];
    const match = items.find((it) => String(it.productId || '').split(':')[0] === base);
    if (match && match.total) money = match.total;
  }
  if (!money && items.length === 1 && items[0].total) money = items[0].total;
  if (!money && order.total) money = order.total;
  if (!money) return null;
  const amount = moneyToNumber(money);
  if (amount === null || !money.currencyCode) return null;
  const firstItem = items[0] || {};
  return { amount, currency: money.currencyCode, productId: firstItem.productId || null };
}

// Best-effort buyer country for notifications that don't resolve the
// purchase themselves (one-time canceled, voided). Subscription tokens
// resolve directly; one-time needs the product id, which for voided
// purchases comes from the order's line item. Any failure returns null
// and the DM simply omits the country line.
async function resolveRegionCode(packageName, { productType, sku, purchaseToken }) {
  try {
    if (productType === 1 && purchaseToken) {
      const sub = await playGet(
        `/applications/${encodeURIComponent(packageName)}` +
          `/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`,
      );
      return sub.regionCode || null;
    }
    if (sku && purchaseToken) {
      const p = await playGet(
        `/applications/${encodeURIComponent(packageName)}` +
          `/purchases/products/${encodeURIComponent(sku)}` +
          `/tokens/${encodeURIComponent(purchaseToken)}`,
      );
      return p.regionCode || null;
    }
  } catch (err) {
    console.error('[rtdn] region lookup failed:', err.message);
  }
  return null;
}

// Resolve a subscription purchase: product id + order id + the ACTUAL
// amount charged this cycle (orders.get on latestSuccessfulOrderId).
// recurringPrice from subscriptionsv2 is only the plan price — it is NOT
// the amount charged (trials/intro offers differ, and Play prices vary by
// country) — so it is never shown in the DM.
async function resolveSubscription(packageName, purchaseToken) {
  const sub = await playGet(
    `/applications/${encodeURIComponent(packageName)}` +
      `/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`,
  );
  const item = (sub.lineItems && sub.lineItems[0]) || {};
  const orderId = item.latestSuccessfulOrderId || sub.latestOrderId || null;
  // Best-effort: if orders.get fails, price stays null and the DM says
  // "chưa lấy được giá" (the alert itself still goes out).
  let charged = null;
  try {
    charged = await resolveOrderTotal(packageName, orderId, item.productId);
  } catch (err) {
    console.error('[rtdn] orders.get lookup failed:', err.message);
  }
  return {
    productId: item.productId || null,
    price: charged ? charged.amount : null,
    currency: charged ? charged.currency : null,
    orderId,
    regionCode: sub.regionCode || null,
    testPurchase: !!sub.testPurchase,
    // A trial/intro cycle is charged less (often 0) than the plan price;
    // the offerId naming a trial, or a 0 amount actually charged, is the
    // signal — recurringPrice is not consulted.
    trial:
      (item.offerDetails && /trial/i.test(String(item.offerDetails.offerId || ''))) ||
      (charged !== null && charged.amount === 0),
    state: sub.subscriptionState || null,
  };
}

// Resolve a one-time purchase: confirm state, get order id + region, and
// the ACTUAL amount charged (orders.get on the order id).
// NOTE: ProductPurchase itself carries NO price — that is exactly why the
// price comes from orders.get, never from a fixed table.
async function resolveOneTime(packageName, productId, purchaseToken) {
  const p = await playGet(
    `/applications/${encodeURIComponent(packageName)}` +
      `/purchases/products/${encodeURIComponent(productId)}` +
      `/tokens/${encodeURIComponent(purchaseToken)}`,
  );
  let charged = null;
  try {
    charged = await resolveOrderTotal(packageName, p.orderId, p.productId || productId);
  } catch (err) {
    console.error('[rtdn] orders.get lookup failed:', err.message);
  }
  return {
    productId: p.productId || productId,
    purchaseState: p.purchaseState, // 0 purchased, 1 canceled, 2 pending
    orderId: p.orderId || null,
    regionCode: p.regionCode || null,
    testPurchase: p.purchaseType === 0,
    purchaseTimeMillis: p.purchaseTimeMillis || null,
    chargedPrice: charged ? charged.amount : null,
    chargedCurrency: charged ? charged.currency : null,
  };
}

// ---------------------------------------------------------------------------
// Telegram
// ---------------------------------------------------------------------------

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    throw new Error('TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID chưa được cấu hình');
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(`Telegram sendMessage thất bại: HTTP ${res.status} ${data.description || ''}`.trim());
  }
  return data;
}

// ---------------------------------------------------------------------------
// Message building (Vietnamese, same style as the RevenueCat draft)
// ---------------------------------------------------------------------------

function buildTestMessage(notification) {
  return (
    '✅ [TEST] RTDN đã kết nối.\n' +
    `App: ${appName(notification.packageName)}\n` +
    `Lúc: ${formatTime(notification.eventTimeMillis)}\n` +
    'Đây là tin test từ Play Console, không phải đơn thật.'
  );
}

// Full country name in Vietnamese for the DM (Lợi, 2026-12-13: a bare
// currency or 2-letter code often doesn't say which country paid).
// Intl.DisplayNames is built into Node — no dependency, no lookup table.
let regionNames = null;
function countryName(regionCode) {
  const code = String(regionCode || '').toUpperCase();
  if (!code) return null;
  try {
    if (!regionNames) regionNames = new Intl.DisplayNames(['vi'], { type: 'region' });
    const name = regionNames.of(code);
    return name && name !== code ? `${name} (${code})` : code;
  } catch (_) {
    return code;
  }
}

function buildOrderMessage({ head, name, app, priceText, orderId, regionCode, timeMs, messageId, note }) {
  const lines = [
    `${head}: ${name}`,
    `App: ${app || 'không rõ'}`,
    `Giá: ${priceText}`,
    `Lúc: ${formatTime(timeMs)}`,
  ];
  if (orderId) lines.push(`Mã đơn: ${orderId}`);
  if (regionCode) lines.push(`Quốc gia: ${countryName(regionCode)}`);
  if (note) lines.push(note);
  if (messageId) lines.push(`Mã tin: ${messageId}`);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Handler (Vercel serverless function, CommonJS)
// ---------------------------------------------------------------------------

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // 1. Prove the request really comes from Google's Pub/Sub.
  const auth = await isAuthenticatedPush(req);
  if (!auth.ok) {
    console.error(`[rtdn] rejected push: ${auth.reason}`);
    return res.status(401).json({ ok: false, error: 'Unauthorized push' });
  }

  // 2. Decode the Pub/Sub push envelope: { message: { data: base64, ... } }.
  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!body) {
      const chunks = [];
      for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    }
  } catch (err) {
    console.error('[rtdn] Invalid JSON body:', err.message);
    return res.status(400).json({ ok: false, error: 'Invalid JSON' });
  }
  const messageId = (body.message && body.message.messageId) || null;
  let notification;
  try {
    const raw = Buffer.from((body.message && body.message.data) || '', 'base64').toString('utf8');
    notification = JSON.parse(raw);
  } catch (err) {
    console.error('[rtdn] Cannot decode message.data:', err.message);
    return res.status(400).json({ ok: false, error: 'Invalid message.data' });
  }
  if (!notification || !notification.packageName) {
    return res.status(400).json({ ok: false, error: 'Missing packageName' });
  }

  // 3. Ignore other apps' notifications (all covered apps share one topic;
  //    anything else is a misconfiguration, not an error).
  if (!PACKAGES.has(notification.packageName)) {
    console.log(`[rtdn] Ignored package ${notification.packageName} messageId=${messageId}`);
    return res.status(200).json({ ok: true, ignored: 'package' });
  }

  const timeMs = notification.eventTimeMillis;

  // 4. Test notification from Play Console ("Send Test Message").
  if (notification.testNotification) {
    try {
      await sendTelegram(buildTestMessage(notification));
    } catch (err) {
      console.error('[rtdn] Telegram failed (test):', err.message);
      return res.status(500).json({ ok: false, error: 'Telegram send failed' });
    }
    return res.status(200).json({ ok: true, type: 'TEST' });
  }

  // 5. Route by notification kind.
  try {
    // --- Subscription -----------------------------------------------------
    if (notification.subscriptionNotification) {
      const n = notification.subscriptionNotification;
      const info = SUBSCRIPTION_TYPES[n.notificationType] || { label: `Loại ${n.notificationType}`, alert: null };
      if (!info.alert) {
        console.log(`[rtdn] Ignored subscription type ${n.notificationType} messageId=${messageId}`);
        return res.status(200).json({ ok: true, ignored: `subscription:${n.notificationType}` });
      }
      let resolved = null;
      let resolveError = null;
      try {
        resolved = await resolveSubscription(notification.packageName, n.purchaseToken);
      } catch (err) {
        // Play API down: still tell Lợi an order happened, without details,
        // and ack the message (a retry would not fix a Play outage and the
        // alert itself is the point). The error is logged for diagnosis.
        resolveError = err.message;
        console.error('[rtdn] Play API lookup failed:', resolveError);
      }
      const name = productName(resolved && resolved.productId);
      // Price shown is ONLY the actual amount charged (orders.get). If that
      // lookup failed, say so — never fall back to the plan/list price,
      // which would be wrong for buyers outside the US.
      const priceText =
        resolved && resolved.price !== null && resolved.price !== undefined
          ? (await formatMoneyWithUsd(resolved.price, resolved.currency)) || 'chưa lấy được giá'
          : 'chưa lấy được giá';
      const heads = { new: '💰 Đơn mới', renewal: '🔁 Gia hạn', cancel: '⚠️ Hủy / hết hạn' };
      const note = [
        resolved && resolved.testPurchase ? 'Ghi chú: đơn test (license tester).' : null,
        resolved && resolved.trial ? 'Ghi chú: đang trong thời gian dùng thử, chưa thu đủ tiền.' : null,
        resolved && (resolved.price === null || resolved.price === undefined)
          ? 'Ghi chú: không lấy được số tiền thực thu từ Play API (orders.get).'
          : null,
        resolveError ? `Ghi chú: không lấy được chi tiết từ Play API (${resolveError.slice(0, 120)}).` : null,
      ]
        .filter(Boolean)
        .join('\n');
      await sendTelegram(
        buildOrderMessage({
          head: heads[info.alert],
          app: appName(notification.packageName),
          name: `${name} · ${info.label}`,
          priceText,
          orderId: resolved && resolved.orderId,
          regionCode: resolved && resolved.regionCode,
          timeMs,
          messageId,
          note: note || null,
        }),
      );
      return res.status(200).json({ ok: true, type: `subscription:${n.notificationType}` });
    }

    // --- One-time product (Lifetime, tips) --------------------------------
    if (notification.oneTimeProductNotification) {
      const n = notification.oneTimeProductNotification;
      if (n.notificationType === 2) {
        // ONE_TIME_PRODUCT_CANCELED — no money changes hands, so no price.
        await sendTelegram(
          buildOrderMessage({
            head: '⚠️ Hủy đơn',
            app: appName(notification.packageName),
            name: productName(n.sku),
            priceText: 'không thu tiền',
            orderId: null,
            regionCode: await resolveRegionCode(notification.packageName, {
              productType: 2,
              sku: n.sku,
              purchaseToken: n.purchaseToken,
            }),
            timeMs,
            messageId,
            note: null,
          }),
        );
        return res.status(200).json({ ok: true, type: 'oneTime:2' });
      }
      if (n.notificationType !== 1) {
        console.log(`[rtdn] Ignored one-time type ${n.notificationType} messageId=${messageId}`);
        return res.status(200).json({ ok: true, ignored: `oneTime:${n.notificationType}` });
      }
      let resolved = null;
      let resolveError = null;
      try {
        resolved = await resolveOneTime(notification.packageName, n.sku, n.purchaseToken);
      } catch (err) {
        resolveError = err.message;
        console.error('[rtdn] Play API lookup failed:', resolveError);
      }
      // Only alert for a confirmed purchase; a pending (2) or canceled (1)
      // state means no money changed hands yet / anymore.
      if (resolved && resolved.purchaseState !== 0) {
        console.log(`[rtdn] One-time purchaseState=${resolved.purchaseState}, no alert messageId=${messageId}`);
        return res.status(200).json({ ok: true, ignored: `oneTime:state:${resolved.purchaseState}` });
      }
      // Price shown is ONLY the actual amount charged (orders.get on the
      // order id from products.get) — never a fixed list price.
      const priceText =
        resolved && resolved.chargedPrice !== null && resolved.chargedPrice !== undefined
          ? (await formatMoneyWithUsd(resolved.chargedPrice, resolved.chargedCurrency)) || 'chưa lấy được giá'
          : 'chưa lấy được giá';
      const note = [
        resolved && resolved.testPurchase ? 'Ghi chú: đơn test (license tester).' : null,
        resolveError ? `Ghi chú: không xác minh được với Play API (${resolveError.slice(0, 120)}).` : null,
        resolved && (resolved.chargedPrice === null || resolved.chargedPrice === undefined)
          ? 'Ghi chú: không lấy được số tiền thực thu từ Play API (orders.get).'
          : null,
      ]
        .filter(Boolean)
        .join('\n');
      await sendTelegram(
        buildOrderMessage({
          head: '💰 Đơn mới',
          app: appName(notification.packageName),
          name: `${productName(n.sku)} · mua một lần`,
          priceText,
          orderId: resolved && resolved.orderId,
          regionCode: resolved && resolved.regionCode,
          timeMs,
          messageId,
          note: note || null,
        }),
      );
      return res.status(200).json({ ok: true, type: 'oneTime:1' });
    }

    // --- Voided purchase (refund) -----------------------------------------
    if (notification.voidedPurchaseNotification) {
      const n = notification.voidedPurchaseNotification;
      const kind = n.productType === 1 ? 'đăng ký' : n.productType === 2 ? 'mua một lần' : 'mua hàng';
      const refund = n.refundType === 2 ? 'hoàn một phần' : 'hoàn toàn bộ';
      // Best-effort: show the actual refunded amount from orders.get; if
      // that lookup fails, fall back to the refund type alone.
      let amountText = null;
      let charged = null;
      try {
        charged = await resolveOrderTotal(notification.packageName, n.orderId, null);
        if (charged) amountText = await formatMoneyWithUsd(charged.amount, charged.currency);
      } catch (err) {
        console.error('[rtdn] orders.get lookup failed (voided):', err.message);
      }
      await sendTelegram(
        buildOrderMessage({
          head: '⚠️ Hoàn tiền',
          app: appName(notification.packageName),
          name: `${kind} bị void`,
          priceText: amountText ? `${amountText} (${refund})` : refund,
          orderId: n.orderId || null,
          regionCode: await resolveRegionCode(notification.packageName, {
            productType: n.productType,
            sku: charged && charged.productId,
            purchaseToken: n.purchaseToken,
          }),
          timeMs,
          messageId,
          note: null,
        }),
      );
      return res.status(200).json({ ok: true, type: 'voided' });
    }

    // --- Pending refund review (chargeback, 24h to respond) ---------------
    if (notification.pendingRefundReviewNotification) {
      const n = notification.pendingRefundReviewNotification;
      await sendTelegram(
        '⚠️ Chargeback cần xem xét trong 24h\n' +
          `App: ${appName(notification.packageName)}\n` +
          `Mã đơn: ${n.orderId || 'không rõ'}\n` +
          `Lúc: ${formatTime(timeMs)}\n` +
          `Mã tin: ${messageId || 'không rõ'}\n` +
          'Mở Play Console để trả lời bằng ReviewRefund API.',
      );
      return res.status(200).json({ ok: true, type: 'pendingRefundReview' });
    }

    console.log(`[rtdn] Unknown notification shape messageId=${messageId}`);
    return res.status(200).json({ ok: true, ignored: 'unknown-shape' });
  } catch (err) {
    // Telegram (or an unexpected) failure: return 500 so Pub/Sub redelivers.
    // Pub/Sub push redelivery uses exponential backoff; a duplicate DM is
    // possible if Telegram actually succeeded but the response was lost —
    // the messageId printed in every DM makes duplicates recognisable.
    console.error('[rtdn] Handler failed:', err.message);
    return res.status(500).json({ ok: false, error: 'Handler failed' });
  }
};
