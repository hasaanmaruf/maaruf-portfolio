import {
  sendJson, methodNotAllowed, storageMissing, hasStorage,
  requireAuth, ensureOriginal, getContent, saveContent, contentHash,
} from './_lib.js';

// POST /api/reset   (admin only)
// Restores the original content (the repo's content/content.json,
// snapshotted to Blob on first run). As the admin UI promises, the
// current colour theme, uploaded images and the login are kept.
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  if (!hasStorage) return storageMissing(res);
  const s = await requireAuth(req, res);
  if (!s) return;
  const original = await ensureOriginal();
  if (!original) return sendJson(res, 500, { error: 'Original content is unavailable.' });
  const restored = JSON.parse(JSON.stringify(original));
  const current = await getContent();
  if (current && current.theme) restored.theme = current.theme;
  try { await saveContent(restored); } catch (e) { return sendJson(res, 500, { error: e.message || 'Could not save.' }); }
  return sendJson(res, 200, { ok: true, hash: contentHash(restored) });
}
