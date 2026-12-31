# Tilzo Labs product studio

The React editor, private export builder and Express API ship together. Use Node 22.13 or newer for the SQLite test fixture.

## Run locally

From the repository root, install both packages.

```sh
npm ci --prefix Backend
npm ci --prefix Frontend
npm run build --prefix Frontend
npm test --prefix Backend
```

In separate terminals run the API and the Vite editor.

```sh
cd Backend
node --env-file-if-exists=.env server.js
```

```sh
cd Frontend
npm run dev
```

Open http://localhost:5173/#can and choose Artwork. Development uses http://localhost:3000/api by default.

## Connect Cloudflare D1

The Express API connects directly to Cloudflare's D1 REST API. This works from localhost and a Node API host. The static frontend Worker and a separate Worker with a DB binding cannot supply credentials to this process.

1. In Cloudflare, open D1 and select the database (for example, tilzolabs). Copy its database UUID and the owning Cloudflare account ID.
2. Create a custom [API token](https://dash.cloudflare.com/profile/api-tokens) scoped to this account with D1 write access. Keep it in the Express environment only. Never use a VITE_ variable for credentials.
3. Add these settings to the existing Backend/.env alongside the Google settings. Keep your current JWT_SECRET.

```dotenv
CLOUDFLARE_ACCOUNT_ID=your_account_id
D1_DATABASE_ID=your_database_uuid
CLOUDFLARE_API_TOKEN=your_private_token
```

4. Restart the API with `npm start --prefix Backend` from the repository root. Startup runs Backend/src/bd_config/schema.sql to create missing tilzo_users, tilzo_tickets, tilzo_projects and tilzo_presets tables. Initial failures retry with backoff. Open http://localhost:3000/api/health and check for `"database":"D1"` and `"dbConnected":true`.
5. Sign in and run `SELECT count(*) FROM tilzo_users` in the D1 console. Localhost writes to the configured remote database. Use a separate development database for test accounts. Tests use isolated SQLite and mocked HTTP under Node with no live Cloudflare credentials.

Existing MongoDB accounts, paid entitlements, projects and presets are not imported. If you have live users, migrate their records and verify billing links before switching production traffic. D1 does not fall back to temporary accounts during an outage.

## Login sessions

Email and Google sessions expire seven days after sign-in. Reloading the site does not extend the deadline. Set the same stable `JWT_SECRET` on every server and across deployments. Changing this value invalidates issued sessions. Local development without a configured secret creates a private, Git-ignored `Backend/.env.session-key` file. Keep it out of deployments. D1 stores accounts across restarts.

## Create an account with email

**Local test without a domain.** Set `APP_URL=http://localhost:5173`, `RESEND_API_KEY` and `EMAIL_FROM=onboarding@resend.dev` in `Backend/.env`. Restart the API. Sign up with the exact address associated with the Resend account. The test sender only delivers there. If that address already uses Google sign-in, use a separate development D1 database or a verified sending domain and a fresh email. The API logs a safe diagnostic code on failed sends. Do not post keys, email links or full environment files.

**Production setup**

1. Verify a sending domain in [Resend](https://resend.com/domains). Create a sending API key scoped to that domain. Keep click tracking disabled for verification emails.
2. Configure the Express server with `RESEND_API_KEY`, `EMAIL_FROM` (for example `Tilzo Labs <accounts@your-domain.com>`) and `APP_URL` (the exact frontend origin, such as `http://localhost:5173` in development or your production HTTPS URL). Keep secrets out of Vite and Git. Use the D1 settings and session secret above.
3. Restart the API to create `tilzo_pending_accounts` automatically. Deploy the updated frontend and backend together. Choose **Sign in → Create account** and enter a full name, email and password. Registration sends a link through Resend. Existing accounts and Google sign-in continue to work independently of email delivery.
4. Open **Verify email and sign in** in the signup browser. A different browser requires the signup password. Each link expires after 30 minutes. A resend is available after one minute and replaces the old link. A pending signup cannot sign in or access account data. Only a successful verification creates a user and starts a seven-day session. Expired pending rows are cleared on subsequent registrations.

## Continue with Google

1. Put private settings in `Backend/.env` (see `Backend/.env.example`). The API also reads a repository-root `.env`. Existing process variables take precedence. Set the three D1 settings above, and set a stable random `JWT_SECRET`.
2. Use a Google OAuth **Web application** client. Register `http://localhost:3000/auth/google/callback` as an authorized redirect URI. Set `CLIENT_ID`, `CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` on the server. Use `APP_URL=http://localhost:5173` for the editor. Passport handles the Google redirect and callback with online access and the openid, email and profile scopes. Only CLIENT_ID, CLIENT_SECRET and GOOGLE_CALLBACK_URL are needed for Google. No Google refresh token or email credentials are used. The app keeps its existing JWT session.
3. Restart the API. Check that `http://localhost:3000/api/health` reports `dbConnected: true`. Choose **Sign in → Continue with Google**. Google returns in the same tab to the selected template. The tab exchanges a single-use ticket for the app session. The ticket expires after 90 seconds. The first login creates a row in `tilzo_users` on D1. Repeat logins update the profile by Google ID. Existing password accounts keep their original sign-in method.
4. For production, route both `/api` and `/auth/google` (including the callback) to the API. Set the HTTPS callback in Google and on the server. Set APP_URL to the exact editor origin. With a separate API host use its origin for both the callback and VITE_API_URL ending in /api. Use the exact same frontend origin throughout sign-in, including the port. For example, open http://localhost:5173 instead of 127.0.0.1 when APP_URL uses localhost.

## Customize and export

- Product launch pages support a single static GLB or glTF 2.0 file up to 15 MB. Embed textures and buffers. Use uncompressed meshes, no external files, Draco or KTX decoders. For best results use a UV-mapped mesh and name its materials.
- Upload an optional JPG or PNG up to 4 MB and 16 megapixels, select the material, and add a header logo. The built-in cans support editable flavour and volume. Adjust width, height, depth, orientation and motion under Artwork.
- Choose Guided to scroll through three features, Explorer for clickable feature tabs or Specifications for an accordion with changing camera angles. Product-specific mechanisms use the built-in geometry. A replacement model keeps the camera choreography and inspection controls.
- Files stay in IndexedDB for this browser. Export before clearing site data. Signed-in users can save and restore named snapshots of settings in the Export dialog. Restoring a snapshot keeps local files. Avoid putting private credentials in any exported fields.
- Set Action URL before publishing. For product launches this links the final action and footer to a store or contact page. In scene templates supply navigation links in menu order. Exported forms submit named fields and an intent to your own HTTPS or same-origin POST endpoint. Set password reset and provider URLs separately. Preview forms do not submit. Identity services and store fulfillment belong to the site operator.
- Prompts and settings JSON are free. Ten marked templates include free HTML. Pro unlocks all HTML and React/Vite or Next.js source ZIPs. Unzip the project, edit config.json and source, then run npm install and npm run dev. Use npm run build for deployment. HTML includes uploaded assets. Some templates reference external photos, fonts or videos. Use WebGL 2 for 3D.
- The API controls access to generated downloads. Rendered browser previews and repository source are still visible. Review licensing of fonts, demo assets and third-party content before redistribution. Replace example contact addresses and product claims.

## Deploy

Build Frontend from the repository root using npm run build --prefix Frontend. This also generates Backend/private-exports. Deploy Frontend/dist to the web host and Backend including the generated private-exports folder to the API host. Never serve the private folder as static files. Rebuild before deploying either side. Use a reverse proxy for /api or set VITE_API_URL to the absolute API URL ending in /api at frontend build time. Set NODE_ENV=production, the three D1 settings, JWT_SECRET and APP_URL to the exact frontend origin in the backend environment. Keep the secret stable across replicas. Run node server.js in Backend.

### Cloudflare Workers static frontend

Connect the frontend Worker to this repository with root directory `/`, no separate build command, and deploy command `npx wrangler deploy`. The root `wrangler.jsonc` installs the frontend dependencies, runs Vite and publishes only `Frontend/dist`. Its name must match the frontend Worker. If you renamed the Worker, update the name before deploying.

Set `VITE_API_URL` in the frontend build environment to the deployed API URL ending in `/api` when using a separate API. Keep secrets on the backend. This configuration only deploys the website. It does not deploy the Express API, upload private exports or modify the D1 Worker.

Verify from a clean checkout with `npx wrangler deploy --dry-run`. After deployment, the page source should load a hashed `/assets/*.js` module. Requests to `/src/main.jsx` should no longer appear.

## Lifetime checkout and storefront

1. In Dodo Payments test mode, create a fixed one-time USD 5 product. Disable discounts, adaptive pricing, purchasing power parity and variable amounts. Set `APP_URL` to the frontend origin and configure `DODO_PAYMENTS_ENVIRONMENT=test_mode`, `DODO_PAYMENTS_API_KEY`, `DODO_PAYMENTS_WEBHOOK_KEY` and `DODO_LIFETIME_PRODUCT_ID` on the Express server only.
2. In Dodo Payments, register the public HTTPS API endpoint `/api/billing/webhook` for `payment.succeeded`, `refund.succeeded`, `dispute.opened` and `dispute.lost`. Use the endpoint's signing key. For local testing, forward the raw request and headers through an HTTPS tunnel to port 3000. Test a purchase, retries and a full refund. Switch to `live_mode` with live credentials, product, webhook and a separate production D1 database. Never use test mode against production data.
3. Run `npm ci` in Backend and restart the API. Startup creates `tilzo_dodo_checkouts` alongside existing orders. The server matches verified payment sessions to accounts. A full refund or dispute blocks that payment and hides reviews without another valid purchase. Review dispute resolutions manually. Existing lifetime orders remain valid. Old customer and subscription columns on existing databases are left untouched. Before switching, reconcile pending payments and recurring plans with the previous processor. This release does not cancel external charges, sync old renewals or process old refunds. Existing timed access follows its saved expiry. Remove obsolete credentials and webhook registrations after reconciliation.
4. Set VITE_SITE_URL to the public HTTPS origin for canonical URLs, an absolute social preview image, robots.txt and sitemap.xml. Set VITE_SUPPORT_EMAIL to a monitored public address. Check the draft policies in Frontend/scripts/policies.mjs and legal rights to bundled assets before selling. The license assumes one individual, unlimited client sites, future standard additions during service operation and continued use of authorized downloads. Verify payment availability in your jurisdiction.
5. Build and deploy both components. The gallery shows ten featured designs, five starter picks followed by the other existing free downloads, five silent WebM demos, newest first sorting, and popular rankings once events exist. Use the D1 console for the following reports. Views and export clicks are anonymous activity counts and may include repeats. Orders are independently verified. No visitor identity is attached to counters.

```sql
SELECT day, action, SUM(total) AS activity FROM tilzo_events GROUP BY day,action ORDER BY day DESC;
SELECT date(purchased) AS day, count(*) AS purchases FROM tilzo_orders
WHERE active=1 AND payment NOT IN (SELECT payment FROM tilzo_reversals)
GROUP BY date(purchased) ORDER BY day DESC;
```

## Verification

Run npm run lint --prefix Frontend, npm run build --prefix Frontend and npm test --prefix Backend. The export test needs the generated manifest. Build includes a separate runtime and source archive for each rendering family. Vite and Next exports share the same view code.

## Preview and download protection

Keep the repository private if template source is commercially sensitive. Verify the Cloudflare GitHub integration can read the private repository before changing visibility. Anyone with access to this repository can build the exports.

Only publish Frontend/dist. Cloudflare serves the security policies in public/_headers. Configure equivalent headers on other hosts. The production build rejects raw source maps, source folders and archives. Never expose the development server. Rebuild the private exports and deploy them with the API on every update. HTML players are generated for individual template IDs. The API checks Pro access for paid HTML and every source archive.

The production build publishes only the listed static assets and 91 resized, branded JPEG previews. Original previews and the standalone Veyra example remain in the repository. Use npm run build --prefix Frontend followed by npm run preview --prefix Frontend to check the production bundle locally. Development mode serves unprocessed files.

The studio cancels common inspect, view-source and save shortcuts when the browser forwards them, suppresses non-editable context menus and prevents native media dragging. These restrictions are excluded from customer exports. Free visitors see a watermark on paid previews. The editor covers these previews when hidden and conceals them during printing. A website cannot reliably block OS screenshots, recording, browser inspection or reuse of downloaded code. The live preview renderer and its media are public. For stronger isolation, serve pre-rendered media in place of interactive previews for visitors without access.

The API limits login, OAuth, export and checkout requests per IP in each server process. When behind a reverse proxy, configure TRUSTED_PROXY_IPS with the trusted ingress IP addresses or CIDRs only, and make sure the ingress overwrites incoming forwarding headers. Use shared rate limits at the edge for multiple replicas. Set APP_URL to the editor origin for cross-origin requests.
