// Shared helpers for the portfolio admin API.
// Storage: Vercel Blob. Reads resolve a blob's URL with head() and fetch
// it (@vercel/blob v1.x has no server-side `get` export); writes use put().
// Auth: a single admin account in Blob; sessions are HMAC-signed cookies.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import crypto from 'node:crypto';
import { put, head, del } from '@vercel/blob';

const TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';
export const hasStorage = !!TOKEN;

const PATHS = {
  content: 'content.json',
  original: 'original-content.json',
  account: 'account.json',
  messages: 'messages.json',
  media: 'media.json',
};
export const IMG_PREFIX = 'img/';
const COOKIE_NAME = 'hm_admin';
const SESSION_DAYS = 30;

/* ---------------- HTTP helpers ---------------- */

export function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(obj));
}

export function methodNotAllowed(res) {
  sendJson(res, 405, { error: 'Method not allowed.' });
}

export function storageMissing(res) {
  sendJson(res, 503, { error: 'Storage is not connected yet. Add a Vercel Blob store (BLOB_READ_WRITE_TOKEN) to enable this.' });
}

// Works whether or not the runtime pre-parsed the body.
export async function readJsonBody(req) {
  const b = req.body;
  if (b !== undefined && b !== null) {
    if (typeof b === 'object' && !Buffer.isBuffer(b)) return b;
    const s = Buffer.isBuffer(b) ? b.toString('utf8') : String(b);
    if (s.trim()) { try { return JSON.parse(s); } catch { return {}; } }
    return {};
  }
  const chunks = [];
  let size = 0;
  try {
    for await (const ch of req) {
      size += ch.length;
      if (size > 12 * 1024 * 1024) break;
      chunks.push(ch);
    }
  } catch { /* stream already consumed etc. */ }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
}

/* ---------------- Blob primitives ---------------- */

async function writeBlob(pathname, body, contentType) {
  await put(pathname, body, {
    access: 'public',
    token: TOKEN,
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
    contentType,
  });
}

async function readBlobBuffer(pathname) {
  if (!TOKEN) return null;
  // @vercel/blob v1.x exports no `get` — resolve the blob's URL with
  // head() (which throws when the blob does not exist) and fetch it.
  // The store is public-access, so the URL is directly fetchable; the
  // Authorization header is sent first in case that ever changes.
  try {
    const meta = await head(pathname, { token: TOKEN });
    if (!meta) return null;
    const url = meta.downloadUrl || meta.url;
    if (!url) return null;
    // The public blob URL is CDN-cached, so a plain fetch can return the
    // previous version for a while after an overwrite. Cache-bust every
    // read so a read-after-write sees the latest bytes.
    const bust = (url.includes('?') ? '&' : '?') + 'v=' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    let resp = await fetch(url + bust, { cache: 'no-store', headers: { authorization: 'Bearer ' + TOKEN } });
    if (!resp.ok) resp = await fetch(url + bust, { cache: 'no-store' });
    if (!resp.ok) return null;
    return {
      buffer: Buffer.from(await resp.arrayBuffer()),
      contentType: meta.contentType || resp.headers.get('content-type') || '',
    };
  } catch { return null; }
}

async function readJsonBlob(pathname, fallback) {
  const r = await readBlobBuffer(pathname);
  if (!r) return fallback;
  try { return JSON.parse(r.buffer.toString('utf8')); } catch { return fallback; }
}

async function writeJsonBlob(pathname, value) {
  const body = JSON.stringify(value);
  // Write, then read back (cache-busted) and only report success once
  // the stored bytes match what was written. Blob reads can lag behind
  // an overwrite; without this check a save could claim success while a
  // later read still serves the old copy — which is how a deleted item
  // once "came back" in the admin. Retries the write if the read-back
  // does not match, and throws after the last attempt so the caller can
  // surface an honest error instead of a false "Saved".
  for (let attempt = 0; attempt < 5; attempt++) {
    await writeBlob(pathname, body, 'application/json');
    await new Promise(r => setTimeout(r, 300 * (attempt + 1)));
    const back = await readBlobBuffer(pathname);
    if (back && back.buffer.toString('utf8') === body) return;
  }
  throw new Error('Storage did not confirm the save. Please try again.');
}

export async function deleteBlob(pathname) {
  if (!TOKEN) return;
  try { await del(pathname, { token: TOKEN }); } catch { /* already gone */ }
}

/* ---------------- Content ---------------- */

