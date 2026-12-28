# Inesh Dev inbox operations

Production runs at [ineshdev.us/admin/](https://ineshdev.us/admin/). Only the Windows account used to provision the owner can unlock this machine's copy of the sign-in key. Anyone with a copy of that key could sign in. Keep it private.

## Sign in

1. On the original Windows profile, open the production admin link above. Verify the exact HTTPS domain.
2. In PowerShell from the project root run `.\scripts\Open-Inbox.ps1`. This replaces the current clipboard contents and asks Windows to exclude the key from clipboard history and sync.
3. Paste into **Sign-in key** and select **Sign in**. Leave the helper open until it clears the unchanged clipboard after 60 seconds. Sign out after use. Sessions expire after eight hours.

The encrypted file lives at `%LOCALAPPDATA%\IneshDev\Inbox\owner-v1.xml` outside the project. Production D1 stores a verifier of the random 256-bit key and digests of session tokens. No public signup, emailed links or recovery form exist.

## Operations

D1 is dedicated to Inesh Dev. `schema.sql` defines the tables. The trusted initial operator runs `.\scripts\Provision-Inbox.ps1` once. It checks the Worker target and refuses to replace an existing owner. Deploy only from the corporate GitHub main pipeline, with the DB and ASSETS bindings in `wrangler.jsonc`. The site directory alone cannot process enquiries.

To revoke all sessions, use the Cloudflare D1 console for **ineshdev-enquiries** to execute `DELETE FROM sessions`. For a lost or exposed owner key, first revoke the owner and sessions in that database using `DELETE FROM owner WHERE id=1` then `DELETE FROM sessions`. Move any existing encrypted key out of the named path on the trusted machine before provisioning a new owner. The site declines submissions while there is no owner. Do not place a raw key in SQL, Git, chat, tickets, shell arguments or environment configuration.

Enquiries remain in the inbox until the owner deletes them. Review old messages and remove records when no longer needed, including deletion requests. Backups follow the host's retention cycle. The inbox does not send mail. Public enquiries and sign-in attempts are limited by short-lived pseudonymous network buckets. Keep logs free of request bodies.

## Local verification

Use Node 24, `npm ci`, `npm run build` and `npm start`. This launches Wrangler with local storage in `.wrangler/preview` on `127.0.0.1:4174`. Only use synthetic data here. The random local test key in `.wrangler/local.key` is unrelated to the production key. Keep the entire `.wrangler` directory private and ignored.

With the same local preview running, use `npm test` in another terminal. Set `CHROMIUM_PATH` to a Chromium executable when Playwright has no cached browser. Tests include mobile and keyboard navigation, accessibility scans, map alignment and an isolated synthetic form-to-inbox check. The inbox test resets the local throttle counters and expires only its own session. Never run it against production.
