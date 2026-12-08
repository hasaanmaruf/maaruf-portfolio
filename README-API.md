# Admin API for the portfolio site

Backend for the admin panel (`/admin/`), implemented as Vercel serverless
functions in `api/`. All state lives in a **Vercel Blob** store and is
only ever read back by these functions (reads resolve a blob's URL with
the SDK's `head()` and `fetch` it — `@vercel/blob` v1.x has no
server-side `get` export; writes use `put()`). The static pages keep
working without the API: `main.js` falls back to `content/content.json`
when `/api/version` is unavailable.

There are **11 serverless functions** (the Hobby plan allows 12).
The three dynamic routes (`/api/messages/<id>`, `/api/media/<key>`,
`/api/img/<key>`) have no files of their own: `vercel.json` rewrites
them to their parent handlers with the id/key as a query parameter —
`/api/messages?id=<id>`, `/api/media?key=<key>`, `/api/img?key=<key>` —
so the public URLs and behaviour are unchanged.

## Setup (once, in the Vercel project)

1. **Storage → create a Blob store** and connect it to this project.
   That sets `BLOB_READ_WRITE_TOKEN` automatically.
2. **Environment variables:**
   - `BLOB_READ_WRITE_TOKEN` — set by the Blob store (required).
   - `SESSION_SECRET` — any long random string; signs the admin session
     cookie. Recommended. If it is missing, the cookie is signed with a
     key derived from the Blob token instead, which also works.
3. Redeploy. Vercel installs `@vercel/blob` from `package.json`.

## Claiming the admin panel (bootstrap)

There is no default password. If no account exists in Blob yet, the
**first** `POST /api/login` with a username and a password of at least
8 characters **creates** the admin account with those credentials and
signs in. After that, login verifies against the stored account.
Passwords are stored as scrypt hashes (`account.json` in Blob).

Sessions are HMAC-SHA256-signed, httpOnly cookies (30 days). Changing
the username/password via `/api/account` bumps the account version,
which invalidates all existing sessions.

## Endpoints

| Method & path | Auth | Purpose |
|---|---|---|
| `POST /api/login` `{user, pass}` | — | Sign in (or claim the panel on first use). Sets the session cookie. |
| `GET /api/me` | cookie | `{user}` when signed in, else `401`. |
| `POST /api/logout` | — | Clears the session cookie. |
| `GET /api/version` | — | `{hash}` of the current content. |
| `GET /api/content` | — | `{content, hash}` — public read used by the site. |
| `PUT /api/content` `{content}` | ✔ | Saves the site content. Returns `{ok, hash}`. |
| `POST /api/contact` `{name, email, whatsapp, service, message, to?, website?}` | — | Contact form. Returns `{stored: true}`. `website` is a honeypot: if filled, the message is silently dropped but still returns `stored: true`. `to` is set on team-member pages. |
| `GET /api/messages` | ✔ | `{items: [{id, name, email, whatsapp, service, message, at, to?}]}` (newest first, max 500 kept). |
| `DELETE /api/messages/<id>` | ✔ | Deletes one message. (Served by `api/messages.js` via a `vercel.json` rewrite to `/api/messages?id=<id>`.) |
| `POST /api/img` `{name, data}` | ✔ | Uploads an image (`data` = data URL, images only, ≤ 6 MB decoded). Returns `{url: "/api/img/<key>"}`. |
| `GET /api/img/<key>` | — | Serves the image bytes with its content type (long-lived cache headers; keys are unique per upload). (Served by `api/img.js` via a rewrite to `/api/img?key=<key>`.) |
| `GET /api/media` | ✔ | `{items: [{key, name, size}]}` — the image library. |
| `DELETE /api/media/<key>` | ✔ | Deletes an image and its library entry. (Served by `api/media.js` via a rewrite to `/api/media?key=<key>`.) |
| `POST /api/reset` | ✔ | Restores the original content. The repo's `content/content.json` is snapshotted to Blob (`original-content.json`) on first run and used as the reset source. As the admin UI promises, the current colour theme, uploaded images and the login are kept — only the text and lists go back to the snapshot. |
| `POST /api/account` `{current, user, pass}` | ✔ | Changes username and/or password (blank `pass` keeps the password; min 8 chars otherwise). Signs out everywhere. |

All admin endpoints return `401 {error}` JSON when signed out, which is
what `admin.js` expects (it drops back to the sign-in screen).

## Blob objects

| Pathname | Contents |
|---|---|
| `content.json` | Current site content (falls back to the repo's `content/content.json` until first saved). |
| `original-content.json` | Reset snapshot of the repo's original content. |
| `account.json` | `{user, salt, hash, ver}` — scrypt password hash. |
| `messages.json` | Contact-form inbox (array, newest first). |
| `media.json` | Image library index `[{key, name, size, type, at}]`. |
| `img/<key>` | Uploaded image bytes. |

## Notes / limits

- **Function count:** 11 route files in `api/` (`_lib.js` is a shared
  module, not a route) — inside the Hobby plan's 12-function limit.
  Do not re-add per-parameter route files (`api/messages/[id].js` etc.);
  extend the parent handlers and the `vercel.json` rewrites instead.
- **Blob reads** use `head()` + `fetch` throughout. Do not import `get`
  from `@vercel/blob`: v1.x does not export it, and the bad import
  crashes every function at load time. The only SDK imports in the
  codebase are `put`, `head` and `del` (in `api/_lib.js`).
- `/api/version` and `/api/content` compute the content hash the same
  way (`sha256(JSON.stringify(content))`, first 32 hex chars), so
  `main.js` only re-renders when the content actually changed.
- Message/media lists are read-modify-write JSON files — fine for a
  personal site's traffic; two saves in the same instant could race.
- Vercel's request-body limit (~4.5 MB) applies to uploads; the admin
  panel already shrinks images to under 4 MB before sending.
- Authenticated non-GET requests with an `Origin` header from a
  different host are rejected (basic CSRF guard); the admin panel is
  same-origin, so it is unaffected.

