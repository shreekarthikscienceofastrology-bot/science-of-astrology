const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { promisify } = require('util');

const SESSION_TTL_SECONDS = 24 * 60 * 60;
const ADMIN_PASSWORD_HASH_BYTES = 64;
const ADMIN_PASSWORD_SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const ADMIN_CREDENTIAL_CACHE_TTL_MS = 5 * 60 * 1000;
const SUPABASE_REQUEST_TIMEOUT_MS = 1750;
const PUBLIC_SUPABASE_REQUEST_TIMEOUT_MS = 5000;
const SUPABASE_WRITE_REQUEST_TIMEOUT_MS = 10000;
const ADMIN_CACHE_WARM_TIMEOUT_MS = 5000;
const ADMIN_DASHBOARD_REQUEST_TIMEOUT_MS = 5000;
const ADMIN_DASHBOARD_WARM_TIMEOUT_MS = 8000;
const ADMIN_DASHBOARD_CACHE_TTL_MS = 5 * 60 * 1000;
const PUBLIC_GEMSTONE_CATALOG_CACHE_TTL_MS = 60 * 1000;
const MAX_CLOUDINARY_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_ALL_PAGE_VIEW_DAYS = 36525;
const INDIA_OFFSET_MS = 330 * 60 * 1000;
const PRICE_PENDING_ORDER_NOTE = 'Gemstone guide order request; price to be confirmed.';
const GEMSTONE_ORDER_ADMIN_EMAIL = 'shreekarthikscienceofastrology@gmail.com';
const scrypt = promisify(crypto.scrypt);
let adminCredentialCache = null;
let adminCredentialLoad = null;
let adminDashboardCache = null;
let adminDashboardLoad = null;
let publicGemstoneCatalogCache = null;
let publicGemstoneCatalogLoad = null;
const ORDER_STATUSES = new Set([
  'Pending Consecration',
  'Consecrated in Puja',
  'Dispatched / Courier Tracking Sent',
  'Delivered'
]);

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(res, status, data, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      throw new ApiError(400, 'Request body must be valid JSON.');
    }
  }
  return {};
}

function requiredText(value, field, maxLength = 2000) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new ApiError(400, `${field} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

function requiredCloudinaryImageUrl(value) {
  const imageUrl = requiredText(value, 'Cloudinary image URL', 2000);
  try {
    const parsedUrl = new URL(imageUrl);
    if (
      parsedUrl.protocol === 'https:'
      && parsedUrl.hostname === 'res.cloudinary.com'
      && parsedUrl.pathname.includes('/image/upload/')
      && !parsedUrl.username
      && !parsedUrl.password
    ) return imageUrl;
  } catch {
    // Report invalid URLs through the shared validation error below.
  }
  throw new ApiError(400, 'Gemstone images must use a secure Cloudinary image URL.');
}

function cloudinaryMissingSettings() {
  const missing = [];
  if (!process.env.CLOUDINARY_CLOUD_NAME?.trim()
    || !/^[a-z0-9-]+$/i.test(process.env.CLOUDINARY_CLOUD_NAME.trim())) {
    missing.push('CLOUDINARY_CLOUD_NAME');
  }
  if (!process.env.CLOUDINARY_API_KEY?.trim()) missing.push('CLOUDINARY_API_KEY');
  if (!process.env.CLOUDINARY_API_SECRET?.trim()) missing.push('CLOUDINARY_API_SECRET');
  return missing;
}

function cloudinaryConfig() {
  const missing = cloudinaryMissingSettings();
  if (missing.length) {
    throw new ApiError(503, `Configure ${missing.join(', ')} in the server environment to upload gemstone images.`);
  }
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    apiKey: process.env.CLOUDINARY_API_KEY.trim(),
    apiSecret: process.env.CLOUDINARY_API_SECRET.trim()
  };
}

async function readCloudinaryUsage() {
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/usage`, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`
      },
      signal: AbortSignal.timeout(10000)
    });
  } catch {
    throw new ApiError(502, 'Cloudinary usage API could not be reached. Check the network and Cloudinary credentials.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(502, 'Cloudinary returned an invalid usage response.');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ApiError(502, 'Cloudinary returned an invalid usage response.');
  }
  if (!response.ok) {
    throw new ApiError(
      response.status === 401 || response.status === 403 ? 502 : response.status,
      response.status === 401 || response.status === 403
        ? 'Cloudinary rejected the configured API credentials.'
        : `Cloudinary usage request failed (${response.status}).`
    );
  }

  const toStorageBytes = value => {
    if (value === null || value === undefined || value === '') return null;
    const bytes = Number(value);
    return Number.isFinite(bytes) && bytes >= 0 ? bytes : null;
  };
  return {
    connectionStatus: 'connected',
    cloudName,
    plan: typeof data.plan === 'string' ? data.plan : '',
    lastUpdated: typeof data.last_updated === 'string' ? data.last_updated : null,
    storageUsedBytes: toStorageBytes(data?.storage?.usage)
  };
}

function gemstoneImageBuffer(value) {
  if (typeof value !== 'string') {
    throw new ApiError(400, 'Choose a PNG, JPG, or WEBP gemstone image.');
  }
  const match = value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) throw new ApiError(400, 'Gemstone image data must be PNG, JPG, or WEBP.');

  const [, contentType, base64] = match;
  const image = Buffer.from(base64, 'base64');
  if (!image.length || image.length > MAX_CLOUDINARY_IMAGE_BYTES) {
    throw new ApiError(400, 'Compressed gemstone images must be no larger than 5 MB.');
  }

  const isPng = contentType === 'image/png'
    && image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = contentType === 'image/jpeg'
    && image[0] === 255 && image[1] === 216 && image[2] === 255;
  const isWebp = contentType === 'image/webp'
    && image.toString('ascii', 0, 4) === 'RIFF'
    && image.toString('ascii', 8, 12) === 'WEBP';
  if (!isPng && !isJpeg && !isWebp) {
    throw new ApiError(400, 'The selected image data does not match its declared image type.');
  }
  return { contentType, image };
}

async function uploadGemstoneImageToCloudinary(id, imageData) {
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
  const { contentType, image } = gemstoneImageBuffer(imageData);
  const folder = 'gemstones';
  const publicId = `guide-${id}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const parameters = { folder, public_id: publicId, timestamp };
  const signatureBase = Object.keys(parameters)
    .sort()
    .map(key => `${key}=${parameters[key]}`)
    .join('&');
  const signature = crypto.createHash('sha1')
    .update(`${signatureBase}${apiSecret}`)
    .digest('hex');
  const form = new FormData();
  form.append('file', new Blob([image], { type: contentType }), `${id}`);
  form.append('api_key', apiKey);
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(20000)
    });
  } catch (error) {
    throw new ApiError(502, `Cloudinary upload could not be reached: ${error.message}`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new ApiError(502, 'Cloudinary returned an invalid upload response.');
  }
  if (!response.ok) {
    const message = typeof result?.error?.message === 'string'
      ? result.error.message.slice(0, 300)
      : 'Cloudinary rejected the gemstone image.';
    throw new ApiError(502, message);
  }
  const imageUrl = requiredCloudinaryImageUrl(result.secure_url);
  return { imageUrl, publicId: result.public_id };
}

function serviceConfig() {
  const configuredUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    || process.env.SUPABASE_SECRET_KEY?.trim();
  if (!configuredUrl || !key) {
    throw new ApiError(503, 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the Vercel project environment.');
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(configuredUrl);
  } catch {
    throw new ApiError(503, 'SUPABASE_URL must be a valid HTTPS URL such as https://your-project.supabase.co.');
  }
  if (
    parsedUrl.protocol !== 'https:'
    || !parsedUrl.hostname.includes('.')
    || parsedUrl.username
    || parsedUrl.password
    || parsedUrl.pathname !== '/'
    || parsedUrl.search
    || parsedUrl.hash
  ) {
    throw new ApiError(503, 'SUPABASE_URL must be a valid HTTPS URL such as https://your-project.supabase.co.');
  }
  const url = parsedUrl.origin;
  return { url, key };
}

function supabaseHeaders(key, extra = {}) {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    ...extra
  };
}

async function supabase(table, query = '', options = {}) {
  const { url, key } = serviceConfig();
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || SUPABASE_REQUEST_TIMEOUT_MS;
  let timeout;
  let response;
  let text;
  try {
    const request = (async () => {
      const result = await fetch(`${url}/rest/v1/${table}${query ? `?${query}` : ''}`, {
        method: options.method || 'GET',
        headers: supabaseHeaders(key, {
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(options.prefer ? { Prefer: options.prefer } : {})
        }),
        ...(options.body ? { body: JSON.stringify(options.body) } : {}),
        signal: controller.signal
      });
      return { result, body: await result.text() };
    })();
    const deadline = new Promise((resolve, reject) => {
      timeout = setTimeout(() => {
        controller.abort();
        reject(new ApiError(
          504,
          `Supabase did not respond within ${timeoutMs} ms. Check whether the operation completed before retrying.`
        ));
      }, timeoutMs);
    });
    const result = await Promise.race([request, deadline]);
    response = result.result;
    text = result.body;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      throw new ApiError(
        504,
        `Supabase did not respond within ${timeoutMs} ms. Check whether the operation completed before retrying.`
      );
    }
    throw new ApiError(502, 'Supabase could not be reached. Check the project URL and network connection.');
  } finally {
    clearTimeout(timeout);
  }
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError(502, 'Supabase returned an invalid response.');
    }
  }
  if (!response.ok) {
    const detail = data?.message || `Supabase request failed (${response.status}).`;
    const hint = data?.hint && data.hint !== 'null' ? ` ${data.hint}` : '';
    throw new ApiError(502, `${detail}${hint}`);
  }
  if (options.returnCount) {
    const contentRange = response.headers.get('content-range') || '';
    const count = Number(contentRange.split('/').pop());
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new ApiError(502, 'Supabase did not return a valid visitor count.');
    }
    return { data, count };
  }
  return data;
}

