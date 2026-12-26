const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { after, test } = require('node:test');
const nodemailer = require('nodemailer');

const handler = require('../api/index.js');
const vercelConfig = require('../vercel.json');
const originalEnv = {
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  VERCEL: process.env.VERCEL,
  NODE_ENV: process.env.NODE_ENV,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASSWORD: process.env.SMTP_PASSWORD,
  SMTP_FROM: process.env.SMTP_FROM,
  NOTIFICATION_EMAIL: process.env.NOTIFICATION_EMAIL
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
  const originalFetch = global.fetch;
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync('test-passcode', salt, 64, {
    N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024
  });
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/admin_credentials?')) {
      return new Response(JSON.stringify([{
        id: 'primary',
        password_salt: salt.toString('base64url'),
        password_hash: hash.toString('base64url')
      }]), { status: 200 });
    }
    return originalFetch(url, options);
  };
  try {
    const login = await invoke('/api/index?__route=admin/login', 'POST', { password: 'test-passcode' });
    assert.equal(login.statusCode, 200);
    return login.json.token;
  } finally {
    global.fetch = originalFetch;
  }
}

test('Vercel API routes rewrite to the shared serverless function', () => {
  const [nestedApiRewrite, apiRewrite] = vercelConfig.rewrites;
  assert.deepEqual(nestedApiRewrite, {
    source: '/api/:resource/:action',
    destination: '/api/index?__route=:resource/:action'
  });
  assert.deepEqual(apiRewrite, {
    source: '/api/:resource',
    destination: '/api/index?__route=:resource'
  });
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'api', 'index.js')));
});

test('Vercel clean routes point to existing page files', () => {
  for (const rewrite of vercelConfig.rewrites) {
    if (rewrite.source.startsWith('/api/')) continue;
    assert.ok(fs.existsSync(path.join(__dirname, '..', rewrite.destination.slice(1))));
  }
  assert.ok(vercelConfig.rewrites.some(route => route.source === '/updates' && route.destination === '/admin.html'));
});

test('admin login grants a signed token required for catalog deletion', async () => {
  configureAdmin();

  let observedHeaders;
  global.fetch = async (_url, options) => {
    observedHeaders = options.headers;
    return new Response(JSON.stringify([{ id: 'ruby' }]), { status: 200 });
  };

  const token = await getAdminToken();

  const denied = await invoke('/api/index?__route=gemstones/delete', 'POST', { id: 'ruby' });
  assert.equal(denied.statusCode, 401);

  const deleted = await invoke('/api/index?__route=gemstones/delete', 'POST', { id: 'ruby' }, {
    authorization: `Bearer ${token}`
  });
  assert.equal(deleted.statusCode, 200);
  assert.equal(deleted.json.cloudDeleted, true);
  assert.equal(observedHeaders.apikey, 'sb_secret_test');
  assert.equal(observedHeaders.Authorization, 'Bearer sb_secret_test');
});

test('first admin login stores only a salted hash in Supabase', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://credential-bootstrap-test.supabase.co';
  const credentials = [];
  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/admin_credentials/);
    if (options.method === 'POST') {
      credentials.push(...JSON.parse(options.body));
      return new Response(null, { status: 201 });
    }
    return new Response(JSON.stringify(credentials), { status: 200 });
  };

  const login = await invoke('/api/index?__route=admin/login', 'POST', { password: 'test-passcode' });
  assert.equal(login.statusCode, 200);
  assert.equal(credentials.length, 1);
  assert.equal(credentials[0].id, 'primary');
  assert.notEqual(credentials[0].password_hash, 'test-passcode');
  assert.notEqual(credentials[0].password_salt, 'test-passcode');

  delete process.env.ADMIN_PASSWORD;
  const validPassword = await invoke('/api/index?__route=admin/login', 'POST', { password: 'test-passcode' });
  assert.equal(validPassword.statusCode, 200);
  const wrongPassword = await invoke('/api/index?__route=admin/login', 'POST', { password: 'wrong-password' });
  assert.equal(wrongPassword.statusCode, 401);
});

test('admin credential lookup is cached in a warm production-mode instance', async () => {
  const savedEnv = {
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    VERCEL: process.env.VERCEL,
    NODE_ENV: process.env.NODE_ENV
  };
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync('test-passcode', salt, 64, {
    N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024
  });
  let credentialLookups = 0;
  process.env.ADMIN_PASSWORD = 'test-passcode';
  process.env.ADMIN_SESSION_SECRET = 'test-session-secret';
  process.env.SUPABASE_URL = 'https://credential-cache-test.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_credential_cache_test';
  delete process.env.VERCEL;
  process.env.NODE_ENV = 'production';
  global.fetch = async url => {
    assert.match(url, /\/rest\/v1\/admin_credentials\?/);
    credentialLookups += 1;
    return new Response(JSON.stringify([{
      id: 'primary',
      password_salt: salt.toString('base64url'),
      password_hash: hash.toString('base64url')
    }]), { status: 200 });
  };

  try {
    const first = await invoke('/api/index?__route=admin/login', 'POST', { password: 'test-passcode' });
    const second = await invoke('/api/index?__route=admin/login', 'POST', { password: 'test-passcode' });
    assert.equal(first.statusCode, 200);
    assert.equal(second.statusCode, 200);
    assert.equal(credentialLookups, 1);
  } finally {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    global.fetch = originalFetch;
  }
});

test('unresponsive Supabase requests time out with an explicit gateway error', async () => {
  configureAdmin();
  global.fetch = async () => new Promise(() => {});
  const startedAt = Date.now();
  const response = await invoke('/api/index?__route=gemstones');
  const elapsedMs = Date.now() - startedAt;
  assert.equal(response.statusCode, 504);
  assert.match(response.json.error, /did not respond within 5000 ms/);
  assert.ok(elapsedMs < 5500, `Timed-out request took ${elapsedMs} ms`);
});

test('public gemstone catalog accepts a cold Supabase read and caches its result briefly', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://public-gemstone-cold-read-test.supabase.co';
  let catalogReads = 0;
  global.fetch = async url => {
    assert.match(url, /\/rest\/v1\/gemstones\?select=\*&order=created_at\.asc$/);
    catalogReads += 1;
    await new Promise(resolve => setTimeout(resolve, 1900));
    return new Response(JSON.stringify([{
      id: 'ruby',
      name: 'Ruby',
      price_inr: 1000,
      in_stock: true,
      image_url: ''
    }]), { status: 200 });
  };

  const first = await invoke('/api/index?__route=gemstones');
  assert.equal(first.statusCode, 200);
  assert.equal(first.json[0].id, 'ruby');
  const cached = await invoke('/api/index?__route=gemstones');
  assert.equal(cached.statusCode, 200);
  assert.equal(catalogReads, 1);
});

