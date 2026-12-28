# Inesh Dev

Corporate website source and static assets with services, an interactive GuruLens product demo, and project information.

## Development

Use Node 24 and install with `npm ci`. Run `npm run build`, then `npm start` for the Worker preview on [localhost](http://127.0.0.1:4174/). In another terminal, run `npm test`. The preview uses a separate local database. Use only synthetic enquiries.

## Cloudflare Workers

The GitHub main pipeline builds the public site and deploys the Worker configured in `wrangler.jsonc`. Both the ASSETS and DB bindings are required. Publishing the static folder alone will break the contact and inbox routes.

See the [inbox operations guide](scripts/README.md) for owner sign-in, database setup and recovery. Keep keys, local storage and credentials out of the repository.
