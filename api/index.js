const crypto = require('crypto');
const nodemailer = require('nodemailer');

const SESSION_TTL_SECONDS = 24 * 60 * 60;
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

function serviceConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    || process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) {
    throw new ApiError(503, 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the Vercel project environment.');
  }
  return { url, key };
}

function supabaseHeaders(key, extra = {}) {
  const headers = { apikey: key, ...extra };
  if (!key.startsWith('sb_secret_') && !key.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function supabase(table, query = '', options = {}) {
  const { url, key } = serviceConfig();
  const response = await fetch(`${url}/rest/v1/${table}${query ? `?${query}` : ''}`, {
    method: options.method || 'GET',
    headers: supabaseHeaders(key, {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.prefer ? { Prefer: options.prefer } : {})
    }),
    ...(options.body ? { body: JSON.stringify(options.body) } : {})
  });
  const text = await response.text();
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
  return data;
}

function adminTokenSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
}

function createAdminToken() {
  const secret = adminTokenSecret();
  if (!secret) throw new ApiError(503, 'ADMIN_PASSWORD must be configured in the Vercel project environment.');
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
  return {
    id: row.id,
    date: row.created_at,
    gemId: row.gem_id,
    gemName: row.gem_name,
    currency: row.currency || 'INR',
    total: `₹${Number(row.total_price_inr).toLocaleString('en-IN', { maximumFractionDigits: 20 })}`,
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

async function dispatchEmail({ orderId = null, recipient, subject, text, html, buyerName = '', buyerPhone = '', gemName = '', total = null }) {
  let status = 'NOT_CONFIGURED';
  const transport = emailTransport();
  if (transport) {
    try {
      await transport.sendMail({
        from: process.env.SMTP_FROM?.trim() || process.env.SMTP_USER.trim(),
        to: recipient,
        subject,
        text,
        html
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

async function route(req, res) {
  const requestUrl = new URL(req.url, 'https://vercel.invalid');
  const routedPath = requestUrl.searchParams.get('__route');
  const pathname = routedPath ? `/api/${routedPath.replace(/^\/+/, '')}` : requestUrl.pathname;
  const action = pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') return json(res, 204, {});

  if (action === 'admin/login' && method === 'POST') {
    const { password } = parseBody(req);
    const expected = process.env.ADMIN_PASSWORD || '';
    const submitted = typeof password === 'string' ? password : '';
    if (!expected) {
      throw new ApiError(503, 'ADMIN_PASSWORD is not configured in the Vercel project environment.');
    }
    const expectedHash = crypto.createHash('sha256').update(expected).digest();
    const submittedHash = crypto.createHash('sha256').update(submitted).digest();
    if (!expected || !crypto.timingSafeEqual(expectedHash, submittedHash)) {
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
    const rows = await supabase('gemstones', 'select=*&order=created_at.asc');
    return json(res, 200, (rows || []).map(fromGemstone));
  }

  if (action === 'gemstones/create' && method === 'POST') {
    requireAdmin(req);
    const body = parseBody(req);
    const id = requiredText(body.id, 'Gemstone ID', 120).toLowerCase();
    const name = requiredText(body.name, 'Name', 160);
    const description = typeof body.description === 'string' ? body.description.slice(0, 3000) : '';
    const price = Number(body.priceINR);
    if (typeof body.imageUrl === 'string' && body.imageUrl.length > 1_200_000) {
      throw new ApiError(400, 'Compressed gemstone images must be no larger than 1.2 MB.');
    }
    if (!Number.isFinite(price) || price <= 0) throw new ApiError(400, 'Enter a valid positive gemstone price.');
    const rows = await supabase('gemstones', '', {
      method: 'POST',
      prefer: 'return=representation',
      body: [{
        id,
        name,
        description,
        price_inr: price,
        in_stock: body.inStock !== false,
        image_url: typeof body.imageUrl === 'string' ? body.imageUrl : ''
      }]
    });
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
      if (body.imageUrl.length > 1_200_000) {
        throw new ApiError(400, 'Compressed gemstone images must be no larger than 1.2 MB.');
      }
      updates.image_url = body.imageUrl;
    }
    if (!Object.keys(updates).length) throw new ApiError(400, 'Provide at least one gemstone field to update.');
    const rows = await supabase('gemstones', `id=eq.${encodeURIComponent(id)}&select=id`, {
      method: 'PATCH',
      prefer: 'return=representation',
      body: updates
    });
    if (!rows?.length) throw new ApiError(404, 'Gemstone was not found.');
    return json(res, 200, { success: true, message: 'Gemstone details updated.' });
  }

  if (action === 'gemstones/delete' && method === 'POST') {
    requireAdmin(req);
    const id = requiredText(parseBody(req).id, 'Gemstone ID', 120);
    const rows = await supabase('gemstones', `id=eq.${encodeURIComponent(id)}&select=id`, {
      method: 'DELETE',
      prefer: 'return=representation'
    });
    const cloudDeleted = Array.isArray(rows) && rows.length > 0;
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

    const gems = await supabase('gemstones', `id=eq.${encodeURIComponent(gemId)}&select=*`);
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
      body: [orderRow]
    });
    const savedOrder = created?.[0] || { ...orderRow, created_at: new Date().toISOString() };

    const recipient = notificationRecipient();
    let businessEmailStatus = 'NOT_CONFIGURED';
    let customerEmailStatus = 'NOT_CONFIGURED';
    if (emailTransport() && recipient) {
      const total = `₹${Number(gem.price_inr).toLocaleString('en-IN')}`;
      const text = `Order ${id}\nGemstone: ${gem.name}\nTotal: ${total}\nName: ${buyerName}\nEmail: ${buyerEmail}\nPhone: ${buyerPhone}\nAddress: ${buyerAddress}`;
      const html = `<h2>New gemstone order ${escapeHtml(id)}</h2><p><b>${escapeHtml(gem.name)}</b> — ${escapeHtml(total)}</p><p>${escapeHtml(buyerName)}<br>${escapeHtml(buyerEmail)}<br>${escapeHtml(buyerPhone)}<br>${escapeHtml(buyerAddress)}</p>`;
      businessEmailStatus = await dispatchEmail({
        orderId: id, recipient, subject: `New Gemstone Order ${id}`, text, html,
        buyerName, buyerPhone, gemName: gem.name, total: Number(gem.price_inr)
      });
      customerEmailStatus = await dispatchEmail({
        orderId: id, recipient: buyerEmail, subject: `Order confirmation ${id}`, text, html,
        buyerName, buyerPhone, gemName: gem.name, total: Number(gem.price_inr)
      });
      await supabase('orders', `id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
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
    const order = rows[0];
    let emailStatus = 'NOT_CONFIGURED';
    if (emailTransport()) {
      emailStatus = await dispatchEmail({
        orderId,
        recipient: order.buyer_email,
        subject: `Order ${orderId} update`,
        text: `Hello ${order.buyer_name},\n\nYour gemstone order status is now: ${status}.`,
        html: `<p>Hello ${escapeHtml(order.buyer_name)},</p><p>Your gemstone order status is now: <b>${escapeHtml(status)}</b>.</p>`,
        buyerName: order.buyer_name,
        buyerPhone: order.buyer_phone,
        gemName: order.gem_name,
        total: Number(order.total_price_inr)
      });
    }
    return json(res, 200, { success: true, orderId, status, emailStatus });
  }

  if (action === 'orders/delete' && method === 'POST') {
    requireAdmin(req);
    const orderId = requiredText(parseBody(req).orderId, 'Order ID', 120);
    const rows = await supabase('orders', `id=eq.${encodeURIComponent(orderId)}&select=id`, {
      method: 'DELETE',
      prefer: 'return=representation'
    });
    if (!rows?.length) throw new ApiError(404, 'Order not found.');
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
      body: [inquiry]
    });
    const recipient = notificationRecipient();
    let emailStatus = 'NOT_CONFIGURED';
    let customerEmailStatus = 'NOT_CONFIGURED';
    if (emailTransport() && recipient) {
      const text = `New inquiry from ${inquiry.full_name}\nService: ${inquiry.service_requested}\nEmail: ${inquiry.email}\nPhone: ${inquiry.phone}\n\n${inquiry.message}`;
      const html = `<h2>New website inquiry</h2><p><b>${escapeHtml(inquiry.full_name)}</b><br>${escapeHtml(inquiry.email)}<br>${escapeHtml(inquiry.phone)}</p><p>${escapeHtml(inquiry.service_requested)}</p><p>${escapeHtml(inquiry.message).replace(/\n/g, '<br>')}</p>`;
      emailStatus = await dispatchEmail({
        recipient, subject: `Website inquiry from ${inquiry.full_name}`, text, html,
        buyerName: inquiry.full_name, buyerPhone: inquiry.phone
      });
      customerEmailStatus = await dispatchEmail({
        recipient: inquiry.email,
        subject: 'We received your inquiry',
        text: `Hello ${inquiry.full_name},\n\nThank you for contacting Shree Karthik Science of Astrology. We have received your inquiry and will respond soon.`,
        html: `<p>Hello ${escapeHtml(inquiry.full_name)},</p><p>Thank you for contacting Shree Karthik Science of Astrology. We have received your inquiry and will respond soon.</p>`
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
