# Inesh Dev

Corporate website source and static assets with services, an interactive GuruLens product demo, and project information.

## Development
Install with `npm ci`, build with `npm run build`, and preview with `npm start`. The server listens on `http://127.0.0.1:4174/`. Browser tests: `npm test` while the server is running. Deployable output: `site/`.

## Cloudflare Workers
Build: `npm run build`. Deploy: `npx wrangler deploy --assets ./site`. Preview: `npx wrangler preview`. The static asset directory is configured in `wrangler.jsonc`. The custom domain is configured separately in Cloudflare. No credentials belong in this repository.
