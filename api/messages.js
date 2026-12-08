import { sendJson, methodNotAllowed, requireAuth, getMessages } from './_lib.js';

// GET /api/messages → { items: [...] }   (admin only)
export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res);
  const s = await requireAuth(req, res);
  if (!s) return;
  return sendJson(res, 200, { items: await getMessages() });
}