test('admin gemstone creation stores a Cloudinary URL in Supabase', async () => {
  configureAdmin();
  const imageUrl = 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/ruby.webp';
  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/gemstones$/);
    assert.equal(options.method, 'POST');
    const saved = JSON.parse(options.body);
    assert.equal(saved[0].image_url, imageUrl);
    return new Response(JSON.stringify([{ id: 'ruby' }]), { status: 201 });
  };

  const token = await getAdminToken();
  const invalid = await invoke('/api/index?__route=gemstones/create', 'POST', {
    id: 'ruby',
    name: 'Ruby',
    priceINR: 1000,
    imageUrl: 'data:image/webp;base64,dGVzdA=='
  }, { authorization: `Bearer ${token}` });
  assert.equal(invalid.statusCode, 400);

  const response = await invoke('/api/index?__route=gemstones/create', 'POST', {
    id: 'ruby',
    name: 'Ruby',
    priceINR: 1000,
    imageUrl
  }, { authorization: `Bearer ${token}` });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json.success, true);
});

test('admin gemstone creation allows a cold Supabase write', async () => {
  configureAdmin();
  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/gemstones$/);
    assert.equal(options.method, 'POST');
    await new Promise(resolve => setTimeout(resolve, 2000));
    return new Response(JSON.stringify([{ id: 'cold-ruby' }]), { status: 201 });
  };

  const token = await getAdminToken();
  const response = await invoke('/api/index?__route=gemstones/create', 'POST', {
    id: 'cold-ruby',
    name: 'Ruby',
    priceINR: 1000
  }, { authorization: `Bearer ${token}` });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json.success, true);
});

test('admin can add and delete a gemstone through the Supabase API', async () => {
  configureAdmin();
  const gemstones = [];
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, method: options.method });
    if (options.method === 'POST') {
      gemstones.push(...JSON.parse(options.body));
      return new Response(JSON.stringify([{ id: gemstones[0].id }]), { status: 201 });
    }
    if (options.method === 'DELETE') {
      const id = new URL(url).searchParams.get('id').replace('eq.', '');
      const index = gemstones.findIndex(gemstone => gemstone.id === id);
      const [deleted] = index === -1 ? [] : gemstones.splice(index, 1);
      return new Response(JSON.stringify(deleted ? [{ id: deleted.id }] : []), { status: 200 });
    }
    throw new Error(`Unexpected Supabase method: ${options.method}`);
  };

  const token = await getAdminToken();
  const headers = { authorization: `Bearer ${token}` };
  const created = await invoke('/api/index?__route=gemstones/create', 'POST', {
    id: 'sapphire',
    name: 'Blue Sapphire',
    priceINR: 4500
  }, headers);
  assert.equal(created.statusCode, 201);
  assert.equal(gemstones.length, 1);

  const deleted = await invoke('/api/index?__route=gemstones/delete', 'POST', {
    id: 'sapphire'
  }, headers);
  assert.equal(deleted.statusCode, 200);
  assert.equal(deleted.json.success, true);
  assert.equal(deleted.json.cloudDeleted, true);
  assert.equal(gemstones.length, 0);
  assert.deepEqual(requests.map(request => request.method), ['POST', 'DELETE']);
});

test('visitor tracking stores page views and returns a protected total count', async () => {
  configureAdmin();
  const visitorId = 'c0a80123-4567-489a-8abc-0123456789ab';
  let upsertOptions;
  let pageViewOptions;
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/site_visitors?on_conflict=visitor_id')) {
      upsertOptions = options;
      return new Response(null, { status: 204 });
    }
    if (url.endsWith('/rest/v1/site_page_views')) {
      pageViewOptions = options;
      return new Response(null, { status: 201 });
    }
    assert.match(url, /\/rest\/v1\/site_page_views\?select=id&limit=1$/);
    assert.equal(options.headers.Prefer, 'count=exact');
    return new Response('[]', {
      status: 200,
      headers: { 'Content-Range': '0-0/128' }
    });
  };

  const tracked = await invoke('/api/index?__route=visits', 'POST', { visitorId, pagePath: '/gemstones' });
  assert.equal(tracked.statusCode, 202);
  assert.equal(upsertOptions.method, 'POST');
  assert.equal(upsertOptions.headers.Prefer, 'resolution=merge-duplicates,return=minimal');
  assert.deepEqual(JSON.parse(pageViewOptions.body), [{ page_path: '/gemstones' }]);

  const invalid = await invoke('/api/index?__route=visits', 'POST', { visitorId: 'not-a-uuid' });
  assert.equal(invalid.statusCode, 400);
  const invalidPath = await invoke('/api/index?__route=visits', 'POST', { visitorId, pagePath: '/admin?token=secret' });
  assert.equal(invalidPath.statusCode, 400);

  const unauthorized = await invoke('/api/index?__route=visits');
  assert.equal(unauthorized.statusCode, 401);

  const token = await getAdminToken();
  const count = await invoke('/api/index?__route=visits', 'GET', {}, {
    authorization: `Bearer ${token}`
  });
  assert.equal(count.statusCode, 200);
  assert.equal(count.json.totalViews, 128);
  assert.equal(count.json.totalViewsError, null);
});

test('page views are recorded even if the anonymous visitor update fails', async () => {
  configureAdmin();
  const originalWarn = console.warn;
  console.warn = () => {};
  global.fetch = async url => {
    if (url.includes('/rest/v1/site_visitors?')) throw new Error('Visitor update unavailable.');
    assert.equal(url.endsWith('/rest/v1/site_page_views'), true);
    return new Response(null, { status: 201 });
  };
  try {
    const response = await invoke('/api/index?__route=visits', 'POST', {
      visitorId: 'c0a80123-4567-489a-8abc-0123456789ab',
      pagePath: '/gemstones'
    });
    assert.equal(response.statusCode, 202);
    assert.equal(response.json.pageViewRecorded, true);
  } finally {
    console.warn = originalWarn;
  }
});

test('page-view date filters return daily counts for inclusive India-time dates', async () => {
  configureAdmin();
  const token = await getAdminToken();
  let observedBody;
  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/rpc\/get_site_page_view_daily_counts$/);
    assert.equal(options.method, 'POST');
    observedBody = JSON.parse(options.body);
    return new Response(JSON.stringify([
      { view_date: '2026-12-24', views: 3 },
      { view_date: '2026-12-26', views: 2 }
    ]), { status: 200 });
  };

  const response = await invoke(
    '/api/index?__route=admin/page-views&from=2026-12-24&to=2026-12-26',
    'GET',
    {},
    { authorization: `Bearer ${token}` }
  );
  assert.equal(response.statusCode, 200);
  assert.equal(observedBody.p_start_at, '2026-12-23T18:30:00.000Z');
  assert.equal(observedBody.p_end_at, '2026-12-26T18:30:00.000Z');
  assert.equal(response.json.totalViews, 5);
  assert.deepEqual(response.json.dailyViews, [
    { date: '2026-12-24', views: 3 },
    { date: '2026-12-25', views: 0 },
    { date: '2026-12-26', views: 2 }
  ]);

  const invalid = await invoke(
    '/api/index?__route=admin/page-views&from=2026-02-30&to=2026-03-01',
    'GET',
    {},
    { authorization: `Bearer ${token}` }
  );
  assert.equal(invalid.statusCode, 400);
});

