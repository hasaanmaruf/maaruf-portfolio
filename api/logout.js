import { sendJson, methodNotAllowed, clearSessionCookie } from './_lib.js';

// POST /api/logout
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  clearSessionCookie(req, res);
  return sendJson(res, 200, { ok: true });
}
