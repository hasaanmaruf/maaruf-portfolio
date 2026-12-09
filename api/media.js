import {
  sendJson, methodNotAllowed, requireAuth,
  getMediaIndex, saveMediaIndex, deleteBlob, IMG_PREFIX,
} from './_lib.js';

// GET    /api/media          → { items: [{ key, name, size }] }   (admin only)
// DELETE /api/media/<key>    → vercel.json rewrites it to
//        /api/media?key=<key>, handled by the DELETE branch below.
export default async function handler(req, res) {
  if (req.method === 'GET') {
    const s = await requireAuth(req, res);
    if (!s) return;
    const index = await getMediaIndex();
    const items = index.map(x => ({ key: x.key, name: x.name, size: x.size }));
    return sendJson(res, 200, { items });
  }
  if (req.method === 'DELETE') {
    const s = await requireAuth(req, res);
    if (!s) return;
    const key = String((req.query && req.query.key) || '');
    if (!key || key.includes('/') || key.includes('..')) {
      return sendJson(res, 400, { error: 'Invalid image key.' });
    }
    const index = await getMediaIndex();
    const next = index.filter(x => x.key !== key);
    if (next.length === index.length) return sendJson(res, 404, { error: 'Image not found.' });
    await deleteBlob(IMG_PREFIX + key);
    try { await saveMediaIndex(next); } catch (e) { return sendJson(res, 500, { error: e.message || 'Could not save.' }); }
    return sendJson(res, 200, { ok: true });
  }
  return methodNotAllowed(res);
}