test('all-days page-view filter returns history from the earliest recorded day', async () => {
  configureAdmin();
  const token = await getAdminToken();
  const indiaOffsetMs = 330 * 60 * 1000;
  const today = new Date(Date.now() + indiaOffsetMs);
  const firstDay = new Date(today);
  firstDay.setUTCDate(firstDay.getUTCDate() - 1);
  const firstDate = firstDay.toISOString().slice(0, 10);
  const earliestTimestamp = new Date(Date.UTC(
    firstDay.getUTCFullYear(),
    firstDay.getUTCMonth(),
    firstDay.getUTCDate()
  ) - indiaOffsetMs).toISOString();
  const endExclusiveDay = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate() + 1
  );
  let observedBody;
  global.fetch = async (url, options = {}) => {
    if (url.includes('/rest/v1/site_page_views?')) {
      assert.match(url, /order=viewed_at\.asc&limit=1$/);
      return new Response(JSON.stringify([{ viewed_at: earliestTimestamp }]), { status: 200 });
    }
    assert.match(url, /\/rest\/v1\/rpc\/get_site_page_view_daily_counts$/);
    observedBody = JSON.parse(options.body);
    return new Response(JSON.stringify([{ view_date: firstDate, views: 4 }]), { status: 200 });
  };

  const response = await invoke(
    '/api/index?__route=admin/page-views&all=true',
    'GET',
    {},
    { authorization: `Bearer ${token}` }
  );
  assert.equal(response.statusCode, 200);
  assert.equal(observedBody.p_start_at, earliestTimestamp);
  assert.equal(
    observedBody.p_end_at,
    new Date(endExclusiveDay - indiaOffsetMs).toISOString()
  );
  assert.equal(response.json.totalViews, 4);
  assert.deepEqual(response.json.dailyViews, [
    { date: firstDate, views: 4 },
    { date: today.toISOString().slice(0, 10), views: 0 }
  ]);
});

test('all-days page-view filter handles an empty history without a daily query', async () => {
  configureAdmin();
  const token = await getAdminToken();
  global.fetch = async url => {
    assert.match(url, /\/rest\/v1\/site_page_views\?select=viewed_at&order=viewed_at\.asc&limit=1$/);
    return new Response('[]', { status: 200 });
  };
  const response = await invoke(
    '/api/index?__route=admin/page-views&all=true',
    'GET',
    {},
    { authorization: `Bearer ${token}` }
  );
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json, { from: null, to: null, totalViews: 0, dailyViews: [] });
});

test('daily page-view filters clearly request the schema update when the SQL function is missing', async () => {
  configureAdmin();
  const token = await getAdminToken();
  global.fetch = async url => {
    assert.match(url, /\/rest\/v1\/rpc\/get_site_page_view_daily_counts$/);
    return new Response(JSON.stringify({
      message: 'Could not find the function public.get_site_page_view_daily_counts(p_start_at, p_end_at) in the schema cache'
    }), { status: 404 });
  };
  const response = await invoke(
    '/api/index?__route=admin/page-views&from=2026-12-24&to=2026-12-26',
    'GET',
    {},
    { authorization: `Bearer ${token}` }
  );
  assert.equal(response.statusCode, 503);
  assert.match(response.json.error, /updated supabase_schema\.sql/i);
});

