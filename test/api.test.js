const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { after, test } = require('node:test');

const handler = require('../api/index.js');
const vercelConfig = require('../vercel.json');
const originalEnv = {
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY
};
const originalFetch = global.fetch;

after(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  global.fetch = originalFetch;
});

function invoke(url, method = 'GET', body = {}, headers = {}) {
  const response = {
    statusCode: 0,
    headers: {},
    body: '',
    writeHead(status, responseHeaders) {
      this.statusCode = status;
      this.headers = responseHeaders;
    },
    end(data) {
      this.body = data;
    }
  };
  return handler({ url, method, body, headers }, response).then(() => ({
    ...response,
    json: JSON.parse(response.body || 'null')
  }));
}

function configureAdmin() {
  process.env.ADMIN_PASSWORD = 'test-passcode';
  process.env.ADMIN_SESSION_SECRET = 'test-session-secret';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_test';
}

async function getAdminToken() {
  const login = await invoke('/api/index?__route=admin/login', 'POST', { password: 'test-passcode' });
  assert.equal(login.statusCode, 200);
  return login.json.token;
}

test('Vercel API routes rewrite to the shared serverless function', () => {
  const rewrite = vercelConfig.rewrites[0];
  assert.equal(rewrite.source, '/api/:path*');
  assert.equal(rewrite.destination, '/api/index?__route=:path*');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'api', 'index.js')));
});

test('Vercel clean routes point to existing page files', () => {
  for (const rewrite of vercelConfig.rewrites) {
    if (rewrite.source.startsWith('/api/')) continue;
    assert.ok(fs.existsSync(path.join(__dirname, '..', rewrite.destination.slice(1))));
  }
});

test('admin login grants a signed token required for catalog deletion', async () => {
  configureAdmin();

  let observedHeaders;
  global.fetch = async (_url, options) => {
    observedHeaders = options.headers;
    return new Response(JSON.stringify([{ id: 'ruby' }]), { status: 200 });
  };

  const login = await invoke('/api/index?__route=admin/login', 'POST', { password: 'test-passcode' });
  assert.equal(login.statusCode, 200);
  assert.equal(login.json.success, true);

  const denied = await invoke('/api/index?__route=gemstones/delete', 'POST', { id: 'ruby' });
  assert.equal(denied.statusCode, 401);

  const deleted = await invoke('/api/index?__route=gemstones/delete', 'POST', { id: 'ruby' }, {
    authorization: `Bearer ${login.json.token}`
  });
  assert.equal(deleted.statusCode, 200);
  assert.equal(deleted.json.cloudDeleted, true);
  assert.equal(observedHeaders.apikey, 'sb_secret_test');
  assert.equal(observedHeaders.Authorization, undefined);
});

test('admin gemstone creation stores the image in Supabase', async () => {
  configureAdmin();
  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/gemstones$/);
    assert.equal(options.method, 'POST');
    const saved = JSON.parse(options.body);
    assert.equal(saved[0].image_url, 'data:image/webp;base64,dGVzdA==');
    return new Response(JSON.stringify([{ id: 'ruby' }]), { status: 201 });
  };

  const token = await getAdminToken();
  const response = await invoke('/api/index?__route=gemstones/create', 'POST', {
    id: 'ruby',
    name: 'Ruby',
    priceINR: 1000,
    imageUrl: 'data:image/webp;base64,dGVzdA=='
  }, { authorization: `Bearer ${token}` });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json.success, true);
});

test('public order submission maps browser fields into a durable order row', async () => {
  configureAdmin();
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;

  const savedOrderRows = [];
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/gemstones?')) {
      return new Response(JSON.stringify([{
        id: 'ruby', name: 'Ruby', price_inr: 1000, in_stock: true
      }]), { status: 200 });
    }
    assert.match(url, /\/rest\/v1\/orders$/);
    const rows = JSON.parse(options.body);
    savedOrderRows.push(...rows);
    return new Response(JSON.stringify(rows.map(row => ({
      ...row,
      created_at: '2026-01-01T00:00:00.000Z'
    }))), { status: 201 });
  };

  const response = await invoke('/api/index?__route=orders/create', 'POST', {
    id: 'order-1',
    gemId: 'ruby',
    buyerName: 'Test Seeker',
    buyerGotra: 'Bharadwaja',
    buyerEmail: 'seeker@example.com',
    buyerPhone: '+910000000000',
    buyerAddress: 'Coimbatore',
    pujaIncluded: true
  });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json.emailRecipient, '');
  assert.equal(response.json.customerEmailStatus, 'NOT_CONFIGURED');
  assert.equal(savedOrderRows[0].buyer_name, 'Test Seeker');
  assert.equal(savedOrderRows[0].buyer_address, 'Coimbatore');
  assert.equal(savedOrderRows[0].total_price_inr, 1000);
  assert.equal(savedOrderRows[0].payload.buyer_email, 'seeker@example.com');
  assert.equal(savedOrderRows[0].payload.buyer_address, 'Coimbatore');
});

test('public contact submission is written to the inquiries table', async () => {
  configureAdmin();
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;

  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/inquiries$/);
    const rows = JSON.parse(options.body);
    assert.equal(rows[0].full_name, 'Test Seeker');
    assert.equal(rows[0].service_requested, 'Kundli');
    return new Response(JSON.stringify([{ id: 'inquiry-1' }]), { status: 201 });
  };

  const response = await invoke('/api/index?__route=contact', 'POST', {
    name: 'Test Seeker',
    email: 'seeker@example.com',
    phone: '+910000000000',
    service: 'Kundli',
    message: 'Please contact me.'
  });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json.saved, true);
  assert.equal(response.json.emailStatus, 'NOT_CONFIGURED');
});

test('public catalog reports missing Supabase environment clearly', async () => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  global.fetch = async () => {
    throw new Error('fetch should not be called without configuration');
  };

  const response = await invoke('/api/index?__route=gemstones');
  assert.equal(response.statusCode, 503);
  assert.match(response.json.error, /SUPABASE_URL/);
});
