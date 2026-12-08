import { sendJson, methodNotAllowed, getContent, contentHash } from './_lib.js';

// GET /api/version → { hash } of the current content.
export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res);
  const content = await getContent();
  if (!content) return sendJson(res, 500, { error: 'Content is unavailable.' });
  return sendJson(res, 200, { hash: contentHash(content) });
}
