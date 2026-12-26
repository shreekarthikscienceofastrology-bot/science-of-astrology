const fsSync = require('node:fs');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const apiHandler = require('./api/index.js');

const ROOT = __dirname;
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.sql': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};
const PAGE_ROUTES = {
  '/': 'index.html',
  '/about': 'about.html',
  '/contact': 'contact.html',
  '/gemstones': 'gemstones.html',
  '/services': 'services.html',
  '/updates': 'admin.html'
};

try {
  const envFile = fsSync.readFileSync(path.join(ROOT, '.env.local'), 'utf8').replace(/^\uFEFF/, '');
  for (const rawLine of envFile.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const assignment = line.replace(/^export\s+/, '');
    const separator = assignment.indexOf('=');
    if (separator < 1) continue;
    const name = assignment.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || process.env[name] !== undefined) continue;
    let value = assignment.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }
    process.env[name] = value;
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

async function readJsonBody(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) {
      const error = new Error('Request body is too large.');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  if (!length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.statusCode = 400;
    throw error;
  }
}

function isSafeStaticPath(filePath) {
  const relativePath = path.relative(ROOT, filePath);
  if (!relativePath || relativePath.startsWith('..') || path.isAbsolute(relativePath)) return false;
  const parts = relativePath.split(path.sep);
  if (parts.some(part => part.startsWith('.') || ['api', 'node_modules', 'test'].includes(part.toLowerCase()))) {
    return false;
  }
  return Boolean(MIME_TYPES[path.extname(filePath).toLowerCase()]);
}

async function serveStatic(req, res, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400).end('Invalid URL path.');
    return;
  }
  const relativePath = PAGE_ROUTES[decodedPath] || decodedPath.replace(/^[/\\]+/, '');
  const filePath = path.resolve(ROOT, relativePath);
  if (!isSafeStaticPath(filePath)) {
    res.writeHead(404).end('Not found.');
    return;
  }
  try {
    const contents = await fs.readFile(filePath);
    res.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Length': contents.length,
      'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()]
    });
    res.end(req.method === 'HEAD' ? undefined : contents);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') {
      res.writeHead(404).end('Not found.');
      return;
    }
    console.error('Could not serve a local website file:', error.message);
    res.writeHead(500).end('Could not serve this page.');
  }
}

const server = http.createServer(async (req, res) => {
  let requestUrl;
  try {
    requestUrl = new URL(req.url, 'http://localhost');
  } catch {
    res.writeHead(400).end('Invalid request URL.');
    return;
  }

  if (requestUrl.pathname.startsWith('/api/')) {
    if (!['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'OPTIONS'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD, POST, PATCH, DELETE, OPTIONS' }).end();
      return;
    }
    if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
      try {
        req.body = await readJsonBody(req);
      } catch (error) {
        res.writeHead(error.statusCode || 400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: error.message }));
        return;
      }
    }
    await apiHandler(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  await serveStatic(req, res, requestUrl.pathname);
});

server.listen(Number(process.env.PORT) || 3000, () => {
  console.log(`Local website server ready at http://localhost:${server.address().port}`);
  void apiHandler.warmAdminCredentialCache()
    .then(() => apiHandler.warmAdminDashboardCache());
});

server.on('error', error => {
  console.error('Local website server failed:', error.message);
  process.exitCode = 1;
});
