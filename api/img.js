import {
  sendJson, methodNotAllowed, storageMissing, readJsonBody, hasStorage,
  requireAuth, getMediaIndex, saveMediaIndex, writeBlob, newId, IMG_PREFIX,
} from './_lib.js';

const MAX_BYTES = 6 * 1024 * 1024; // admin.js already shrinks uploads to < 4 MB
const EXT_BY_MIME = {
  'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp',
  'image/gif': '.gif', 'image/svg+xml': '.svg', 'image/avif': '.avif',
  'image/x-icon': '.ico', 'image/vnd.microsoft.icon': '.ico', 'image/bmp': '.bmp',
};

// POST /api/img { name, data }   (admin only; data is a data URL)
// → { url: '/api/img/<key>' }
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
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
