import {
  sendJson, methodNotAllowed, storageMissing, readJsonBody, hasStorage,
  getMessages, saveMessages, newId,
} from './_lib.js';

// POST /api/contact { name, email, whatsapp, service, message, to?, website? }
// Public. `website` is the form's honeypot: real visitors leave it empty,
// so a filled value means a bot — pretend success and store nothing.
// Must return { stored: true } on success (main.js checks j.stored===true).
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  const body = await readJsonBody(req);

  if (body.website && String(body.website).trim()) {
    return sendJson(res, 200, { stored: true }); // honeypot tripped: silent drop
  }
  if (!hasStorage) return storageMissing(res);

  const clean = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const whatsapp = clean(body.whatsapp, 40);
  const service = clean(body.service, 200);
  const message = clean(body.message, 5000);
  const to = clean(body.to, 120);

  if (name.length < 2) return sendJson(res, 400, { error: 'Please enter your name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return sendJson(res, 400, { error: 'Please enter a valid email address.' });
  if (whatsapp && !/^\+?[\d\s\-()]{7,20}$/.test(whatsapp)) return sendJson(res, 400, { error: 'Please enter a valid WhatsApp number.' });
  if (!service) return sendJson(res, 400, { error: 'Please choose a service.' });
  if (message.length < 10) return sendJson(res, 400, { error: 'Please write at least 10 characters.' });

  const item = { id: newId(), name, email, whatsapp, service, message, at: new Date().toISOString() };
  if (to) item.to = to;

  const items = await getMessages();
  items.unshift(item);
  await saveMessages(items.slice(0, 500));
  return sendJson(res, 200, { stored: true });
}