test('Cloudinary usage reports connection and storage without returning credentials', async () => {
  configureAdmin();
  const envNames = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const savedEnv = Object.fromEntries(envNames.map(name => [name, process.env[name]]));
  const savedFetch = global.fetch;
  process.env.CLOUDINARY_CLOUD_NAME = 'usage-test-cloud';
  process.env.CLOUDINARY_API_KEY = 'usage-test-key';
  process.env.CLOUDINARY_API_SECRET = 'usage-test-secret';
  try {
    const token = await getAdminToken();
    global.fetch = async (url, options) => {
      assert.equal(url, 'https://api.cloudinary.com/v1_1/usage-test-cloud/usage');
      assert.equal(options.headers.Authorization, `Basic ${Buffer.from('usage-test-key:usage-test-secret').toString('base64')}`);
      return new Response(JSON.stringify({
        plan: 'test',
        last_updated: '2026-12-26T05:00:00Z',
        storage: { usage: 1024, limit: 4096 }
      }), { status: 200 });
    };
    const response = await invoke('/api/index?__route=admin/cloudinary-usage', 'GET', {}, {
      authorization: `Bearer ${token}`
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json, {
      connectionStatus: 'connected',
      cloudName: 'usage-test-cloud',
      plan: 'test',
      lastUpdated: '2026-12-26T05:00:00Z',
      storageUsedBytes: 1024
    });
    assert.equal(JSON.stringify(response.json).includes('usage-test-secret'), false);
  } finally {
    global.fetch = savedFetch;
    for (const [name, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('visitor tracking allows cold Supabase writes to finish within the public deadline', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://visitor-cold-write-test.supabase.co';
  global.fetch = async url => {
    assert.match(url, /\/rest\/v1\/site_(visitors|page_views)/);
    await new Promise(resolve => setTimeout(resolve, 1900));
    return new Response(null, { status: 201 });
  };

  const response = await invoke('/api/index?__route=visits', 'POST', {
    visitorId: 'c0a80123-4567-489a-8abc-0123456789ab',
    pagePath: '/gemstones'
  });
  assert.equal(response.statusCode, 202);
  assert.equal(response.json.pageViewRecorded, true);
});

test('admin dashboard includes orders, catalog and views without enquiries', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://dashboard-cache-test.supabase.co';
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push(url);
    if (url.includes('/rest/v1/orders?')) {
      assert.match(url, /select=id,created_at,gem_id,gem_name/);
      assert.doesNotMatch(url, /payload/);
      return new Response(JSON.stringify([{
        id: 'order-1',
        created_at: '2026-12-19T10:00:00Z',
        gem_id: 'ruby',
        gem_name: 'Ruby',
        currency: 'INR',
        total_price_inr: 1000,
        buyer_name: 'Test Seeker',
        buyer_email: 'seeker@example.test',
        buyer_phone: '0000000000',
        buyer_address: 'Test address',
        status: 'Pending Consecration'
      }]), { status: 200 });
    }
    if (url.includes('/rest/v1/gemstones?')) {
      assert.match(url, /select=id,name,description,price_inr,in_stock,created_at/);
      assert.doesNotMatch(url, /image_url/);
      return new Response(JSON.stringify([{
        id: 'ruby',
        name: 'Ruby',
        description: '',
        price_inr: 1000,
        in_stock: true,
        image_url: ''
      }]), { status: 200 });
    }
    if (url.includes('/rest/v1/gemstone_page_content?')) return new Response('[]', { status: 200 });
    assert.match(url, /\/rest\/v1\/site_page_views\?select=id&limit=1$/);
    assert.equal(options.headers.Prefer, 'count=exact');
    return new Response('[]', {
      status: 200,
      headers: { 'Content-Range': '0-0/128' }
    });
  };

  const unauthorized = await invoke('/api/index?__route=admin/dashboard');
  assert.equal(unauthorized.statusCode, 401);

  const token = await getAdminToken();
  requests.length = 0;
  const response = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, {
    authorization: `Bearer ${token}`
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json.orders.length, 1);
  assert.equal(response.json.gemstones.length, 1);
  assert.equal(Object.hasOwn(response.json, 'gemstoneEnquiries'), false);
  assert.deepEqual(response.json.pageGemstoneContent, []);
  assert.equal(response.json.totalViews, 128);
  assert.equal(requests.length, 4);

  const cached = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, {
    authorization: `Bearer ${token}`
  });
  assert.equal(cached.statusCode, 200);
  assert.equal(cached.json.cached, true);
  assert.equal(requests.length, 4);

  const refreshed = await invoke('/api/index?__route=admin/dashboard&refresh=1', 'GET', {}, {
    authorization: `Bearer ${token}`
  });
  assert.equal(refreshed.statusCode, 200);
  assert.equal(requests.length, 8);
});

test('gemstone guide submissions create price-pending orders for the order manager', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://dashboard-enquiry-cache-test.supabase.co';
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;
  const token = await getAdminToken();
  const savedOrders = [];
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/orders?')) return new Response(JSON.stringify(savedOrders), { status: 200 });
    if (url.includes('/rest/v1/gemstones?') || url.includes('/rest/v1/gemstone_page_content?')) {
      return new Response('[]', { status: 200 });
    }
    if (url.includes('/rest/v1/site_page_views?')) {
      return new Response('[]', { status: 200, headers: { 'Content-Range': '0-0/0' } });
    }
    if (url.endsWith('/rest/v1/orders') && options.method === 'POST') {
      const saved = { created_at: '2026-12-25T10:00:00Z', ...JSON.parse(options.body)[0] };
      savedOrders.unshift(saved);
      return new Response(JSON.stringify([saved]), { status: 201 });
    }
    assert.fail(`Unexpected Supabase request: ${url}`);
  };

  const headers = { authorization: `Bearer ${token}` };
  const initial = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, headers);
  assert.equal(initial.statusCode, 200);
  assert.equal(initial.json.orders.length, 0);

  const submitted = await invoke('/api/index?__route=gemstone-order-requests', 'POST', {
    name: 'New Seeker',
    email: 'new-seeker@example.test',
    phone: '0000000000',
    address: 'New address',
    gemstone: 'Ruby (Manik)',
    gemstoneType: 'Precious',
    rasi: 'சிம்மம் (Leo)'
  });
  assert.equal(submitted.statusCode, 201);
  assert.equal(submitted.json.saved, true);
  assert.equal(submitted.json.total, 'Price to be confirmed');
  assert.equal(savedOrders.length, 1);
  assert.equal(savedOrders[0].buyer_name, 'New Seeker');
  assert.equal(savedOrders[0].gem_name, 'Ruby (Manik)');
  assert.equal(savedOrders[0].total_price_inr, 0);
  assert.match(savedOrders[0].special_notes, /price to be confirmed/i);

  const refreshed = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, headers);
  assert.equal(refreshed.statusCode, 200);
  assert.equal(refreshed.json.cached, undefined);
  assert.equal(refreshed.json.orders.length, 1);
  assert.equal(refreshed.json.orders[0].buyerName, 'New Seeker');
  assert.equal(refreshed.json.orders[0].total, 'Price to be confirmed');
});

test('admin dashboard tolerates a cold Supabase read taking longer than the general API deadline', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://dashboard-cold-read-test.supabase.co';
  const token = await getAdminToken();
  global.fetch = async url => {
    await new Promise(resolve => setTimeout(resolve, 1900));
    if (url.includes('/rest/v1/orders?')) return new Response('[]', { status: 200 });
    if (url.includes('/rest/v1/gemstones?')) return new Response('[]', { status: 200 });
    if (url.includes('/rest/v1/inquiries?') || url.includes('/rest/v1/gemstone_page_content?')) {
      return new Response('[]', { status: 200 });
    }
    assert.match(url, /\/rest\/v1\/site_page_views\?select=id&limit=1$/);
    return new Response('[]', {
      status: 200,
      headers: { 'Content-Range': '0-0/24' }
    });
  };

  const response = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, {
    'x-admin-token': token
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json.totalViews, 24);
});

test('page-view count failures do not fail or stale the admin dashboard', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://dashboard-page-view-failure-test.supabase.co';
  const token = await getAdminToken();
  global.fetch = async url => {
    if (url.includes('/rest/v1/orders?') || url.includes('/rest/v1/gemstones?')
      || url.includes('/rest/v1/inquiries?') || url.includes('/rest/v1/gemstone_page_content?')) {
      return new Response('[]', { status: 200 });
    }
    if (url.includes('/rest/v1/site_page_views?')) throw new Error('Simulated page-view count outage.');
    assert.fail(`Unexpected Supabase request: ${url}`);
  };

  const response = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, {
    authorization: `Bearer ${token}`
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json.stale, undefined);
  assert.equal(response.json.totalViews, null);
  assert.match(response.json.totalViewsError, /Supabase could not be reached/);
});

test('public gemstone page content is read from the managed page catalog', async () => {
  configureAdmin();
  global.fetch = async url => {
    assert.match(url, /\/rest\/v1\/gemstone_page_content\?select=\*&order=display_order\.asc$/);
    return new Response(JSON.stringify([{
      id: 'rasi-leo',
      section: 'rasi',
      display_order: 5,
      name: 'Leo',
      rasi_tamil: 'சிம்மம்',
      symbol: '♌',
      planet: 'Sun (Surya)',
      gemstone_name: 'Ruby (Manik)',
      benefit: 'Promotes confidence.',
      image_url: 'https://res.cloudinary.com/byessntf/image/upload/v1798264156/gemstones/guide-ruby.jpg'
    }]), { status: 200 });
  };

  const response = await invoke('/api/index?__route=gemstone-page-content');
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json, [{
    id: 'rasi-leo',
    section: 'rasi',
    displayOrder: 5,
    name: 'Leo',
    rasiTamil: 'சிம்மம்',
    symbol: '♌',
    planet: 'Sun (Surya)',
    gemstone: 'Ruby (Manik)',
    description: '',
    benefit: 'Promotes confidence.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264156/gemstones/guide-ruby.jpg',
    imageCredit: '',
    imageSource: '',
    imageLicense: '',
    imageLicenseUrl: ''
  }]);
});