function adminTokenSecret() {
  return process.env.ADMIN_SESSION_SECRET || '';
}

function createAdminToken() {
  const secret = adminTokenSecret();
  if (!secret) throw new ApiError(503, 'ADMIN_SESSION_SECRET must be configured in the Vercel project environment.');
  const payload = Buffer.from(JSON.stringify({
    purpose: 'admin',
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function suppliedToken(req) {
  const authorization = req.headers.authorization || '';
  if (authorization.startsWith('Bearer ')) return authorization.slice(7).trim();
  if (req.headers['x-admin-token']) return String(req.headers['x-admin-token']).trim();
  const cookies = String(req.headers.cookie || '').split(';');
  const sessionCookie = cookies.map(item => item.trim()).find(item => item.startsWith('admin_session='));
  return sessionCookie ? decodeURIComponent(sessionCookie.slice('admin_session='.length)) : '';
}

function isAdmin(req) {
  const token = suppliedToken(req);
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;
  const secret = adminTokenSecret();
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest();
  let actual;
  try {
    actual = Buffer.from(signature, 'base64url');
  } catch {
    return false;
  }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed.purpose === 'admin' && parsed.expiresAt > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function requireAdmin(req) {
  if (!isAdmin(req)) throw new ApiError(401, 'Unauthorized. Admin authentication required.');
}

async function loadAdminPasswordCredential({ timeoutMs = SUPABASE_REQUEST_TIMEOUT_MS } = {}) {
  const query = 'select=id,password_salt,password_hash&limit=1';
  let credentials = await supabase('admin_credentials', query, { timeoutMs });

  if (!credentials?.length) {
    const bootstrapPassword = process.env.ADMIN_PASSWORD;
    if (!bootstrapPassword) {
      throw new ApiError(503, 'Admin credentials are not initialized. Temporarily set ADMIN_PASSWORD, then sign in once to store its salted hash in Supabase.');
    }

    const salt = crypto.randomBytes(16);
    const hash = await scrypt(bootstrapPassword, salt, ADMIN_PASSWORD_HASH_BYTES, ADMIN_PASSWORD_SCRYPT_OPTIONS);
    await supabase('admin_credentials', 'on_conflict=id', {
      method: 'POST',
      prefer: 'resolution=ignore-duplicates,return=minimal',
      timeoutMs,
      body: [{
        id: 'primary',
        password_salt: salt.toString('base64url'),
        password_hash: hash.toString('base64url')
      }]
    });
    credentials = await supabase('admin_credentials', query, { timeoutMs });
  }

  const credential = credentials?.[0];
  if (!credential || typeof credential.password_salt !== 'string' || typeof credential.password_hash !== 'string') {
    throw new ApiError(503, 'Stored admin credentials are invalid. Check the Supabase admin_credentials table.');
  }

  const salt = Buffer.from(credential.password_salt, 'base64url');
  const expectedHash = Buffer.from(credential.password_hash, 'base64url');
  if (salt.length !== 16 || expectedHash.length !== ADMIN_PASSWORD_HASH_BYTES) {
    throw new ApiError(503, 'Stored admin credentials are invalid. Check the Supabase admin_credentials table.');
  }

  return { salt, expectedHash };
}

async function adminPasswordCredential({ warm = false } = {}) {
  const { url, key } = serviceConfig();
  const cacheKey = `${url}:${crypto.createHash('sha256').update(key).digest('hex')}`;
  const now = Date.now();
  if (adminCredentialCache?.cacheKey === cacheKey && adminCredentialCache.expiresAt > now) {
    return adminCredentialCache.credential;
  }
  if (adminCredentialLoad?.cacheKey === cacheKey) return adminCredentialLoad.promise;

  const timeoutMs = warm ? ADMIN_CACHE_WARM_TIMEOUT_MS : SUPABASE_REQUEST_TIMEOUT_MS;
  const promise = loadAdminPasswordCredential({ timeoutMs }).then(credential => {
    adminCredentialCache = {
      cacheKey,
      credential,
      expiresAt: Date.now() + ADMIN_CREDENTIAL_CACHE_TTL_MS
    };
    return credential;
  }).finally(() => {
    if (adminCredentialLoad?.promise === promise) adminCredentialLoad = null;
  });
  adminCredentialLoad = { cacheKey, promise };
  return promise;
}

async function verifyAdminPassword(password) {
  const { salt, expectedHash } = await adminPasswordCredential();
  const submittedHash = await scrypt(password, salt, ADMIN_PASSWORD_HASH_BYTES, ADMIN_PASSWORD_SCRYPT_OPTIONS);
  return crypto.timingSafeEqual(expectedHash, submittedHash);
}

function withCookie(req, token) {
  const secure = process.env.VERCEL || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  return `admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

function fromGemstone(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    priceINR: Number(row.price_inr),
    inStock: row.in_stock !== false,
    imageUrl: row.image_url || ''
  };
}

function fromOrder(row) {
  const pricePending = Number(row.total_price_inr) === 0
    && String(row.special_notes || '').includes(PRICE_PENDING_ORDER_NOTE);
  return {
    id: row.id,
    date: row.created_at,
    gemId: row.gem_id,
    gemName: row.gem_name,
    currency: row.currency || 'INR',
    total: pricePending
      ? 'Price to be confirmed'
      : `₹${Number(row.total_price_inr).toLocaleString('en-IN', { maximumFractionDigits: 20 })}`,
    buyerName: row.buyer_name,
    buyerGotra: row.buyer_gotra || '',
    buyerEmail: row.buyer_email,
    buyerPhone: row.buyer_phone,
    buyerAddress: row.buyer_address,
    pujaIncluded: row.puja_included !== false,
    status: row.status,
    trackingNumber: row.tracking_number || '',
    specialNotes: row.special_notes || ''
  };
}

function fromPageGemstoneContent(row) {
  return {
    id: row.id,
    section: row.section,
    displayOrder: row.display_order,
    name: row.name,
    rasiTamil: row.rasi_tamil || '',
    symbol: row.symbol || '',
    planet: row.planet || '',
    gemstone: row.gemstone_name || '',
    description: row.description || '',
    benefit: row.benefit || '',
    image: row.image_url || '',
    imageCredit: row.image_credit || '',
    imageSource: row.image_source || '',
    imageLicense: row.image_license || '',
    imageLicenseUrl: row.image_license_url || ''
  };
}

function isMissingSupabaseTable(error, table) {
  return error instanceof ApiError
    && new RegExp(`${table}.*(does not exist|not found)|could not find.*${table}`, 'i').test(error.message);
}

function parsePageViewDate(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `${field} must be a valid date in YYYY-MM-DD format.`);
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `${field} must be a valid date in YYYY-MM-DD format.`);
  }
  return date;
}

function pageViewDateRange(fromValue, toValue, maxDays = 366) {
  const from = parsePageViewDate(fromValue, 'Start date');
  const to = parsePageViewDate(toValue, 'End date');
  const startDay = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  const endDay = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
  const dayCount = Math.floor((endDay - startDay) / 86400000) + 1;
  if (dayCount < 1) throw new ApiError(400, 'End date must be on or after the start date.');
  if (dayCount > maxDays) throw new ApiError(400, `Choose a date range of ${maxDays} days or less.`);

  const endExclusive = endDay + 86400000;
  return {
    from: fromValue,
    to: toValue,
    dayCount,
    startDay,
    startAt: new Date(startDay - INDIA_OFFSET_MS).toISOString(),
    endAt: new Date(endExclusive - INDIA_OFFSET_MS).toISOString()
  };
}

function pageViewDateInIndia(date) {
  return new Date(date.getTime() + INDIA_OFFSET_MS).toISOString().slice(0, 10);
}

function adminDashboardCacheKey() {
  const { url, key } = serviceConfig();
  return `${url}:${crypto.createHash('sha256').update(key).digest('hex')}`;
}

function invalidateAdminDashboardCache() {
  adminDashboardCache = null;
}

function invalidatePublicGemstoneCatalogCache() {
  publicGemstoneCatalogCache = null;
}

async function loadPublicGemstoneCatalog() {
  const { url, key } = serviceConfig();
  const cacheKey = `${url}:${crypto.createHash('sha256').update(key).digest('hex')}`;
  if (
    publicGemstoneCatalogCache?.cacheKey === cacheKey
    && publicGemstoneCatalogCache.expiresAt > Date.now()
  ) {
    return publicGemstoneCatalogCache.gemstones;
  }
  if (publicGemstoneCatalogLoad?.cacheKey === cacheKey) return publicGemstoneCatalogLoad.promise;

  const promise = supabase('gemstones', 'select=*&order=created_at.asc', {
    timeoutMs: PUBLIC_SUPABASE_REQUEST_TIMEOUT_MS
  }).then(rows => {
    const gemstones = (rows || []).map(fromGemstone);
    publicGemstoneCatalogCache = {
      cacheKey,
      gemstones,
      expiresAt: Date.now() + PUBLIC_GEMSTONE_CATALOG_CACHE_TTL_MS
    };
    return gemstones;
  }).finally(() => {
    if (publicGemstoneCatalogLoad?.promise === promise) publicGemstoneCatalogLoad = null;
  });
  publicGemstoneCatalogLoad = { cacheKey, promise };
  return promise;
}

async function loadAdminDashboard({ forceRefresh = false, warm = false } = {}) {
  const cacheKey = adminDashboardCacheKey();
  const now = Date.now();
  if (
    !forceRefresh
    && adminDashboardCache?.cacheKey === cacheKey
    && adminDashboardCache.expiresAt > now
  ) {
    return { ...adminDashboardCache.data, cached: true };
  }
  if (adminDashboardLoad?.cacheKey === cacheKey) return adminDashboardLoad.promise;

  const timeoutMs = warm ? ADMIN_DASHBOARD_WARM_TIMEOUT_MS : ADMIN_DASHBOARD_REQUEST_TIMEOUT_MS;
  const promise = Promise.all([
    supabase(
      'orders',
      'select=id,created_at,gem_id,gem_name,currency,total_price_inr,buyer_name,buyer_gotra,buyer_email,buyer_phone,buyer_address,puja_included,status,tracking_number,special_notes&order=created_at.desc',
      { timeoutMs }
    ),
    supabase(
      'gemstones',
      'select=id,name,description,price_inr,in_stock,created_at&order=created_at.asc',
      { timeoutMs }
    ),
    supabase('site_page_views', 'select=id&limit=1', {
      prefer: 'count=exact',
      returnCount: true,
      timeoutMs
    }).catch(error => {
      if (isMissingSupabaseTable(error, 'site_page_views')) {
        return { count: null, error: 'Apply supabase_schema.sql to create site_page_views.' };
      }
      return { count: null, error: error.message };
    }),
    supabase(
      'gemstone_page_content',
      'select=*&order=display_order.asc',
      { timeoutMs }
    ).catch(error => {
      if (isMissingSupabaseTable(error, 'gemstone_page_content')) {
        return { rows: [], error: 'Apply supabase_schema.sql to create gemstone_page_content.' };
      }
      throw error;
    }).then(result => Array.isArray(result) ? { rows: result, error: null } : result)
  ]).then(([orderRows, gemstoneRows, pageViewResult, pageContentResult]) => {
    const data = {
      orders: (orderRows || []).map(fromOrder),
      gemstones: (gemstoneRows || []).map(fromGemstone),
      pageGemstoneContent: pageContentResult.rows.map(fromPageGemstoneContent),
      pageGemstoneContentError: pageContentResult.error,
      totalViews: pageViewResult.count,
      totalViewsError: pageViewResult.error || null
    };
    adminDashboardCache = {
      cacheKey,
      data,
      expiresAt: Date.now() + ADMIN_DASHBOARD_CACHE_TTL_MS
    };
    return data;
  }).catch(error => {
    if (adminDashboardCache?.cacheKey === cacheKey) {
      return {
        ...adminDashboardCache.data,
        cached: true,
        stale: true,
        dashboardError: error.message
      };
    }
    throw error;
  }).finally(() => {
    if (adminDashboardLoad?.promise === promise) adminDashboardLoad = null;
  });
  adminDashboardLoad = { cacheKey, promise };
  return promise;
}

function emailTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  if (!host || !user || !password) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ApiError(500, 'SMTP_PORT is invalid.');
  }
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000
  });
}

async function dispatchEmail({ orderId = null, recipient, subject, text, html, replyTo, buyerName = '', buyerPhone = '', gemName = '', total = null }) {
  let status = 'NOT_CONFIGURED';
  const transport = emailTransport();
  if (transport) {
    try {
      await transport.sendMail({
        from: process.env.SMTP_FROM?.trim() || process.env.SMTP_USER.trim(),
        to: recipient,
        subject,
        text,
        html,
        ...(replyTo ? { replyTo } : {})
      });
      status = 'SENT';
    } catch (error) {
      console.error('Email delivery failed:', error.message);
      status = 'FAILED';
    }
  }

  try {
    const { url } = serviceConfig();
    const record = {
      order_id: orderId,
      recipient,
      subject,
      body_text: text,
      status,
      sent_at: new Date().toISOString()
    };
    const { key } = serviceConfig();
    const response = await fetch(`${url}/rest/v1/email_dispatches`, {
      method: 'POST',
      headers: supabaseHeaders(key, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      }),
      body: JSON.stringify(record)
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Could not save email dispatch record:', response.status, errorText);
    }
  } catch (error) {
    console.error('Could not save email dispatch record:', error.message);
  }
  return status;
}

function notificationRecipient() {
  return process.env.NOTIFICATION_EMAIL?.trim() || process.env.SMTP_USER?.trim() || '';
}

const mobileEmailStyles = `<style>
@media only screen and (max-width:600px) {
  .email-shell { padding: 8px 0 !important; }
  .email-contact-body { padding: 8px !important; }
  .email-card { border-radius: 0 !important; }
  .email-contact-card { width: 100% !important; }
  .email-header { padding: 22px 18px !important; }
  .email-content { padding-left: 18px !important; padding-right: 18px !important; }
  .email-heading { font-size: 23px !important; }
  .email-summary-cell,
  .email-detail-label,
  .email-detail-value {
    display: block !important;
    width: 100% !important;
    box-sizing: border-box !important;
    text-align: left !important;
  }
  .email-summary-cell { padding-left: 0 !important; padding-right: 0 !important; }
  .email-summary-total { padding-top: 0 !important; }
  .email-detail-label { padding-bottom: 2px !important; border-bottom: 0 !important; }
  .email-detail-value { padding-top: 2px !important; overflow-wrap: anywhere !important; word-break: break-word !important; }
}
</style>`;

function gemstoneOrderEmailHtml({
  audience,
  orderId,
  buyerName,
  buyerEmail,
  buyerPhone,
  buyerAddress,
  gemName,
  total,
  pricePending = false,
  statusUpdate = false,
  orderStatus = 'Pending Consecration'
}) {
  const isCustomer = audience === 'customer';
  const title = statusUpdate
    ? 'Your gemstone order status has been updated'
    : pricePending
    ? isCustomer ? 'Your order request is received' : 'A new gemstone order request'
    : isCustomer ? 'Your order is received' : 'A new gemstone order';
  const intro = statusUpdate
    ? `Hello ${escapeHtml(buyerName)}, the latest consecration status for your gemstone order is shown below.`
    : pricePending
    ? isCustomer
      ? `Thank you ${escapeHtml(buyerName)}. Our team will confirm pricing and availability before processing your request.`
      : 'A gemstone order request has been submitted. Confirm pricing and availability with the customer.'
    : isCustomer
      ? `Thank You ${escapeHtml(buyerName)}, for placing your gemstone order. Our team will prepare it for consecration.`
      : 'A new gemstone order has been placed on the website. Review the details below and follow up with the customer as needed.';
  const contactRows = isCustomer ? '' : `
    <tr>
      <td class="email-detail-label" style="padding:12px 0;color:#756b5a;font-size:13px;border-bottom:1px solid #eee8dc">Customer</td>
      <td class="email-detail-value" style="padding:12px 0;color:#302719;font-size:13px;text-align:right;border-bottom:1px solid #eee8dc">${escapeHtml(buyerName)}</td>
    </tr>
    <tr>
      <td class="email-detail-label" style="padding:12px 0;color:#756b5a;font-size:13px;border-bottom:1px solid #eee8dc">Email</td>
      <td class="email-detail-value" style="padding:12px 0;font-size:13px;text-align:right;border-bottom:1px solid #eee8dc"><a href="mailto:${escapeHtml(buyerEmail)}" style="color:#805b10;text-decoration:none">${escapeHtml(buyerEmail)}</a></td>
    </tr>
    <tr>
      <td class="email-detail-label" style="padding:12px 0;color:#756b5a;font-size:13px;border-bottom:1px solid #eee8dc">Phone</td>
      <td class="email-detail-value" style="padding:12px 0;color:#302719;font-size:13px;text-align:right;border-bottom:1px solid #eee8dc">${escapeHtml(buyerPhone)}</td>
    </tr>
    <tr>
      <td class="email-detail-label" style="padding:12px 0;color:#756b5a;font-size:13px;vertical-align:top">Shipping address</td>
      <td class="email-detail-value" style="padding:12px 0;color:#302719;font-size:13px;text-align:right;white-space:pre-line">${escapeHtml(buyerAddress)}</td>
    </tr>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>${title}</title>
    ${mobileEmailStyles}
  </head>
  <body style="margin:0;padding:0;background:#f4f1e9;font-family:Arial,Helvetica,sans-serif;color:#302719">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">${title} — ${escapeHtml(gemName)} · ${escapeHtml(total)}</div>
    <table class="email-shell" role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1e9;padding:32px 12px">
      <tr>
        <td align="center">
          <table class="email-card" role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border:1px solid #e8dfcd;border-radius:16px;overflow:hidden">
            <tr>
              <td class="email-header" style="padding:27px 32px;background:#382b12;text-align:center">
                <div style="color:#e9cf89;font-family:Georgia,'Times New Roman',serif;font-size:23px;letter-spacing:1px">Shree Karthik</div>
                <div style="margin-top:7px;color:#f5edda;font-size:10px;letter-spacing:2px;text-transform:uppercase">Science of Astrology · Gemstone Boutique</div>
              </td>
            </tr>
            <tr>
              <td class="email-content" style="padding:32px 32px 12px">
                <div style="color:#a17820;font-size:10px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">${statusUpdate
                  ? 'CONSECRATION STATUS UPDATE'
                  : pricePending
                    ? isCustomer ? 'ORDER REQUEST RECEIVED' : 'NEW WEBSITE ORDER REQUEST'
                    : isCustomer ? 'ORDER CONFIRMATION' : 'NEW WEBSITE ORDER'}</div>
                <h1 class="email-heading" style="margin:10px 0 12px;color:#382b12;font-family:Georgia,'Times New Roman',serif;font-size:27px;font-weight:normal;line-height:1.25">${title}</h1>
                <p style="margin:0;color:#62594a;font-size:14px;line-height:1.7">${intro}</p>
              </td>
            </tr>
            <tr>
              <td class="email-content" style="padding:18px 32px 8px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf7ee;border:1px solid #eee2c7;border-radius:12px">
                  <tr>
                    <td style="padding:19px 20px 8px;color:#75613a;font-size:10px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase">Order summary</td>
                  </tr>
                  <tr>
                    <td style="padding:0 20px 18px">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td class="email-summary-cell" style="padding:8px 0;color:#302719;font-family:Georgia,'Times New Roman',serif;font-size:19px;overflow-wrap:anywhere;word-break:break-word">${escapeHtml(gemName)}</td>
                          <td class="email-summary-cell email-summary-total" style="padding:8px 0;color:#805b10;font-size:17px;font-weight:bold;text-align:right;overflow-wrap:anywhere;word-break:break-word">${escapeHtml(total)}</td>
                        </tr>
                        <tr>
                          <td class="email-detail-value" colspan="2" style="padding-top:12px;border-top:1px solid #eadfca;color:#756b5a;font-size:12px;overflow-wrap:anywhere;word-break:break-word">Order reference: <strong style="color:#302719">${escapeHtml(orderId)}</strong></td>
                        </tr>
                        ${statusUpdate ? `
                          <tr>
                            <td class="email-detail-value" colspan="2" style="padding-top:12px;color:#756b5a;font-size:12px;overflow-wrap:anywhere;word-break:break-word">Consecration status: <strong style="color:#302719">${escapeHtml(orderStatus)}</strong></td>
                          </tr>` : ''}
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="email-content" style="padding:18px 32px 8px">
                <div style="margin-bottom:5px;color:#75613a;font-size:10px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase">${isCustomer ? 'Delivery details' : 'Customer details'}</div>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  ${isCustomer ? `
                    <tr>
                      <td class="email-detail-label" style="padding:12px 0;color:#756b5a;font-size:13px;border-bottom:1px solid #eee8dc">Ship to</td>
                      <td class="email-detail-value" style="padding:12px 0;color:#302719;font-size:13px;text-align:right;border-bottom:1px solid #eee8dc">${escapeHtml(buyerName)}</td>
                    </tr>
                    <tr>
                      <td class="email-detail-label" style="padding:12px 0;color:#756b5a;font-size:13px;border-bottom:1px solid #eee8dc">Phone</td>
                      <td class="email-detail-value" style="padding:12px 0;color:#302719;font-size:13px;text-align:right;border-bottom:1px solid #eee8dc">${escapeHtml(buyerPhone)}</td>
                    </tr>
                    <tr>
                      <td class="email-detail-label" style="padding:12px 0;color:#756b5a;font-size:13px;vertical-align:top">Address</td>
                      <td class="email-detail-value" style="padding:12px 0;color:#302719;font-size:13px;text-align:right;white-space:pre-line">${escapeHtml(buyerAddress)}</td>
                    </tr>` : contactRows}
                </table>
              </td>
            </tr>
            <tr>
              <td class="email-content" style="padding:20px 32px 30px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-left:3px solid #b8861b;background:#fbf7ee">
                  <tr>
                    <td style="padding:13px 15px;color:#51483a;font-size:13px;line-height:1.6">
                      <strong style="color:#382b12">Next step</strong><br>
                      ${statusUpdate
                        ? 'Our team will contact you with any further updates as your gemstone order progresses.'
                        : pricePending
                        ? isCustomer
                          ? 'Our team will confirm gemstone pricing and availability with you before processing this request.'
                          : 'Confirm the gemstone price and availability with the customer before processing this order request.'
                        : isCustomer
                          ? 'Your order is pending consecration. We will contact you with updates as it is prepared.'
                          : 'The order is pending consecration. Coordinate preparation and customer follow-up.'}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="email-content" style="padding:20px 24px;background:#f8f5ee;text-align:center;border-top:1px solid #eee8dc">
                <div style="color:#766d60;font-size:11px;line-height:1.7">Shree Karthik Science of Astrology<br>Coimbatore, Tamil Nadu, India</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function gemstoneOrderEmailText({
  audience,
  orderId,
  buyerName,
  buyerEmail,
  buyerPhone,
  buyerAddress,
  gemName,
  total,
  pricePending = false,
  statusUpdate = false,
  orderStatus = 'Pending Consecration'
}) {
  const greeting = statusUpdate
    ? `Hello ${buyerName}, your gemstone order status has been updated.`
    : pricePending
    ? audience === 'customer'
      ? `Your order request for ${gemName} has been received.`
      : 'A new gemstone order request has been received.'
    : audience === 'customer'
      ? `Thankyou ${buyerName},  for your order.`
      : 'A new gemstone order has been placed.';
  return `${greeting}

Gemstone: ${gemName}
Total: ${total}
Order reference: ${orderId}
Status: ${statusUpdate ? orderStatus : pricePending ? 'Price to be confirmed' : 'Pending Consecration'}
${statusUpdate
  ? 'Our team will contact you with any further updates as your gemstone order progresses.'
  : pricePending
  ? audience === 'customer'
    ? 'Our team will confirm pricing and availability before processing your request.'
    : `Customer: ${buyerName}
Email: ${buyerEmail}
Phone: ${buyerPhone}
Shipping address: ${buyerAddress}
Confirm price and availability before processing this request.`
  : audience === 'customer'
    ? 'We will contact you with updates as your order is prepared.'
    : `Customer: ${buyerName}
Email: ${buyerEmail}
Phone: ${buyerPhone}
Shipping address: ${buyerAddress}`}`;
}

function mapContact(body) {
  return {
    full_name: requiredText(body.name, 'Name', 160),
    email: requiredText(body.email, 'Email', 320),
    phone: requiredText(body.phone, 'Phone', 80),
    service_requested: typeof body.service === 'string' ? body.service.slice(0, 160) : '',
    message: requiredText(body.message, 'Message', 5000),
    status: 'New'
  };
}

function contactEmailHtml(inquiry, confirmation = false) {
  const safeName = escapeHtml(inquiry.full_name);
  const safeEmail = escapeHtml(inquiry.email);
  const safePhone = escapeHtml(inquiry.phone);
  const safeService = escapeHtml(inquiry.service_requested || 'General inquiry');
  const safeMessage = escapeHtml(inquiry.message).replace(/\n/g, '<br>');
  const heading = confirmation ? 'We have received your message' : 'A new consultation inquiry';
  const intro = confirmation
    ? `Thank you ${safeName}, for reaching out. Your message is safely with our team, and we will be in touch soon.`
    : 'A visitor has sent a new message through the website contact form.';
  const details = confirmation
    ? ''
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0;background:#fbf7ee;border:1px solid #ead8aa;border-radius:12px">
        <tr><td class="email-detail-label" style="padding:12px 16px;color:#75613a;font-size:12px">NAME</td><td class="email-detail-value" style="padding:12px 16px;color:#251f16;font-size:14px;font-weight:600">${safeName}</td></tr>
        <tr><td class="email-detail-label" style="padding:12px 16px;color:#75613a;font-size:12px">EMAIL</td><td class="email-detail-value" style="padding:12px 16px;color:#251f16;font-size:14px;overflow-wrap:anywhere;word-break:break-word"><a href="mailto:${safeEmail}" style="color:#805b10">${safeEmail}</a></td></tr>
        <tr><td class="email-detail-label" style="padding:12px 16px;color:#75613a;font-size:12px">PHONE</td><td class="email-detail-value" style="padding:12px 16px;color:#251f16;font-size:14px;overflow-wrap:anywhere;word-break:break-word">${safePhone}</td></tr>
        <tr><td class="email-detail-label" style="padding:12px 16px;color:#75613a;font-size:12px">SERVICE</td><td class="email-detail-value" style="padding:12px 16px;color:#251f16;font-size:14px;overflow-wrap:anywhere;word-break:break-word">${safeService}</td></tr>
      </table>`;
  const messageBlock = confirmation
    ? `<div style="margin:22px 0;padding:18px 20px;background:#fbf7ee;border-left:3px solid #b8861b;border-radius:8px;color:#443a29;font-size:14px;line-height:1.7">${safeMessage}</div>`
    : `<h2 style="margin:24px 0 8px;color:#382301;font-size:15px">Message</h2><div style="padding:18px 20px;background:#fbf7ee;border-left:3px solid #b8861b;border-radius:8px;color:#443a29;font-size:14px;line-height:1.7">${safeMessage}</div>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">${mobileEmailStyles}</head><body class="email-contact-body" style="margin:0;padding:24px;background:#f4f1e9;font-family:Arial,Helvetica,sans-serif;color:#30291f">
    <div class="email-card email-contact-card" style="width:100%;max-width:620px;margin:0 auto;background:#fff;border:1px solid #e8dfcd;border-radius:16px;overflow:hidden">
      <div class="email-header" style="padding:24px 28px;background:#382b12;color:#fff">
        <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#e9cf89">Shree Karthik Science of Astrology</div>
        <h1 class="email-heading" style="margin:14px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.3;color:#fff;overflow-wrap:anywhere">${heading}</h1>
      </div>
      <div class="email-content" style="padding:26px 28px">
        <p style="margin:0;color:#51483a;font-size:15px;line-height:1.7;overflow-wrap:anywhere">${intro}</p>
        ${details}
        <div style="overflow-wrap:anywhere;word-break:break-word">${messageBlock}</div>
        ${confirmation ? '<p style="margin:20px 0 0;color:#6b6254;font-size:13px;line-height:1.6">We will Contact to you soon in WhatsApp.</p>' : ''}
        <div style="margin-top:28px;padding-top:18px;border-top:1px solid #eee7d9;color:#766d60;font-size:12px;line-height:1.6">
          Shree Karthik Science of Astrology<br>Coimbatore, Tamil Nadu, India
        </div>
      </div>
    </div>
  </body></html>`;
}

async function route(req, res) {
  const requestUrl = new URL(req.url, 'https://vercel.invalid');
  const routedPath = requestUrl.searchParams.get('__route');
  const pathname = routedPath ? `/api/${routedPath.replace(/^\/+/, '')}` : requestUrl.pathname;
  const action = pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') return json(res, 204, {});

  if (action === 'admin/login' && method === 'POST') {
    const { password } = parseBody(req);
    const submitted = typeof password === 'string' ? password : '';
    if (!(await verifyAdminPassword(submitted))) {
      return json(res, 401, { success: false, error: 'Invalid administrative passcode. Please verify and retry.' });
    }
    const token = createAdminToken();
    return json(res, 200, {
      success: true,
      token,
      user: 'Shree Karthik Admin',
      message: 'Authentication successful'
    }, { 'Set-Cookie': withCookie(req, token) });
  }

  if (action === 'admin/verify' && method === 'GET') {
    return json(res, 200, isAdmin(req)
      ? { authenticated: true, user: 'Shree Karthik Admin', status: 'Active Session' }
      : { authenticated: false, error: 'Session expired or unauthorized' });
  }

  if (action === 'admin/logout' && method === 'POST') {
    return json(res, 200, { success: true, message: 'Logged out successfully' }, {
      'Set-Cookie': 'admin_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'
    });
  }

  if (action === 'gemstones' && method === 'GET') {
    const gemstones = await loadPublicGemstoneCatalog();
    return json(res, 200, gemstones);
  }

  if (action === 'gemstone-page-content' && method === 'GET') {
    const rows = await supabase('gemstone_page_content', 'select=*&order=display_order.asc', {
      timeoutMs: PUBLIC_SUPABASE_REQUEST_TIMEOUT_MS
    });
    return json(res, 200, (rows || []).map(fromPageGemstoneContent));
  }

  if (action === 'admin/dashboard' && method === 'GET') {
    requireAdmin(req);
    const dashboard = await loadAdminDashboard({
      forceRefresh: requestUrl.searchParams.get('refresh') === '1'
    });
    return json(res, 200, dashboard);
  }

  if (action === 'admin/cloudinary-status' && method === 'GET') {
    requireAdmin(req);
    const missing = cloudinaryMissingSettings();
    return json(res, 200, { configured: missing.length === 0, missing });
  }

  if (action === 'admin/cloudinary-usage' && method === 'GET') {
    requireAdmin(req);
    return json(res, 200, await readCloudinaryUsage());
  }

  if (action === 'admin/page-views' && method === 'GET') {
    requireAdmin(req);
    const fromValue = requestUrl.searchParams.get('from');
    const toValue = requestUrl.searchParams.get('to');
    const allDays = requestUrl.searchParams.get('all') === 'true';
    if (fromValue === null && toValue === null && !allDays) {
      try {
        const result = await supabase('site_page_views', 'select=id&limit=1', {
          prefer: 'count=exact',
          returnCount: true,
          timeoutMs: ADMIN_DASHBOARD_REQUEST_TIMEOUT_MS
        });
        return json(res, 200, { totalViews: result.count, totalViewsError: null });
      } catch (error) {
        if (isMissingSupabaseTable(error, 'site_page_views')) {
          return json(res, 200, {
            totalViews: null,
            totalViewsError: 'Apply supabase_schema.sql to create site_page_views.'
          });
        }
        return json(res, 200, { totalViews: null, totalViewsError: error.message });
      }
    }

    try {
      let range;
      if (allDays) {
        const earliestRows = await supabase(
          'site_page_views',
          'select=viewed_at&order=viewed_at.asc&limit=1',
          { timeoutMs: ADMIN_DASHBOARD_REQUEST_TIMEOUT_MS }
        );
        if (!Array.isArray(earliestRows)) {
          throw new ApiError(502, 'Supabase returned invalid page-view history.');
        }
        if (earliestRows.length === 0) {
          return json(res, 200, { from: null, to: null, totalViews: 0, dailyViews: [] });
        }
        const earliestTimestamp = typeof earliestRows[0].viewed_at === 'string'
          ? Date.parse(earliestRows[0].viewed_at)
          : NaN;
        if (!Number.isFinite(earliestTimestamp)) {
          throw new ApiError(502, 'Supabase returned an invalid page-view timestamp.');
        }
        const from = pageViewDateInIndia(new Date(earliestTimestamp));
        const today = pageViewDateInIndia(new Date());
        range = pageViewDateRange(from, today < from ? from : today, MAX_ALL_PAGE_VIEW_DAYS);
      } else {
        range = pageViewDateRange(fromValue, toValue);
      }

      const rows = await supabase('rpc/get_site_page_view_daily_counts', '', {
        method: 'POST',
        timeoutMs: ADMIN_DASHBOARD_REQUEST_TIMEOUT_MS,
        body: { p_start_at: range.startAt, p_end_at: range.endAt }
      });
      if (!Array.isArray(rows)) throw new ApiError(502, 'Supabase returned invalid daily page-view data.');
      const counts = new Map();
      for (const row of rows) {
        if (typeof row.view_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.view_date)) {
          throw new ApiError(502, 'Supabase returned an invalid daily page-view date.');
        }
        const views = Number(row.views);
        if (!Number.isSafeInteger(views) || views < 0) {
          throw new ApiError(502, 'Supabase returned an invalid daily page-view count.');
        }
        counts.set(row.view_date, views);
      }
      const dailyViews = [];
      let totalViews = 0;
      for (let index = 0; index < range.dayCount; index += 1) {
        const date = new Date(range.startDay + index * 86400000).toISOString().slice(0, 10);
        const views = counts.has(date) ? counts.get(date) : 0;
        totalViews += views;
        if (!Number.isSafeInteger(totalViews)) throw new ApiError(502, 'Supabase returned an invalid page-view total.');
        dailyViews.push({ date, views });
      }
      return json(res, 200, { from: range.from, to: range.to, totalViews, dailyViews });
    } catch (error) {
      if (isMissingSupabaseTable(error, 'site_page_views')
        || /get_site_page_view_daily_counts.*(does not exist|not found)|could not find.*get_site_page_view_daily_counts/i.test(error.message)) {
        return json(res, 503, {
          success: false,
          error: 'Run the updated supabase_schema.sql to enable daily page-view reporting.'
        });
      }
      throw error;
    }
  }

  if (action === 'admin/gemstone-image-upload' && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const id = requiredText(body.id, 'Image ID', 120);
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) {
      throw new ApiError(400, 'Image ID may only contain letters, numbers, underscores, and hyphens.');
    }
    const uploaded = await uploadGemstoneImageToCloudinary(id, body.imageData);
    return json(res, 201, { success: true, ...uploaded });
  }

  if (action === 'admin/gemstone-images' && method === 'GET') {
    requireAdmin(req);
    const rows = await supabase('gemstones', 'select=id,image_url&order=created_at.asc');
    return json(res, 200, (rows || []).map(row => ({
      id: row.id,
      imageUrl: row.image_url || ''
    })));
  }

  if (['admin/gemstone-page-content/update', 'admin/gemstone-page-content-update'].includes(action) && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const id = requiredText(body.id, 'Content ID', 120);
    const section = requiredText(body.section, 'Section', 40);
    if (!['rasi', 'non_precious'].includes(section)) {
      throw new ApiError(400, 'Section must be rasi or non_precious.');
    }

    const name = requiredText(body.name, 'Name', 160);
    const updates = {
      name,
      updated_at: new Date().toISOString()
    };
    if (body.image !== undefined) updates.image_url = requiredCloudinaryImageUrl(body.image);
    if (section === 'rasi') {
      updates.rasi_tamil = requiredText(body.rasiTamil, 'Tamil Rasi name', 100);
      updates.gemstone_name = requiredText(body.gemstone, 'Recommended gemstone', 160);
      updates.benefit = requiredText(body.benefit, 'Benefit', 1000);
      updates.description = '';
    } else {
      updates.description = requiredText(body.description, 'Description', 1000);
    }

    const rows = await supabase(
      'gemstone_page_content',
      `id=eq.${encodeURIComponent(id)}&section=eq.${encodeURIComponent(section)}&select=*`,
      {
        method: 'PATCH',
        prefer: 'return=representation',
        timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS,
        body: updates
      }
    );
    if (!rows?.length) throw new ApiError(404, 'Gemstone page content entry not found.');
    invalidateAdminDashboardCache();
    return json(res, 200, { success: true, item: fromPageGemstoneContent(rows[0]) });
  }

  if (['admin/gemstone-page-content/image', 'admin/gemstone-page-content-image'].includes(action) && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const id = requiredText(body.id, 'Content ID', 120);
    const section = requiredText(body.section, 'Section', 40);
    if (!['rasi', 'non_precious'].includes(section)) {
      throw new ApiError(400, 'Section must be rasi or non_precious.');
    }
    const imageUrl = requiredCloudinaryImageUrl(body.image);
    const rows = await supabase(
      'gemstone_page_content',
      `id=eq.${encodeURIComponent(id)}&section=eq.${encodeURIComponent(section)}&select=*`,
      {
        method: 'PATCH',
        prefer: 'return=representation',
        timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS,
        body: { image_url: imageUrl, updated_at: new Date().toISOString() }
      }
    );
    if (!rows?.length) throw new ApiError(404, 'Gemstone page content entry not found.');
    invalidateAdminDashboardCache();
    return json(res, 200, { success: true, item: fromPageGemstoneContent(rows[0]) });
  }

  if (action === 'visits' && method === 'POST') {
    const body = parseBody(req);
    const visitorId = requiredText(body.visitorId, 'Visitor ID', 36);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) {
      throw new ApiError(400, 'Visitor ID must be a valid UUID.');
    }
    const pagePath = typeof body.pagePath === 'string' ? body.pagePath : '/';
    if (!['/', '/about', '/contact', '/gemstones', '/services'].includes(pagePath)) {
      throw new ApiError(400, 'Page path must identify a supported public website page.');
    }
    const [visitorResult, pageViewResult] = await Promise.allSettled([
      supabase('site_visitors', 'on_conflict=visitor_id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        timeoutMs: PUBLIC_SUPABASE_REQUEST_TIMEOUT_MS,
        body: [{ visitor_id: visitorId, last_seen: new Date().toISOString() }]
      }),
      supabase('site_page_views', '', {
        method: 'POST',
        prefer: 'return=minimal',
        timeoutMs: PUBLIC_SUPABASE_REQUEST_TIMEOUT_MS,
        body: [{ page_path: pagePath }]
      })
    ]);
    if (pageViewResult.status === 'rejected') {
      const error = pageViewResult.reason;
      if (!(error instanceof ApiError) || !/site_page_views.*(does not exist|not found)|could not find.*site_page_views/i.test(error.message)) {
        throw error;
      }
      return json(res, 202, {
        success: true,
        pageViewRecorded: false,
        warning: 'Total page-view tracking is pending. Apply supabase_schema.sql to create site_page_views.'
      });
    }
    if (visitorResult.status === 'rejected') {
      console.warn('Page view was recorded, but the anonymous visitor update failed:', visitorResult.reason.message);
    }
    return json(res, 202, { success: true, pageViewRecorded: true });
  }

  if (action === 'visits' && method === 'GET') {
    requireAdmin(req);
    try {
      const pageViewResult = await supabase('site_page_views', 'select=id&limit=1', {
        prefer: 'count=exact',
        returnCount: true
      });
      return json(res, 200, {
        totalViews: pageViewResult.count,
        totalViewsError: null
      });
    } catch (error) {
      if (!(error instanceof ApiError) || !/site_page_views.*(does not exist|not found)|could not find.*site_page_views/i.test(error.message)) {
        throw error;
      }
      return json(res, 200, {
        totalViews: null,
        totalViewsError: 'Apply supabase_schema.sql to create site_page_views.'
      });
    }
  }

  if (action === 'gemstones/create' && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const id = requiredText(body.id, 'Gemstone ID', 120).toLowerCase();
    const name = requiredText(body.name, 'Name', 160);
    const description = typeof body.description === 'string' ? body.description.slice(0, 3000) : '';
    const price = Number(body.priceINR);
    if (!Number.isFinite(price) || price <= 0) throw new ApiError(400, 'Enter a valid positive gemstone price.');
    const imageUrl = body.imageUrl === undefined || body.imageUrl === ''
      ? ''
      : requiredCloudinaryImageUrl(body.imageUrl);
    const rows = await supabase('gemstones', '', {
      method: 'POST',
      prefer: 'return=representation',
      timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS,
      body: [{
        id,
        name,
        description,
        price_inr: price,
        in_stock: body.inStock !== false,
        image_url: imageUrl
      }]
    });
    invalidateAdminDashboardCache();
    invalidatePublicGemstoneCatalogCache();
    return json(res, 201, { success: true, id: rows?.[0]?.id || id, message: 'Gemstone added to the catalog.' });
  }

  if (action === 'gemstones/update' && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const id = requiredText(body.id, 'Gemstone ID', 120);
    const updates = {};
    if (typeof body.name === 'string' && body.name.trim()) updates.name = body.name.trim().slice(0, 160);
    if (typeof body.description === 'string') updates.description = body.description.slice(0, 3000);
    if (body.priceINR !== undefined) {
      const price = Number(body.priceINR);
      if (!Number.isFinite(price) || price <= 0) throw new ApiError(400, 'Enter a valid positive gemstone price.');
      updates.price_inr = price;
    }
    if (typeof body.inStock === 'boolean') updates.in_stock = body.inStock;
    if (typeof body.imageUrl === 'string') {
      updates.image_url = requiredCloudinaryImageUrl(body.imageUrl);
    }
    if (!Object.keys(updates).length) throw new ApiError(400, 'Provide at least one gemstone field to update.');
    const rows = await supabase('gemstones', `id=eq.${encodeURIComponent(id)}&select=id`, {
      method: 'PATCH',
      prefer: 'return=representation',
      timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS,
      body: updates
    });
    if (!rows?.length) throw new ApiError(404, 'Gemstone was not found.');
    invalidateAdminDashboardCache();
    invalidatePublicGemstoneCatalogCache();
    return json(res, 200, { success: true, message: 'Gemstone details updated.' });
  }

  if (action === 'gemstones/delete' && method === 'POST') {
    requireAdmin(req);
    const id = requiredText(parseBody(req).id, 'Gemstone ID', 120);
    const rows = await supabase('gemstones', `id=eq.${encodeURIComponent(id)}&select=id`, {
      method: 'DELETE',
      prefer: 'return=representation',
      timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS
    });
    const cloudDeleted = Array.isArray(rows) && rows.length > 0;
    if (cloudDeleted) {
      invalidateAdminDashboardCache();
      invalidatePublicGemstoneCatalogCache();
    }
    return json(res, 200, {
      success: true,
      cloudConfigured: true,
      cloudSynced: true,
      cloudDeleted,
      cloudAlreadyAbsent: !cloudDeleted,
      localDeleted: false,
      id,
      message: cloudDeleted
        ? 'Gemstone deleted from Supabase.'
        : 'Gemstone was already absent from Supabase.'
    });
  }

  if (action === 'orders' && method === 'GET') {
    requireAdmin(req);
    const rows = await supabase('orders', 'select=*&order=created_at.desc');
    return json(res, 200, (rows || []).map(fromOrder));
  }

  if (action === 'orders/create' && method === 'POST') {
    const body = parseBody(req);
    const id = requiredText(body.id, 'Order ID', 120);
    const gemId = requiredText(body.gemId, 'Gemstone ID', 120);
    const buyerName = requiredText(body.buyerName, 'Name', 160);
    const buyerEmail = requiredText(body.buyerEmail, 'Email', 320);
    const buyerPhone = requiredText(body.buyerPhone, 'Phone', 80);
    const buyerAddress = requiredText(body.buyerAddress, 'Shipping address', 2000);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) throw new ApiError(400, 'Enter a valid email address.');

    const gems = await supabase('gemstones', `id=eq.${encodeURIComponent(gemId)}&select=*`, {
      timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS
    });
    const gem = gems?.[0];
    if (!gem) throw new ApiError(404, 'This gemstone is no longer available.');
    if (gem.in_stock === false) throw new ApiError(409, 'This gemstone is out of stock.');

    const orderPayload = {
      id,
      gem_id: gem.id,
      gem_name: gem.name,
      currency: 'INR',
      total_price_inr: Number(gem.price_inr),
      buyer_name: buyerName,
      buyer_gotra: typeof body.buyerGotra === 'string' ? body.buyerGotra.slice(0, 160) : '',
      buyer_email: buyerEmail,
      buyer_phone: buyerPhone,
      buyer_address: buyerAddress,
      special_notes: typeof body.specialNotes === 'string' ? body.specialNotes.slice(0, 2000) : '',
      puja_included: body.pujaIncluded !== false,
      status: 'Pending Consecration'
    };
    const orderRow = { ...orderPayload, payload: orderPayload };
    const created = await supabase('orders', '', {
      method: 'POST',
      prefer: 'return=representation',
      timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS,
      body: [orderRow]
    });
    invalidateAdminDashboardCache();
    const savedOrder = created?.[0] || { ...orderRow, created_at: new Date().toISOString() };

    const recipient = notificationRecipient();
    let businessEmailStatus = 'NOT_CONFIGURED';
    let customerEmailStatus = 'NOT_CONFIGURED';
    if (emailTransport() && recipient) {
      const total = `₹${Number(gem.price_inr).toLocaleString('en-IN', { maximumFractionDigits: 20 })}`;
      const emailDetails = { orderId: id, buyerName, buyerEmail, buyerPhone, buyerAddress, gemName: gem.name, total };
      businessEmailStatus = await dispatchEmail({
        orderId: id,
        recipient,
        subject: `New Gemstone Order ${id}`,
        text: gemstoneOrderEmailText({ ...emailDetails, audience: 'business' }),
        html: gemstoneOrderEmailHtml({ ...emailDetails, audience: 'business' }),
        buyerName, buyerPhone, gemName: gem.name, total: Number(gem.price_inr)
      });
      customerEmailStatus = await dispatchEmail({
        orderId: id,
        recipient: buyerEmail,
        subject: `Order confirmation ${id}`,
        text: gemstoneOrderEmailText({ ...emailDetails, audience: 'customer' }),
        html: gemstoneOrderEmailHtml({ ...emailDetails, audience: 'customer' }),
        buyerName, buyerPhone, gemName: gem.name, total: Number(gem.price_inr)
      });
      await supabase('orders', `id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS,
        body: { notification_email_sent: businessEmailStatus === 'SENT' }
      });
    }
    const total = `₹${Number(gem.price_inr).toLocaleString('en-IN', { maximumFractionDigits: 20 })}`;
    return json(res, 201, {
      success: true,
      orderId: id,
      total,
      message: 'Order saved successfully.',
      emailRecipient: recipient,
      businessEmailStatus,
      customerEmailStatus
    });
  }

  if (action === 'orders/update-status' && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const orderId = requiredText(body.orderId, 'Order ID', 120);
    const status = requiredText(body.status, 'Status', 100);
    if (!ORDER_STATUSES.has(status)) throw new ApiError(400, 'The requested order status is not supported.');
    const rows = await supabase('orders', `id=eq.${encodeURIComponent(orderId)}&select=*`, {
      method: 'PATCH',
      prefer: 'return=representation',
      body: { status, ...(typeof body.trackingNumber === 'string' ? { tracking_number: body.trackingNumber.slice(0, 200) } : {}) }
    });
    if (!rows?.length) throw new ApiError(404, 'Order not found.');
    invalidateAdminDashboardCache();
    return json(res, 200, { success: true, orderId, status });
  }

  if (action === 'orders/notify-status' && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const orderId = requiredText(body.orderId, 'Order ID', 120);
    const status = requiredText(body.status, 'Status', 100);
    const rows = await supabase(
      'orders',
      `id=eq.${encodeURIComponent(orderId)}&select=id,buyer_name,buyer_email,buyer_phone,buyer_address,gem_name,total_price_inr,special_notes,status`
    );
    const order = rows?.[0];
    if (!order) throw new ApiError(404, 'Order not found.');
    if (order.status !== status) throw new ApiError(409, 'The order status changed before its email could be sent.');
    const pricePending = Number(order.total_price_inr) === 0
      && String(order.special_notes || '').includes(PRICE_PENDING_ORDER_NOTE);
    const total = pricePending
      ? 'Price to be confirmed'
      : `₹${Number(order.total_price_inr).toLocaleString('en-IN', { maximumFractionDigits: 20 })}`;
    const emailDetails = {
      audience: 'customer',
      orderId,
      buyerName: order.buyer_name,
      buyerEmail: order.buyer_email,
      buyerPhone: order.buyer_phone,
      buyerAddress: order.buyer_address || '',
      gemName: order.gem_name,
      total,
      pricePending,
      statusUpdate: true,
      orderStatus: status
    };
    const emailStatus = emailTransport()
      ? await dispatchEmail({
        orderId,
        recipient: order.buyer_email,
        subject: `Gemstone order status update ${orderId}`,
        text: gemstoneOrderEmailText(emailDetails),
        html: gemstoneOrderEmailHtml(emailDetails),
        buyerName: order.buyer_name,
        buyerPhone: order.buyer_phone,
        gemName: order.gem_name,
        total: Number(order.total_price_inr)
      })
      : 'NOT_CONFIGURED';
    return json(res, 200, { success: true, orderId, emailStatus });
  }

  if (action === 'orders/admin-create' && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const id = requiredText(body.id, 'Order ID', 120);
    const gemId = requiredText(body.gemId, 'Gemstone ID', 120);
    const gemName = requiredText(body.gemName, 'Gemstone name', 160);
    const price = Number(body.priceINR);
    const buyerName = requiredText(body.buyerName, 'Name', 160);
    const buyerEmail = requiredText(body.buyerEmail, 'Email', 320);
    const buyerPhone = requiredText(body.buyerPhone, 'Phone', 80);
    const buyerAddress = requiredText(body.buyerAddress, 'Shipping address', 2000);
    if (!Number.isFinite(price) || price <= 0) throw new ApiError(400, 'Enter a valid positive gemstone price.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) throw new ApiError(400, 'Enter a valid email address.');

    const orderPayload = {
      id,
      gem_id: gemId,
      gem_name: gemName,
      currency: 'INR',
      total_price_inr: price,
      buyer_name: buyerName,
      buyer_gotra: typeof body.buyerGotra === 'string' ? body.buyerGotra.slice(0, 160) : '',
      buyer_email: buyerEmail,
      buyer_phone: buyerPhone,
      buyer_address: buyerAddress,
      special_notes: typeof body.specialNotes === 'string' ? body.specialNotes.slice(0, 2000) : '',
      puja_included: body.pujaIncluded !== false,
      status: 'Pending Consecration'
    };
    const rows = await supabase('orders', '', {
      method: 'POST',
      prefer: 'return=representation',
      body: [{ ...orderPayload, payload: orderPayload }]
    });
    invalidateAdminDashboardCache();
    const savedOrder = rows?.[0] || { ...orderPayload, created_at: new Date().toISOString() };
    return json(res, 201, { success: true, order: fromOrder(savedOrder) });
  }

  if (action === 'orders/admin-notify' && method === 'POST') {
    requireAdmin(req);
    const orderId = requiredText(parseBody(req).orderId, 'Order ID', 120);
    const rows = await supabase(
      'orders',
      `id=eq.${encodeURIComponent(orderId)}&select=id,buyer_name,buyer_email,buyer_phone,buyer_address,gem_name,total_price_inr`
    );
    const order = rows?.[0];
    if (!order) throw new ApiError(404, 'Order not found.');
    const recipient = notificationRecipient();
    const total = `₹${Number(order.total_price_inr).toLocaleString('en-IN')}`;
    const text = `Order ${orderId}\nGemstone: ${order.gem_name}\nTotal: ${total}\nName: ${order.buyer_name}\nEmail: ${order.buyer_email}\nPhone: ${order.buyer_phone}\nAddress: ${order.buyer_address}`;
    const html = `<h2>New gemstone order ${escapeHtml(orderId)}</h2><p><b>${escapeHtml(order.gem_name)}</b> — ${escapeHtml(total)}</p><p>${escapeHtml(order.buyer_name)}<br>${escapeHtml(order.buyer_email)}<br>${escapeHtml(order.buyer_phone)}<br>${escapeHtml(order.buyer_address)}</p>`;
    const businessEmailStatus = emailTransport() && recipient
      ? await dispatchEmail({
        orderId,
        recipient,
        subject: `New Gemstone Order ${orderId}`,
        text,
        html,
        buyerName: order.buyer_name,
        buyerPhone: order.buyer_phone,
        gemName: order.gem_name,
        total: Number(order.total_price_inr)
      })
      : 'NOT_CONFIGURED';
    const customerEmailStatus = emailTransport()
      ? await dispatchEmail({
        orderId,
        recipient: order.buyer_email,
        subject: `Order confirmation ${orderId}`,
        text,
        html,
        buyerName: order.buyer_name,
        buyerPhone: order.buyer_phone,
        gemName: order.gem_name,
        total: Number(order.total_price_inr)
      })
      : 'NOT_CONFIGURED';
    if (emailTransport()) {
      await supabase('orders', `id=eq.${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { notification_email_sent: businessEmailStatus === 'SENT' }
      });
    }
    return json(res, 200, { success: true, businessEmailStatus, customerEmailStatus });
  }

  if (action === 'orders/delete' && method === 'POST') {
    requireAdmin(req);
    const orderId = requiredText(parseBody(req).orderId, 'Order ID', 120);
    const rows = await supabase('orders', `id=eq.${encodeURIComponent(orderId)}&select=id`, {
      method: 'DELETE',
      prefer: 'return=representation'
    });
    if (!rows?.length) throw new ApiError(404, 'Order not found.');
    invalidateAdminDashboardCache();
    return json(res, 200, { success: true, orderId });
  }

  if (action === 'email-dispatches' && method === 'GET') {
    requireAdmin(req);
    const rows = await supabase('email_dispatches', 'select=*&order=sent_at.desc');
    return json(res, 200, (rows || []).map(row => ({
      id: row.id,
      orderId: row.order_id || '',
      recipient: row.recipient,
      subject: row.subject,
      sentAt: row.sent_at,
      status: row.status
    })));
  }

  if (action === 'contact' && method === 'POST') {
    const body = parseBody(req);
    const inquiry = mapContact(body);
    const rows = await supabase('inquiries', '', {
      method: 'POST',
      prefer: 'return=representation',
      timeoutMs: PUBLIC_SUPABASE_REQUEST_TIMEOUT_MS,
      body: [inquiry]
    });
    const recipient = notificationRecipient();
    let emailStatus = 'NOT_CONFIGURED';
    let customerEmailStatus = 'NOT_CONFIGURED';
    if (emailTransport() && recipient) {
      const text = `New inquiry from ${inquiry.full_name}\nService: ${inquiry.service_requested}\nEmail: ${inquiry.email}\nPhone: ${inquiry.phone}\n\n${inquiry.message}`;
      emailStatus = await dispatchEmail({
        recipient,
        subject: `New website inquiry: ${inquiry.full_name}`,
        text,
        html: contactEmailHtml(inquiry),
        replyTo: inquiry.email,
        buyerName: inquiry.full_name,
        buyerPhone: inquiry.phone
      });
      customerEmailStatus = await dispatchEmail({
        recipient: inquiry.email,
        subject: 'We received your message | Shree Karthik Science of Astrology',
        text: `Hello ${inquiry.full_name},\n\nThank you for contacting Shree Karthik Science of Astrology. We have received your inquiry and will respond soon.`,
        html: contactEmailHtml(inquiry, true)
      });
    }
    return json(res, 201, {
      success: true,
      saved: Boolean(rows?.length),
      emailStatus,
      customerEmailStatus,
      message: 'Your inquiry has been recorded.'
    });
  }

  if (['gemstone-order-requests', 'gemstone-inquiries'].includes(action) && method === 'POST') {
    const body = parseBody(req);
    const fullName = requiredText(body.name, 'Name', 160);
    const email = requiredText(body.email, 'Email', 320);
    const phone = requiredText(body.phone, 'Phone', 80);
    const address = requiredText(body.address, 'Address', 1000);
    const gemstone = requiredText(body.gemstone, 'Gemstone', 160);
    const gemstoneType = requiredText(body.gemstoneType, 'Gemstone type', 40);
    const rasi = typeof body.rasi === 'string' ? body.rasi.trim().slice(0, 100) : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError(400, 'Enter a valid email address.');
    }
    if (!['Precious', 'Non-Precious'].includes(gemstoneType)) {
      throw new ApiError(400, 'Gemstone type must be Precious or Non-Precious.');
    }

    const id = `SK-GEM-REQ-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const orderPayload = {
      id,
      gem_id: null,
      gem_name: gemstone,
      currency: 'INR',
      total_price_inr: 0,
      buyer_name: fullName,
      buyer_gotra: '',
      buyer_email: email,
      buyer_phone: phone,
      buyer_address: address,
      special_notes: [
        PRICE_PENDING_ORDER_NOTE,
        `${gemstoneType} gemstone`,
        ...(rasi ? [`Rasi: ${rasi}`] : [])
      ].join('\n'),
      puja_included: false,
      status: 'Pending Consecration'
    };
    const rows = await supabase('orders', '', {
      method: 'POST',
      prefer: 'return=representation',
      timeoutMs: PUBLIC_SUPABASE_REQUEST_TIMEOUT_MS,
      body: [{ ...orderPayload, payload: orderPayload }]
    });
    if (!Array.isArray(rows) || rows.length !== 1) {
      throw new ApiError(502, 'The gemstone order request could not be confirmed as saved.');
    }
    invalidateAdminDashboardCache();

    let emailStatus = 'NOT_CONFIGURED';
    let customerEmailStatus = 'NOT_CONFIGURED';
    if (emailTransport()) {
      emailStatus = await dispatchEmail({
        orderId: id,
        recipient: GEMSTONE_ORDER_ADMIN_EMAIL,
        subject: `New gemstone order request ${id}: ${gemstone}`,
        text: gemstoneOrderEmailText({
          audience: 'business',
          orderId: id,
          buyerName: fullName,
          buyerEmail: email,
          buyerPhone: phone,
          buyerAddress: address,
          gemName: gemstone,
          total: 'Price to be confirmed',
          pricePending: true
        }),
        html: gemstoneOrderEmailHtml({
          audience: 'business',
          orderId: id,
          buyerName: fullName,
          buyerEmail: email,
          buyerPhone: phone,
          buyerAddress: address,
          gemName: gemstone,
          total: 'Price to be confirmed',
          pricePending: true
        }),
        replyTo: email,
        buyerName: fullName,
        buyerPhone: phone,
        gemName: gemstone,
        total: 0
      });
      customerEmailStatus = await dispatchEmail({
        orderId: id,
        recipient: email,
        subject: `Your ${gemstone} order request | Shree Karthik Science of Astrology`,
        text: gemstoneOrderEmailText({
          audience: 'customer',
          orderId: id,
          buyerName: fullName,
          buyerEmail: email,
          buyerPhone: phone,
          buyerAddress: address,
          gemName: gemstone,
          total: 'Price to be confirmed',
          pricePending: true
        }),
        html: gemstoneOrderEmailHtml({
          audience: 'customer',
          orderId: id,
          buyerName: fullName,
          buyerEmail: email,
          buyerPhone: phone,
          buyerAddress: address,
          gemName: gemstone,
          total: 'Price to be confirmed',
          pricePending: true
        }),
        buyerName: fullName,
        buyerPhone: phone,
        gemName: gemstone,
        total: 0
      });
      await supabase('orders', `id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        timeoutMs: SUPABASE_WRITE_REQUEST_TIMEOUT_MS,
        body: { notification_email_sent: emailStatus === 'SENT' }
      });
    }

    return json(res, 201, {
      success: true,
      saved: true,
      orderId: id,
      total: 'Price to be confirmed',
      emailStatus,
      customerEmailStatus,
      message: 'Your gemstone order request has been recorded. Price is to be confirmed by our team.'
    });
  }

  if (action === 'supabase/config' && method === 'GET') {
    requireAdmin(req);
    const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '') || '';
    const publicKey = process.env.SUPABASE_ANON_KEY?.trim()
      || process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || '';
    const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
      || process.env.SUPABASE_SECRET_KEY?.trim() || '';
    return json(res, 200, {
      configured: Boolean(url && secretKey),
      supabaseUrl: url,
      maskedKey: publicKey.length > 8 ? `${publicKey.slice(0, 6)}...${publicKey.slice(-4)}` : '',
      hasKey: Boolean(publicKey),
      hasServiceRoleKey: Boolean(secretKey),
      managedByEnvironment: true
    });
  }

  if (action === 'supabase/config' && method === 'POST') {
    requireAdmin(req);
    return json(res, 409, {
      success: false,
      error: 'Vercel environment variables are read-only at runtime. Update SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in Vercel Project Settings, then redeploy.'
    });
  }

  if (action === 'supabase/test' && method === 'POST') {
    requireAdmin(req);
    const rows = await supabase('gemstones', 'select=id&limit=1');
    return json(res, 200, {
      success: true,
      message: 'Supabase connection is working and public.gemstones is reachable.',
      statusCode: 200,
      sampleCount: rows?.length || 0
    });
  }

  if (action === 'supabase/sync' && method === 'POST') {
    requireAdmin(req);
    return json(res, 200, {
      success: true,
      message: 'The Supabase catalog is the source of truth; Admin edits are saved directly and no manual sync is needed.'
    });
  }

  throw new ApiError(404, 'API route not found.');
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

module.exports = async function vercelHandler(req, res) {
  try {
    await route(req, res);
  } catch (error) {
    if (error instanceof ApiError) {
      return json(res, error.status, { success: false, error: error.message });
    }
    console.error('Unhandled API error:', error);
    return json(res, 500, { success: false, error: 'The request could not be completed. Check the server logs.' });
  }
};

module.exports.warmAdminCredentialCache = async function warmAdminCredentialCache() {
  try {
    await adminPasswordCredential({ warm: true });
  } catch (error) {
    console.warn('Could not pre-load the admin credential cache:', error.message);
  }
};

module.exports.warmAdminDashboardCache = async function warmAdminDashboardCache() {
  try {
    await loadAdminDashboard({ forceRefresh: true, warm: true });
  } catch (error) {
    console.warn('Could not pre-load the admin dashboard cache:', error.message);
  }
};
