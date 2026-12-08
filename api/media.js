import { sendJson, methodNotAllowed, requireAuth, getMediaIndex } from './_lib.js';

// GET /api/media → { items: [{ key, name, size }] }   (admin only)
export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res);
  const s = await requireAuth(req, res);
  if (!s) return;
  const index = await getMediaIndex();
  const items = index.map(x => ({ key: x.key, name: x.name, size: x.size }));
  return sendJson(res, 200, { items });
}
