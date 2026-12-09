import {
  sendJson, methodNotAllowed, requireAuth, getMessages, saveMessages,
} from './_lib.js';

// GET    /api/messages       → { items: [...] }   (admin only)
// DELETE /api/messages/<id>  → vercel.json rewrites it to
//        /api/messages?id=<id>, handled by the DELETE branch below.
export default async function handler(req, res) {
  if (req.method === 'GET') {
    const s = await requireAuth(req, res);
    if (!s) return;
    return sendJson(res, 200, { items: await getMessages() });
  }
  if (req.method === 'DELETE') {
    const s = await requireAuth(req, res);
    if (!s) return;
    const id = String((req.query && req.query.id) || '');
    const items = await getMessages();
    const next = items.filter(m => String(m.id) !== id);
    if (next.length === items.length) return sendJson(res, 404, { error: 'Message not found.' });
    try { await saveMessages(next); } catch (e) { return sendJson(res, 500, { error: e.message || 'Could not save.' }); }
    return sendJson(res, 200, { ok: true });
  }
  return methodNotAllowed(res);
}
