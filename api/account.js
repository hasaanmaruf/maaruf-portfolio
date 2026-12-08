import {
  sendJson, methodNotAllowed, readJsonBody,
  requireAuth, getAccount, saveAccount, hashPassword, verifyPassword,
  clearSessionCookie,
} from './_lib.js';

// POST /api/account { current, user, pass }   (admin only)
// Changes the username and/or password (blank pass = keep current one).
// Bumps the account version, which invalidates every existing session.
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  const s = await requireAuth(req, res);
  if (!s) return;
  const body = await readJsonBody(req);
  const acct = await getAccount();
  if (!acct) return sendJson(res, 500, { error: 'Account is unavailable.' });

  if (!verifyPassword(String(body.current || ''), acct)) {
    return sendJson(res, 400, { error: 'Your current password is wrong.' });
  }
  const user = String(body.user || '').trim();
  if (!user) return sendJson(res, 400, { error: 'Please enter a username.' });
  const pass = String(body.pass || '');
  if (pass && pass.length < 8) {
    return sendJson(res, 400, { error: 'Passwords need at least 8 characters.' });
  }

  acct.user = user;
  if (pass) {
    const { salt, hash } = hashPassword(pass);
    acct.salt = salt;
    acct.hash = hash;
  }
  acct.ver = (acct.ver || 1) + 1;
  acct.updatedAt = new Date().toISOString();
  await saveAccount(acct);

  clearSessionCookie(req, res);
  return sendJson(res, 200, { ok: true });
}
