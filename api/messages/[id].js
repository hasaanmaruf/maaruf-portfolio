import {
  sendJson, methodNotAllowed, requireAuth, getMessages, saveMessages,
} from '../_lib.js';

// DELETE /api/messages/<id>   (admin only)
export default async function handler(req, res) {
  if (req.method !== 'DELETE') return methodNotAllowed(res);
  const s = await requireAuth(req, res);
  if (!s) return;
  const id = String((req.query && req.query.id) || '');
  const items = await getMessages();
  const next = items.filter(m => String(m.id) !== id);
  if (next.length === items.length) return sendJson(res, 404, { error: 'Message not found.' });
  await saveMessages(next);
  return sendJson(res, 200, { ok: true });
}