let _seed = undefined;
export function seedContent() {
  if (_seed !== undefined) return _seed;
  try {
    const req = createRequire(import.meta.url);
    _seed = req('../content/content.json');
  } catch {
    try {
      _seed = JSON.parse(readFileSync(join(process.cwd(), 'content/content.json'), 'utf8'));
    } catch { _seed = null; }
  }
  return _seed;
}

export async function getContent() {
  const c = await readJsonBlob(PATHS.content, null);
  if (c && typeof c === 'object') return c;
  return seedContent();
}

export async function saveContent(content) {
  await writeJsonBlob(PATHS.content, content);
}

// One canonical hash used by both /api/version and /api/content.
export function contentHash(content) {
  return crypto.createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0, 32);
}

// Snapshot the repo's original content.json the first time we run,
// so /api/reset can always restore it.
export async function ensureOriginal() {
  const existing = await readJsonBlob(PATHS.original, null);
  if (existing && typeof existing === 'object') return existing;
  const seed = seedContent();
  if (seed && TOKEN) { try { await writeJsonBlob(PATHS.original, seed); } catch { /* retry next time */ } }
  return seed;
}

/* ---------------- Account & sessions ---------------- */

export function hashPassword(pass, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pass), Buffer.from(salt, 'hex'), 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(pass, acct) {
  if (!acct || !acct.salt || !acct.hash) return false;
  const { hash } = hashPassword(pass, acct.salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(acct.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function getAccount() {
  const a = await readJsonBlob(PATHS.account, null);
  return a && typeof a === 'object' && a.user ? a : null;
}

export async function saveAccount(acct) {
  await writeJsonBlob(PATHS.account, acct);
}

function sessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  // Fallback so sessions still work if only the Blob token is configured.
  return crypto.createHash('sha256').update('hm-session:' + TOKEN).digest('hex');
}

export function signSession(user, ver) {
  const payload = Buffer.from(JSON.stringify({
    u: user, v: ver || 1, exp: Date.now() + SESSION_DAYS * 24 * 3600 * 1000,
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}

function parseCookies(req) {
  const out = {};
  const raw = (req.headers && req.headers.cookie) || '';
  raw.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function isHttps(req) {
  const p = (req.headers && (req.headers['x-forwarded-proto'] || '')) + '';
  return p.split(',')[0].trim() === 'https';
}

export function setSessionCookie(req, res, value) {
  res.setHeader('set-cookie',
    COOKIE_NAME + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + (SESSION_DAYS * 24 * 3600) +
    (isHttps(req) ? '; Secure' : ''));
}

export function clearSessionCookie(req, res) {
  res.setHeader('set-cookie',
    COOKIE_NAME + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' + (isHttps(req) ? '; Secure' : ''));
}

// Returns { user } or null. A session is only valid while it matches the
// current account (username + account version), so changing the account
// details signs out every existing session.
export async function getSession(req) {
  const raw = parseCookies(req)[COOKIE_NAME];
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  if (dot < 1) return null;
  const payload = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expect = crypto.createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let data;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { return null; }
  if (!data || !data.u || !data.exp || data.exp < Date.now()) return null;
  const acct = await getAccount();
  if (!acct || acct.user !== data.u || (acct.ver || 1) !== (data.v || 1)) return null;
  return { user: data.u };
}

// Sends 401 (or 403) and returns null when not signed in.
export async function requireAuth(req, res) {
  const s = await getSession(req);
  if (!s) { sendJson(res, 401, { error: 'Please sign in.' }); return null; }
  if (req.method !== 'GET') {
    const origin = req.headers && req.headers.origin;
    if (origin) {
      try {
        if (new URL(origin).host !== req.headers.host) {
          sendJson(res, 403, { error: 'Cross-site request rejected.' });
          return null;
        }
      } catch { /* unparseable origin: let it through */ }
    }
  }
  return s;
}

/* ---------------- Messages & media index ---------------- */

export async function getMessages() {
  const m = await readJsonBlob(PATHS.messages, null);
  return Array.isArray(m) ? m : [];
}

export async function saveMessages(items) {
  await writeJsonBlob(PATHS.messages, items);
}

export async function getMediaIndex() {
  const m = await readJsonBlob(PATHS.media, null);
  return Array.isArray(m) ? m : [];
}

export async function saveMediaIndex(items) {
  await writeJsonBlob(PATHS.media, items);
}

export function newId() {
  return Date.now().toString(36) + '-' + crypto.randomBytes(6).toString('hex');
}

export { readBlobBuffer, writeBlob, PATHS };
