import {
  sendJson, methodNotAllowed, storageMissing, readJsonBody, hasStorage,
  requireAuth, getMediaIndex, saveMediaIndex, writeBlob, readBlobBuffer,
  newId, IMG_PREFIX,
} from './_lib.js';

const MAX_BYTES = 6 * 1024 * 1024; // admin.js already shrinks uploads to < 4 MB
const EXT_BY_MIME = {
  'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp',
  'image/gif': '.gif', 'image/svg+xml': '.svg', 'image/avif': '.avif',
  'image/x-icon': '.ico', 'image/vnd.microsoft.icon': '.ico', 'image/bmp': '.bmp',
};
const TYPE_BY_EXT = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', ico: 'image/x-icon',
  bmp: 'image/bmp',
};

// POST   /api/img { name, data }   → uploadImage below
// GET    /api/img/<key>            → vercel.json rewrites it to
//        /api/img?key=<key>, handled by serveImage below.
export default async function handler(req, res) {
  if (req.method === 'POST') return uploadImage(req, res);
  if (req.method === 'GET' || req.method === 'HEAD') {
    const key = String((req.query && req.query.key) || '');
    if (key) return serveImage(req, res, key);
  }
  return methodNotAllowed(res);
}

// POST /api/img { name, data }   (admin only; data is a data URL)
// → { url: '/api/img/<key>' }
async function uploadImage(req, res) {
  if (!hasStorage) return storageMissing(res);
  const s = await requireAuth(req, res);
  if (!s) return;

  const body = await readJsonBody(req);
  const name = String(body.name || 'image').slice(0, 120);
  const data = String(body.data || '');
  const m = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(data);
  if (!m || !m[2]) return sendJson(res, 400, { error: 'Invalid image data.' });
  const mime = (m[1] || '').toLowerCase();
  if (!mime.startsWith('image/')) return sendJson(res, 400, { error: 'That file is not an image.' });

  const buffer = Buffer.from(m[3], 'base64');
  if (!buffer.length) return sendJson(res, 400, { error: 'Invalid image data.' });
  if (buffer.length > MAX_BYTES) return sendJson(res, 413, { error: 'That image is too large.' });

  let ext = EXT_BY_MIME[mime] || '';
  if (!ext) {
    const fromName = /\.([a-z0-9]{2,5})$/i.exec(name);
    if (fromName) ext = '.' + fromName[1].toLowerCase();
  }
  const key = newId() + ext;
  await writeBlob(IMG_PREFIX + key, buffer, mime);

  const index = await getMediaIndex();
  index.unshift({ key, name, size: buffer.length, type: mime, at: new Date().toISOString() });
  await saveMediaIndex(index);

  return sendJson(res, 200, { url: '/api/img/' + key });
}

// GET /api/img/<key>   (public — serves the image bytes)
async function serveImage(req, res, key) {
  if (!key || key.includes('/') || key.includes('..')) {
    res.statusCode = 400;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    return res.end('Invalid image key.');
  }
  const found = await readBlobBuffer(IMG_PREFIX + key);
  if (!found) {
    res.statusCode = 404;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    return res.end('Not found.');
  }
  let type = found.contentType;
  if (!type || type === 'application/octet-stream') {
    const index = await getMediaIndex();
    const entry = index.find(x => x.key === key);
    const ext = (key.split('.').pop() || '').toLowerCase();
    type = (entry && entry.type) || TYPE_BY_EXT[ext] || 'application/octet-stream';
  }
  res.statusCode = 200;
  res.setHeader('content-type', type);
  res.setHeader('content-length', String(found.buffer.length));
  res.setHeader('cache-control', 'public, max-age=31536000, immutable');
  if (req.method === 'HEAD') return res.end();
  return res.end(found.buffer);
}