test('managed gemstone page content edits require admin access and reject unsafe images', async () => {
  configureAdmin();
  const token = await getAdminToken();
  let writeCount = 0;
  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/gemstone_page_content\?id=eq\.rasi-leo&section=eq\.rasi&select=\*$/);
    assert.equal(options.method, 'PATCH');
    writeCount += 1;
    const body = JSON.parse(options.body);
    return new Response(JSON.stringify([{
      id: 'rasi-leo',
      section: 'rasi',
      display_order: 5,
      name: body.name,
      rasi_tamil: body.rasi_tamil,
      symbol: body.symbol,
      planet: body.planet,
      gemstone_name: body.gemstone_name,
      benefit: body.benefit,
      image_url: body.image_url || 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/ruby.webp'
    }]), { status: 200 });
  };
  const payload = {
    id: 'rasi-leo',
    section: 'rasi',
    name: 'Leo',
    rasiTamil: 'சிம்மம்',
    symbol: '♌',
    planet: 'Sun (Surya)',
    gemstone: 'Ruby (Manik)',
    benefit: 'Promotes confidence.',
  };

  const updateRoute = '/api/index?__route=admin/gemstone-page-content-update';
  const unauthorized = await invoke(updateRoute, 'POST', payload);
  assert.equal(unauthorized.statusCode, 401);
  const invalidImage = await invoke(updateRoute, 'POST', {
    ...payload,
    image: 'javascript:alert(1)'
  }, { authorization: `Bearer ${token}` });
  assert.equal(invalidImage.statusCode, 400);
  assert.equal(writeCount, 0);

  const saved = await invoke(updateRoute, 'POST', payload, {
    authorization: `Bearer ${token}`
  });
  assert.equal(saved.statusCode, 200);
  assert.equal(saved.json.item.gemstone, 'Ruby (Manik)');
  assert.equal(saved.json.item.image, 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/ruby.webp');
  assert.equal(writeCount, 1);
});

test('Cloudinary status reports missing server settings without exposing secrets', async () => {
  configureAdmin();
  const keys = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  keys.forEach(key => delete process.env[key]);
  try {
    const token = await getAdminToken();
    const response = await invoke('/api/index?__route=admin/cloudinary-status', 'GET', {}, {
      authorization: `Bearer ${token}`
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json, {
      configured: false,
      missing: keys
    });
    assert.equal(JSON.stringify(response.json).includes('test-api-secret'), false);

    const unauthorized = await invoke('/api/index?__route=admin/cloudinary-status');
    assert.equal(unauthorized.statusCode, 401);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('admin gemstone image uploads use a server-signed Cloudinary request', async () => {
  configureAdmin();
  const keys = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const savedFetch = global.fetch;
  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
  process.env.CLOUDINARY_API_KEY = 'test-api-key';
  process.env.CLOUDINARY_API_SECRET = 'test-api-secret';
  try {
    const token = await getAdminToken();
    let uploadRequest;
    global.fetch = async (url, options) => {
      uploadRequest = { url, options };
      return new Response(JSON.stringify({
        secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/guide-rasi-leo.png',
        public_id: 'gemstones/guide-rasi-leo'
      }), { status: 200 });
    };

    const response = await invoke('/api/index?__route=admin/gemstone-image-upload', 'POST', {
      id: 'rasi-leo',
      imageData: 'data:image/png;base64,iVBORw0KGgo='
    }, { authorization: `Bearer ${token}` });
    assert.equal(response.statusCode, 201);
    assert.equal(response.json.imageUrl, 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/guide-rasi-leo.png');
    assert.equal(uploadRequest.url, 'https://api.cloudinary.com/v1_1/test-cloud/image/upload');
    assert.equal(uploadRequest.options.body.get('api_key'), 'test-api-key');
    assert.equal(uploadRequest.options.body.get('folder'), 'gemstones');
    const timestamp = uploadRequest.options.body.get('timestamp');
    const expectedSignature = crypto.createHash('sha1')
      .update(`folder=gemstones&public_id=guide-rasi-leo&timestamp=${timestamp}test-api-secret`)
      .digest('hex');
    assert.equal(uploadRequest.options.body.get('signature'), expectedSignature);
  } finally {
    global.fetch = savedFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('admin gemstone image migration only accepts Cloudinary image URLs', async () => {
  configureAdmin();
  const token = await getAdminToken();
  let writeCount = 0;
  global.fetch = async (url, options) => {
    assert.match(url, /\/rest\/v1\/gemstone_page_content\?id=eq\.rasi-leo&section=eq\.rasi&select=\*$/);
    assert.equal(options.method, 'PATCH');
    writeCount += 1;
    const body = JSON.parse(options.body);
    return new Response(JSON.stringify([{
      id: 'rasi-leo',
      section: 'rasi',
      display_order: 5,
      name: 'Leo',
      image_url: body.image_url
    }]), { status: 200 });
  };
  const route = '/api/index?__route=admin/gemstone-page-content-image';
  const unauthorized = await invoke(route, 'POST', {
    id: 'rasi-leo',
    section: 'rasi',
    image: 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/guide-rasi-leo.webp'
  });
  assert.equal(unauthorized.statusCode, 401);

  const invalid = await invoke(route, 'POST', {
    id: 'rasi-leo',
    section: 'rasi',
    image: '/images/gemstones/ruby.jpg'
  }, { authorization: `Bearer ${token}` });
  assert.equal(invalid.statusCode, 400);
  assert.equal(writeCount, 0);

  const saved = await invoke(route, 'POST', {
    id: 'rasi-leo',
    section: 'rasi',
    image: 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/guide-rasi-leo.webp'
  }, { authorization: `Bearer ${token}` });
  assert.equal(saved.statusCode, 200);
  assert.equal(saved.json.item.image, 'https://res.cloudinary.com/test-cloud/image/upload/v1/gemstones/guide-rasi-leo.webp');
  assert.equal(writeCount, 1);
});

test('public page-view writes do not evict the warm admin dashboard snapshot', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://dashboard-view-cache-test.supabase.co';
  const token = await getAdminToken();
  let dashboardReads = 0;
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/orders?') || url.includes('/rest/v1/gemstones?')
      || url.includes('/rest/v1/gemstone_page_content?')
      || url.includes('/rest/v1/site_page_views?select=id&limit=1')) {
      dashboardReads += 1;
      if (url.includes('/rest/v1/site_page_views?')) {
        return new Response('[]', {
          status: 200,
          headers: { 'Content-Range': '0-0/24' }
        });
      }
      return new Response('[]', { status: 200 });
    }
    if (url.includes('/rest/v1/site_visitors?on_conflict=visitor_id')) {
      return new Response(null, { status: 204 });
    }
    if (url.endsWith('/rest/v1/site_page_views')) {
      assert.equal(options.method, 'POST');
      return new Response(null, { status: 201 });
    }
    assert.fail(`Unexpected Supabase request: ${url}`);
  };

  const headers = { 'x-admin-token': token };
  const initial = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, headers);
  assert.equal(initial.statusCode, 200);
  assert.equal(dashboardReads, 4);

  const tracked = await invoke('/api/index?__route=visits', 'POST', {
    visitorId: 'c0a80123-4567-489a-8abc-0123456789ab',
    pagePath: '/'
  });
  assert.equal(tracked.statusCode, 202);

  const cached = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, headers);
  assert.equal(cached.statusCode, 200);
  assert.equal(cached.json.cached, true);
  assert.equal(dashboardReads, 4);
});

test('admin gemstone images are returned only to an authenticated session', async () => {
  configureAdmin();
  let observedUrl = '';
  global.fetch = async url => {
    observedUrl = url;
    return new Response(JSON.stringify([{ id: 'ruby', image_url: 'data:image/webp;base64,dGVzdA==' }]), {
      status: 200
    });
  };

  const unauthorized = await invoke('/api/index?__route=admin/gemstone-images');
  assert.equal(unauthorized.statusCode, 401);

  const token = await getAdminToken();
  const response = await invoke('/api/index?__route=admin/gemstone-images', 'GET', {}, {
    'x-admin-token': token
  });
  assert.equal(response.statusCode, 200);
  assert.match(observedUrl, /select=id,image_url/);
  assert.deepEqual(response.json, [{ id: 'ruby', imageUrl: 'data:image/webp;base64,dGVzdA==' }]);
});

test('admin dashboard serves the last successful snapshot when a forced refresh times out', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://dashboard-stale-test.supabase.co';
  let failLiveRefresh = false;
  global.fetch = async (url, options) => {
    if (failLiveRefresh) throw new Error('test network outage');
    if (url.includes('/rest/v1/orders?')) return new Response('[]', { status: 200 });
    if (url.includes('/rest/v1/gemstones?')) return new Response('[]', { status: 200 });
    if (url.includes('/rest/v1/inquiries?') || url.includes('/rest/v1/gemstone_page_content?')) {
      return new Response('[]', { status: 200 });
    }
    assert.match(url, /\/rest\/v1\/site_page_views\?select=id&limit=1$/);
    return new Response('[]', {
      status: 200,
      headers: { 'Content-Range': '0-0/24' }
    });
  };

  const token = await getAdminToken();
  const headers = { authorization: `Bearer ${token}` };
  const initial = await invoke('/api/index?__route=admin/dashboard', 'GET', {}, headers);
  assert.equal(initial.statusCode, 200);
  assert.equal(initial.json.totalViews, 24);

  failLiveRefresh = true;
  const stale = await invoke('/api/index?__route=admin/dashboard&refresh=1', 'GET', {}, headers);
  assert.equal(stale.statusCode, 200);
  assert.equal(stale.json.stale, true);
  assert.match(stale.json.dashboardError, /could not be reached/i);
  assert.equal(stale.json.totalViews, 24);
});

test('admin manual order creation saves the order without waiting for email delivery', async () => {
  configureAdmin();
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push(url);
    assert.match(url, /\/rest\/v1\/orders$/);
    assert.equal(options.method, 'POST');
    const saved = JSON.parse(options.body)[0];
    return new Response(JSON.stringify([{ ...saved, created_at: '2026-12-19T10:00:00Z' }]), {
      status: 201
    });
  };
  const token = await getAdminToken();
  requests.length = 0;
  const response = await invoke('/api/index?__route=orders/admin-create', 'POST', {
    id: 'admin-order-1',
    gemId: 'ruby',
    gemName: 'Ruby',
    priceINR: 1250,
    buyerName: 'Admin Test',
    buyerEmail: 'admin-test@example.test',
    buyerPhone: '0000000000',
    buyerAddress: 'Test address'
  }, { authorization: `Bearer ${token}` });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json.order.id, 'admin-order-1');
  assert.equal(response.json.order.total, '₹1,250');
  assert.equal(requests.length, 1);
});

