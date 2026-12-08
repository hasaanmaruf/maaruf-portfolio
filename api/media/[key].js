import {
  sendJson, methodNotAllowed, requireAuth,
  getMediaIndex, saveMediaIndex, deleteBlob, IMG_PREFIX,
} from '../_lib.js';

// DELETE /api/media/<key>   (admin only)
export default async function handler(req, res) {
  if (req.method !== 'DELETE') return methodNotAllowed(res);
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
  await saveMediaIndex(next);
  return sendJson(res, 200, { ok: true });
}
