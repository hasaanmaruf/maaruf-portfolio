import { sendJson, methodNotAllowed, getSession } from './_lib.js';

// GET /api/me → { user } when signed in, else 401.
export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res);
  const s = await getSession(req);
  if (!s) return sendJson(res, 401, { error: 'Not signed in.' });
  return sendJson(res, 200, { user: s.user });
}