test('visitor tracking stays successful while page-view schema is not installed', async () => {
  configureAdmin();
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/site_visitors?')) return new Response(null, { status: 204 });
    if (url.endsWith('/rest/v1/site_page_views')) {
      return new Response(JSON.stringify({ message: 'relation "site_page_views" does not exist' }), {
        status: 404
      });
    }
    assert.fail(`Unexpected Supabase request: ${url} ${options.method}`);
  };

  const response = await invoke('/api/index?__route=visits', 'POST', {
    visitorId: 'c0a80123-4567-489a-8abc-0123456789ab',
    pagePath: '/'
  });
  assert.equal(response.statusCode, 202);
  assert.equal(response.json.success, true);
  assert.equal(response.json.pageViewRecorded, false);
  assert.match(response.json.warning, /supabase_schema\.sql/);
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

test('public order submission allows Supabase lookups and writes taking longer than five seconds', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://order-cold-requests-test.supabase.co';
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;

  global.fetch = async (url, options) => {
    await new Promise(resolve => setTimeout(resolve, 5200));
    if (url.includes('/rest/v1/gemstones?')) {
      return new Response(JSON.stringify([{
        id: 'ruby', name: 'Ruby', price_inr: 1000, in_stock: true
      }]), { status: 200 });
    }
    assert.match(url, /\/rest\/v1\/orders$/);
    const rows = JSON.parse(options.body);
    return new Response(JSON.stringify(rows.map(row => ({
      ...row,
      created_at: '2026-01-01T00:00:00.000Z'
    }))), { status: 201 });
  };

  const response = await invoke('/api/index?__route=orders/create', 'POST', {
    id: 'order-cold-requests',
    gemId: 'ruby',
    buyerName: 'Test Seeker',
    buyerEmail: 'seeker@example.com',
    buyerPhone: '+910000000000',
    buyerAddress: 'Coimbatore'
  });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json.success, true);
});

test('public order email status update allows a cold Supabase request', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://order-email-status-cold-test.supabase.co';
  process.env.SMTP_HOST = 'smtp.example.test';
  process.env.SMTP_PORT = '465';
  process.env.SMTP_USER = 'admin@example.test';
  process.env.SMTP_PASSWORD = 'test-password';
  process.env.NOTIFICATION_EMAIL = 'notify@example.test';
  const originalCreateTransport = nodemailer.createTransport;
  nodemailer.createTransport = () => ({
    sendMail: async message => ({ accepted: [message.to], rejected: [] })
  });

  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/gemstones?')) {
      return new Response(JSON.stringify([{
        id: 'ruby', name: 'Ruby', price_inr: 1000, in_stock: true
      }]), { status: 200 });
    }
    if (url.endsWith('/rest/v1/orders')) {
      const rows = JSON.parse(options.body);
      return new Response(JSON.stringify(rows), { status: 201 });
    }
    if (url.endsWith('/rest/v1/email_dispatches')) return new Response(null, { status: 201 });
    assert.match(url, /\/rest\/v1\/orders\?id=eq\.order-email-status-cold/);
    await new Promise(resolve => setTimeout(resolve, 1900));
    return new Response(null, { status: 204 });
  };

  try {
    const response = await invoke('/api/index?__route=orders/create', 'POST', {
      id: 'order-email-status-cold',
      gemId: 'ruby',
      buyerName: 'Test Seeker',
      buyerEmail: 'seeker@example.com',
      buyerPhone: '+910000000000',
      buyerAddress: 'Coimbatore'
    });
    assert.equal(response.statusCode, 201);
    assert.equal(response.json.success, true);
    assert.equal(response.json.businessEmailStatus, 'SENT');
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'NOTIFICATION_EMAIL']) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
  }
});

