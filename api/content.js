import {
  sendJson, methodNotAllowed, storageMissing, readJsonBody, hasStorage,
  getContent, saveContent, contentHash, ensureOriginal, requireAuth,
} from './_lib.js';

// GET  /api/content → { content, hash }   (public)
// PUT  /api/content { content }           (admin only)
export default async function handler(req, res) {
  if (req.method === 'GET') {
    const content = await getContent();
    if (!content) return sendJson(res, 500, { error: 'Content is unavailable.' });
    if (hasStorage) { try { await ensureOriginal(); } catch { /* snapshot retried later */ } }
    return sendJson(res, 200, { content, hash: contentHash(content) });
  }
  if (req.method === 'PUT') {
    if (!hasStorage) return storageMissing(res);
    const s = await requireAuth(req, res);
    if (!s) return;
    const body = await readJsonBody(req);
    const content = body && body.content;
    if (!content || typeof content !== 'object' || Array.isArray(content)) {
      return sendJson(res, 400, { error: 'Invalid content.' });
    }
    await ensureOriginal();
    try { await saveContent(content); } catch (e) { return sendJson(res, 500, { error: e.message || 'Could not save.' }); }
    return sendJson(res, 200, { ok: true, hash: contentHash(content) });
  }
  return methodNotAllowed(res);
}
