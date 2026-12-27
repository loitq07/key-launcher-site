const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { test } = require('node:test');

// Sign with a throwaway key pair: the real private key only exists on the server.
const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
process.env.LICENSE_PRIVATE_KEY_PEM = privateKey.export({ type: 'pkcs8', format: 'pem' });
process.env.LICENSE_PUBLIC_KEY_PEM = publicKey.export({ type: 'spki', format: 'pem' });

const { generateLicense, verifyLicense, EMBEDDED_PUBLIC_KEY_BASE64 } = require('../api/_license.cjs');

test('license generator produces valid cryptographically verifiable ECDSA P-256 license', () => {
  const email = 'user@example.com';
  const { key, payload } = generateLicense({ email, type: 'LIFETIME' });

  assert.ok(key.startsWith('KL1.'));
  assert.equal(payload.email, 'user@example.com');
  assert.equal(payload.type, 'LIFETIME');
  assert.equal(payload.exp, 0);

  const verification = verifyLicense(key);
  assert.equal(verification.valid, true);
  assert.equal(verification.payload.email, 'user@example.com');
  assert.equal(verification.payload.type, 'LIFETIME');
  assert.equal(verification.payload.app, 'com.loitran.minimalt9launcher');
});

test('license validator rejects tampered payload or signature', () => {
  const { key } = generateLicense({ email: 'genuine@example.com', type: 'LIFETIME' });
  const parts = key.split('.');

  // Tamper with payload
  const tamperedKey = `${parts[0]}.eyJuYW1lIjoiZmFrZSJ9.${parts[2]}`;
  const check1 = verifyLicense(tamperedKey);
  assert.equal(check1.valid, false);

  // Tamper with signature
  const tamperedSig = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -4)}XXXX`;
  const check2 = verifyLicense(tamperedSig);
  assert.equal(check2.valid, false);
});

test('license validator detects expired license', () => {
  // Expired license: expiresInDays = -1
  const { key } = generateLicense({ email: 'expired@example.com', type: 'YEARLY', expiresInDays: -1 });
  const result = verifyLicense(key);
  assert.equal(result.valid, false);
  assert.equal(result.expired, true);
  assert.ok(result.error.includes('expired'));
});

function mockResponse() {
  return {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

test('a paid PayOS order gets the plan that was paid for, not the plan in the URL', async t => {
  process.env.PAYOS_CLIENT_ID = 'client';
  process.env.PAYOS_API_KEY = 'api';
  let order;
  t.mock.method(global, 'fetch', async () => ({ json: async () => ({ code: '00', data: order }) }));
  t.mock.method(console, 'error', () => {});
  const checkStatus = require('../api/payos/check-status.js');
  const check = async (amount, amountPaid, plan) => {
    order = { status: 'PAID', amount, amountPaid };
    const res = mockResponse();
    await checkStatus({ method: 'GET', query: { orderCode: '1', email: 'a@example.com', plan } }, res);
    return res;
  };

  const yearly = await check(49000, 49000, 'lifetime');
  assert.equal(yearly.code, 200);
  assert.equal(yearly.body.payload.type, 'YEARLY');
  assert.ok(yearly.body.payload.exp > 0);

  const lifetime = await check(129000, 129000, 'yearly');
  assert.equal(lifetime.body.payload.type, 'LIFETIME');
  assert.equal(lifetime.body.payload.exp, 0);

  for (const [amount, paid] of [[2000, 2000], [129000, 1000]]) {
    const res = await check(amount, paid, 'lifetime');
    assert.equal(res.code, 409);
    assert.equal(res.body.key, undefined);
  }
});