test('gemstone order emails use distinct polished templates with escaped order details', async () => {
  configureAdmin();
  process.env.SMTP_HOST = 'smtp.example.test';
  process.env.SMTP_PORT = '465';
  process.env.SMTP_USER = 'admin@example.test';
  process.env.SMTP_PASSWORD = 'test-password';
  process.env.NOTIFICATION_EMAIL = 'notify@example.test';
  const originalCreateTransport = nodemailer.createTransport;
  const sentMessages = [];
  nodemailer.createTransport = () => ({
    sendMail: async message => {
      sentMessages.push(message);
      return { accepted: [message.to], rejected: [] };
    }
  });
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/gemstones?')) {
      return new Response(JSON.stringify([{
        id: 'ruby', name: 'Ruby & <Pearl>', price_inr: 1000, in_stock: true
      }]), { status: 200 });
    }
    if (url.endsWith('/rest/v1/orders')) {
      return new Response(JSON.stringify(JSON.parse(options.body)), { status: 201 });
    }
    if (url.endsWith('/rest/v1/email_dispatches')) return new Response(null, { status: 201 });
    assert.match(url, /\/rest\/v1\/orders\?id=eq\.order-email-ui/);
    return new Response(null, { status: 204 });
  };

  try {
    const response = await invoke('/api/index?__route=orders/create', 'POST', {
      id: 'order-email-ui',
      gemId: 'ruby',
      buyerName: 'Asha <Dev>',
      buyerEmail: 'seeker@example.com',
      buyerPhone: '+910000000000',
      buyerAddress: '12 Temple Road\nCoimbatore <TN>'
    });

    assert.equal(response.statusCode, 201);
    assert.equal(sentMessages.length, 2);
    const businessEmail = sentMessages.find(message => message.to === 'notify@example.test');
    const customerEmail = sentMessages.find(message => message.to === 'seeker@example.com');
    assert.ok(businessEmail);
    assert.ok(customerEmail);
    assert.match(customerEmail.html, /Your order is received/);
    assert.match(customerEmail.html, /ORDER CONFIRMATION/);
    assert.match(customerEmail.html, /Order summary/);
    assert.match(customerEmail.html, /@media only screen and \(max-width:600px\)/);
    assert.match(customerEmail.html, /email-summary-cell/);
    assert.match(customerEmail.html, /email-detail-label/);
    assert.match(customerEmail.html, /overflow-wrap:anywhere/);
    assert.match(customerEmail.html, /pending consecration/i);
    assert.match(customerEmail.html, /Asha &lt;Dev&gt;/);
    assert.match(customerEmail.html, /Ruby &amp; &lt;Pearl&gt;/);
    assert.doesNotMatch(customerEmail.html, /<Pearl>|<Dev>|<TN>/);
    assert.match(customerEmail.text, /Order reference: order-email-ui/);
    assert.match(businessEmail.html, /A new gemstone order/);
    assert.match(businessEmail.html, /Customer details/);
    assert.match(businessEmail.html, /seeker@example\.com/);
    assert.match(businessEmail.text, /Shipping address: 12 Temple Road/);
    assert.notEqual(customerEmail.html, businessEmail.html);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'NOTIFICATION_EMAIL']) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
  }
});

