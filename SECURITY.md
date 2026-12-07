# Security Policy

## Reporting a vulnerability

Please report security issues privately through the repository's **Security** tab ("Report a vulnerability") instead of opening a public issue. Include the steps to reproduce and the affected version. Reports are acknowledged and handled as quickly as possible.

## How Mapventure protects data

- **Secrets stay on the server.** Database, cache and photo-service keys are read from server environment variables only. None of them use the `NEXT_PUBLIC_` prefix, and the mobile app contains no secret at all. The only value bundled into the mobile app is the public API address.
- **The database is not public.** Row Level Security is enabled on every table with no policies, and the public and signed-in roles have no privileges on the tables or the search function. Only the server, using the service role key, can read or write them. The repository contains the schema (structure only), never data.
- **Snaps stay on the device.** Photos and captions are stored in the browser or in the phone's private app storage. They are not uploaded anywhere.
- **Minimal permissions.** The mobile app asks only for foreground location and camera access, and reads a photo only when the user picks one.
- **Hardened web responses.** The web app sends security headers (frame blocking, content-type protection, referrer and permissions policies, HSTS in production), disables the image optimizer it does not use, and rate-limits and validates every API route.

## Keeping the repository safe

Never commit any of the following. `.gitignore` already blocks them, but check before pushing:

- `.env` files other than `.env.example`
- Signing keys and certificates (`*.keystore`, `*.p12`, `*.p8`, `*.pem`, `*.key`, `google-services.json`)
- Database dumps, backups or exports (`*.sql` other than `db/schema.sql`, `*.dump`, `*.sqlite`)

If a secret is ever committed, treat it as leaked: rotate the key at its provider first, then remove it from the history.

## Dependencies

Run `npm audit` in the project root and in `mobile/` before each release.
