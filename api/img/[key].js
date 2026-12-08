import { getMediaIndex, readBlobBuffer, IMG_PREFIX } from '../_lib.js';

const TYPE_BY_EXT = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', ico: 'image/x-icon',
  bmp: 'image/bmp',
};

// GET /api/img/<key>   (public — serves the image bytes)
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    return res.end('Method not allowed.');
  }
  const key = String((req.query && req.query.key) || '');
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