test('consecration status updates use the responsive gemstone order email template', async () => {
  configureAdmin();
  const token = await getAdminToken();
  process.env.SMTP_HOST = 'smtp.example.test';
  process.env.SMTP_PORT = '465';
  process.env.SMTP_USER = 'admin@example.test';
  process.env.SMTP_PASSWORD = 'test-password';
  const originalCreateTransport = nodemailer.createTransport;
  const sentMessages = [];
  nodemailer.createTransport = () => ({
    sendMail: async message => {
      sentMessages.push(message);
      return { accepted: [message.to], rejected: [] };
    }
  });
  global.fetch = async (url, options) => {
    if (url.includes('/rest/v1/orders?')) {
      assert.match(url, /select=id,buyer_name,buyer_email,buyer_phone,buyer_address,gem_name,total_price_inr,special_notes,status/);
      return new Response(JSON.stringify([{
        id: 'order-status-email',
        buyer_name: 'Asha <Dev>',
        buyer_email: 'seeker@example.com',
        buyer_phone: '+910000000000',
        buyer_address: '12 Temple Road\nCoimbatore',
        gem_name: 'Ruby & <Pearl>',
        total_price_inr: 1500,
        special_notes: '',
        status: 'Consecrated in Puja'
      }]), { status: 200 });
    }
    if (url.endsWith('/rest/v1/email_dispatches')) return new Response(null, { status: 201 });
    assert.fail(`Unexpected Supabase request: ${url} ${options?.method || ''}`);
  };

  try {
    const response = await invoke(
      '/api/index?__route=orders/notify-status',
      'POST',
      { orderId: 'order-status-email', status: 'Consecrated in Puja' },
      { authorization: `Bearer ${token}` }
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.json.emailStatus, 'SENT');
    assert.equal(sentMessages.length, 1);
    const message = sentMessages[0];
    assert.equal(message.to, 'seeker@example.com');
    assert.match(message.subject, /Gemstone order status update/);
    assert.match(message.html, /CONSECRATION STATUS UPDATE/);
    assert.match(message.html, /Your gemstone order status has been updated/);
    assert.match(message.html, /Order summary/);
    assert.match(message.html, /Consecration status: <strong style="color:#302719">Consecrated in Puja<\/strong>/);
    assert.match(message.html, /@media only screen and \(max-width:600px\)/);
    assert.match(message.html, /Asha &lt;Dev&gt;/);
    assert.match(message.html, /Ruby &amp; &lt;Pearl&gt;/);
    assert.match(message.html, /12 Temple Road\s+Coimbatore/);
    assert.match(message.text, /Status: Consecrated in Puja/);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD']) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
    global.fetch = originalFetch;
  }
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

test('contact inquiry saves when a cold Supabase write takes longer than the general API deadline', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://contact-cold-write-test.supabase.co';
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;
  global.fetch = async url => {
    assert.match(url, /\/rest\/v1\/inquiries$/);
    await new Promise(resolve => setTimeout(resolve, 1900));
    return new Response(JSON.stringify([{ id: 'inquiry-cold-read' }]), { status: 201 });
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
});

test('contact emails use polished escaped HTML and reply to the sender', async () => {
  configureAdmin();
  process.env.SMTP_HOST = 'smtp.example.test';
  process.env.SMTP_PORT = '465';
  process.env.SMTP_USER = 'admin@example.test';
  process.env.SMTP_PASSWORD = 'test-password';
  process.env.SMTP_FROM = 'admin@example.test';
  process.env.NOTIFICATION_EMAIL = 'notify@example.test';
  const originalCreateTransport = nodemailer.createTransport;
  const sentMessages = [];
  const emailRecords = [];
  nodemailer.createTransport = () => ({
    sendMail: async message => {
      sentMessages.push(message);
      return { accepted: [message.to], rejected: [] };
    }
  });
  global.fetch = async (url, options) => {
    if (url.endsWith('/rest/v1/inquiries')) {
      return new Response(JSON.stringify([{ id: 'inquiry-test' }]), { status: 201 });
    }
    if (url.endsWith('/rest/v1/email_dispatches')) {
      emailRecords.push(JSON.parse(options.body));
      return new Response(null, { status: 201 });
    }
    assert.fail(`Unexpected Supabase request: ${url}`);
  };

  try {
    const response = await invoke('/api/index?__route=contact', 'POST', {
      name: '<script>alert(1)</script>',
      email: 'seeker@example.test',
      phone: '+910000000000',
      service: 'Kundli',
      message: 'Please help.\nThank you.'
    });
    assert.equal(response.statusCode, 201);
    assert.equal(response.json.emailStatus, 'SENT');
    assert.equal(response.json.customerEmailStatus, 'SENT');
    assert.equal(sentMessages.length, 2);
    assert.equal(sentMessages[0].replyTo, 'seeker@example.test');
    assert.match(sentMessages[0].html, /A new consultation inquiry/);
    assert.match(sentMessages[0].html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(sentMessages[0].html, /<script>/);
    assert.match(sentMessages[0].html, /<meta name="viewport" content="width=device-width,initial-scale=1">/);
    assert.match(sentMessages[0].html, /@media only screen and \(max-width:600px\)/);
    assert.match(sentMessages[0].html, /email-detail-label/);
    assert.match(sentMessages[0].html, /overflow-wrap:anywhere/);
    assert.match(sentMessages[1].html, /We have received your message/);
    assert.match(sentMessages[1].html, /Please help\.<br>Thank you\./);
    assert.equal(emailRecords.length, 2);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    global.fetch = originalFetch;
  }
});

test('public gemstone order request saves an order and emails the requester and gemstone mailbox', async () => {
  configureAdmin();
  process.env.SMTP_HOST = 'smtp.example.test';
  process.env.SMTP_PORT = '465';
  process.env.SMTP_USER = 'admin@example.test';
  process.env.SMTP_PASSWORD = 'test-password';
  process.env.NOTIFICATION_EMAIL = 'other-notify@example.test';
  const originalCreateTransport = nodemailer.createTransport;
  const sentMessages = [];
  const savedOrders = [];
  const emailRecords = [];
  nodemailer.createTransport = () => ({
    sendMail: async message => {
      sentMessages.push(message);
      return { accepted: [message.to], rejected: [] };
    }
  });
  global.fetch = async (url, options) => {
    if (url.endsWith('/rest/v1/orders') && options.method === 'POST') {
      const saved = { created_at: '2026-12-26T06:00:00Z', ...JSON.parse(options.body)[0] };
      savedOrders.push(saved);
      return new Response(JSON.stringify([saved]), { status: 201 });
    }
    if (url.includes('/rest/v1/orders?id=eq.') && options.method === 'PATCH') {
      return new Response(null, { status: 204 });
    }
    if (url.endsWith('/rest/v1/email_dispatches')) {
      emailRecords.push(JSON.parse(options.body));
      return new Response(null, { status: 201 });
    }
    assert.fail(`Unexpected Supabase request: ${url}`);
  };

  try {
    const response = await invoke('/api/index?__route=gemstone-inquiries', 'POST', {
      name: 'Test Seeker',
      email: 'seeker@example.test',
      phone: '+910000000000',
      address: '12 Temple Road',
      gemstone: 'Amethyst',
      gemstoneType: 'Non-Precious',
      rasi: ''
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.json.saved, true);
    assert.match(response.json.orderId, /^SK-GEM-REQ-/);
    assert.equal(response.json.total, 'Price to be confirmed');
    assert.equal(response.json.emailStatus, 'SENT');
    assert.equal(response.json.customerEmailStatus, 'SENT');
    assert.equal(savedOrders[0].buyer_name, 'Test Seeker');
    assert.equal(savedOrders[0].buyer_email, 'seeker@example.test');
    assert.equal(savedOrders[0].buyer_phone, '+910000000000');
    assert.equal(savedOrders[0].buyer_address, '12 Temple Road');
    assert.equal(savedOrders[0].gem_name, 'Amethyst');
    assert.equal(savedOrders[0].total_price_inr, 0);
    assert.match(savedOrders[0].special_notes, /price to be confirmed/i);
    assert.deepEqual(sentMessages.map(message => message.to), [
      'shreekarthikscienceofastrology@gmail.com',
      'seeker@example.test'
    ]);
    assert.match(sentMessages[0].text, /Shipping address: 12 Temple Road/);
    assert.match(sentMessages[0].subject, /Amethyst/);
    assert.match(sentMessages[0].text, /Price to be confirmed/);
    assert.match(sentMessages[1].subject, /Amethyst order request/);
    assert.match(sentMessages[1].html, /confirm pricing and availability/i);
    assert.equal(emailRecords.length, 2);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'NOTIFICATION_EMAIL']) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
    global.fetch = originalFetch;
  }
});

test('gemstone order request rejects invalid email and gemstone type before database writes', async () => {
  configureAdmin();
  global.fetch = async () => {
    assert.fail('Invalid gemstone order requests must not be written to Supabase.');
  };

  const invalidEmail = await invoke('/api/index?__route=gemstone-order-requests', 'POST', {
    name: 'Test Seeker',
    email: 'not-an-email',
    phone: '+910000000000',
    address: '12 Temple Road',
    gemstone: 'Amethyst',
    gemstoneType: 'Non-Precious'
  });
  const invalidType = await invoke('/api/index?__route=gemstone-order-requests', 'POST', {
    name: 'Test Seeker',
    email: 'seeker@example.test',
    phone: '+910000000000',
    address: '12 Temple Road',
    gemstone: 'Amethyst',
    gemstoneType: 'Unknown'
  });

  assert.equal(invalidEmail.statusCode, 400);
  assert.match(invalidEmail.json.error, /valid email/);
  assert.equal(invalidType.statusCode, 400);
  assert.match(invalidType.json.error, /Gemstone type/);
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

test('admin login explains malformed Supabase URL configuration', async () => {
  configureAdmin();
  process.env.SUPABASE_URL = 'https://https//project.supabase.co';
  global.fetch = async () => {
    throw new Error('fetch should not be called with a malformed URL');
  };

  const response = await invoke('/api/index?__route=admin/login', 'POST', {
    password: 'karthik2026'
  });
  assert.equal(response.statusCode, 503);
  assert.match(response.json.error, /SUPABASE_URL must be a valid HTTPS URL/);
});
