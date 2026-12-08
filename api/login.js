import {
  sendJson, methodNotAllowed, storageMissing, readJsonBody, hasStorage,
  getAccount, saveAccount, hashPassword, verifyPassword,
  signSession, setSessionCookie,
} from './_lib.js';

// POST /api/login { user, pass }
// Bootstrap: if no admin account exists yet, the first login with a
// password of 8+ characters CREATES the account and signs in.
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  if (!hasStorage) return storageMissing(res);
  const body = await readJsonBody(req);
  const user = String(body.user || '').trim();
  const pass = String(body.pass || '');
  if (!user) return sendJson(res, 400, { error: 'Please enter a username.' });

  let acct = await getAccount();
  if (!acct) {
    if (pass.length < 8) {
      return sendJson(res, 400, {
        error: 'No admin account exists yet. Choose a password of at least 8 characters to claim this panel.',
      });
    }
    const { salt, hash } = hashPassword(pass);
    acct = { user, salt, hash, ver: 1, createdAt: new Date().toISOString() };
    await saveAccount(acct);
    setSessionCookie(req, res, signSession(acct.user, acct.ver));
    return sendJson(res, 200, { ok: true, user: acct.user, created: true });
  }

  if (user !== acct.user || !verifyPassword(pass, acct)) {
    return sendJson(res, 401, { error: 'Wrong username or password.' });
  }
  setSessionCookie(req, res, signSession(acct.user, acct.ver));
  return sendJson(res, 200, { ok: true, user: acct.user });
}
