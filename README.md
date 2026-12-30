# Tilzo Labs product studio

The React editor, private export builder and Express API ship together. Use Node 22.12 or newer.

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

Open http://localhost:5173/#can and choose Artwork. Development uses http://localhost:3000/api by default. Without MongoDB, local test accounts and saved versions disappear on restart and billing is disabled. Production requires MongoDB and JWT_SECRET.

## Login sessions

Email and Google sessions expire seven days after sign-in. Reloading the site does not extend the deadline. Set the same stable `JWT_SECRET` on every server and across deployments. Changing this value invalidates issued sessions. Local development without a configured secret creates a private, Git-ignored `Backend/.env.session-key` file. Keep it out of deployments. MongoDB is required for accounts to survive restarts. In-memory demo users disappear on restart.

## Continue with Google

1. Put private settings in `Backend/.env` (see `Backend/.env.example`). The API also reads a repository-root `.env`. Existing process variables take precedence. Set `MONGO_URI` with a database name and write permissions, and set a stable random `JWT_SECRET`.
2. Use a Google OAuth **Web application** client. Register `http://localhost:3000/auth/google/callback` as an authorized redirect URI. Set `CLIENT_ID`, `CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` on the server. Use `APP_URL=http://localhost:5173` for the editor. Passport handles the Google redirect and callback with online access and the openid, email and profile scopes. Only CLIENT_ID, CLIENT_SECRET and GOOGLE_CALLBACK_URL are needed for Google. No Google refresh token or email credentials are used. The app keeps its existing JWT session.
3. Restart the API. Check that `http://localhost:3000/api/health` reports `dbConnected: true`. Choose **Sign in → Continue with Google**. Google returns in the same tab to the selected template. The tab exchanges a single-use ticket for the app session. The ticket expires after 90 seconds. The first login creates a document in `users` on the configured MongoDB cluster. Repeat logins update the profile by Google ID. Existing password accounts keep their original sign-in method.
4. For production, route both `/api` and `/auth/google` (including the callback) to the API. Set the HTTPS callback in Google and on the server. Set APP_URL to the exact editor origin. With a separate API host use its origin for both the callback and VITE_API_URL ending in /api. Use the exact same frontend origin throughout sign-in, including the port. For example, open http://localhost:5173 instead of 127.0.0.1 when APP_URL uses localhost.

Run `npm test --prefix Backend` for simulated Google authentication. Set `TEST_MONGO_URI` to a disposable MongoDB database to also test real writes and repeat sign-in.

### Troubleshoot local Google sign-in

Open http://localhost:3000/api/health. Check `dbConnected` even when the API status is `ok`. Google sign-in stores both accounts and one-time tickets in MongoDB. A Cloudflare D1 connection test does not check this API.

- If disconnected, read the local `databaseHint` and backend terminal. On Windows, open `services.msc` and start MongoDB Server if installed. For Atlas, check the database credentials, running cluster and your current public IP in Network Access.
- The API retries failed initial connections after 5 seconds, doubling the delay up to 60 seconds. Restart the API after changing `Backend/.env`. Existing environment variables override the file.
- If connected but sign-in still fails, check the backend terminal for write failures. The database user needs read/write access to the application's database, including `users` and `googletickets`.

## Customize and export

- Product launch pages support a single static GLB or glTF 2.0 file up to 15 MB. Embed textures and buffers. Use uncompressed meshes, no external files, Draco or KTX decoders. For best results use a UV-mapped mesh and name its materials.
- Upload an optional JPG or PNG up to 4 MB and 16 megapixels, select the material, and add a header logo. The built-in cans support editable flavour and volume. Adjust width, height, depth, orientation and motion under Artwork.
- Choose Guided to scroll through three features, Explorer for clickable feature tabs or Specifications for an accordion with changing camera angles. Product-specific mechanisms use the built-in geometry. A replacement model keeps the camera choreography and inspection controls.
- Files stay in IndexedDB for this browser. Export before clearing site data. Signed-in users can save and restore named snapshots of settings in the Export dialog. Restoring a snapshot keeps local files. Avoid putting private credentials in any exported fields.
- Set Action URL before publishing. For product launches this links the final action and footer to a store or contact page. In scene templates supply navigation links in menu order. Exported forms submit named fields and an intent to your own HTTPS or same-origin POST endpoint. Set password reset and provider URLs separately. Preview forms do not submit. Identity services and store fulfillment belong to the site operator.
- Prompts and settings JSON are free. Ten marked templates include free HTML. Pro unlocks all HTML and React/Vite or Next.js source ZIPs. Unzip the project, edit config.json and source, then run npm install and npm run dev. Use npm run build for deployment. HTML includes uploaded assets. Some templates reference external photos, fonts or videos. Use WebGL 2 for 3D.
- The API controls access to generated downloads. Rendered browser previews and repository source are still visible. Review licensing of fonts, demo assets and third-party content before redistribution. Replace example contact addresses and product claims.

## Deploy

Build Frontend from the repository root using npm run build --prefix Frontend. This also generates Backend/private-exports. Deploy Frontend/dist to the web host and Backend including the generated private-exports folder to the API host. Never serve the private folder as static files. Rebuild before deploying either side. Use a reverse proxy for /api or set VITE_API_URL to the absolute API URL ending in /api at frontend build time. Set NODE_ENV=production, MONGO_URI, JWT_SECRET and APP_URL to the exact frontend origin in the backend environment. Keep the secret stable across replicas. Run node server.js in Backend.

### Cloudflare Workers static frontend

Connect the frontend Worker to this repository with root directory `/`, no separate build command, and deploy command `npx wrangler deploy`. The root `wrangler.jsonc` installs the frontend dependencies, runs Vite and publishes only `Frontend/dist`. Its name must match the frontend Worker. If you renamed the Worker, update the name before deploying.

Set `VITE_API_URL` in the frontend build environment to the deployed API URL ending in `/api` when using a separate API. Keep secrets on the backend. This configuration only deploys the website. It does not deploy the Express API, upload private exports or modify the D1 Worker.

Verify from a clean checkout with `npx wrangler deploy --dry-run`. After deployment, the page source should load a hashed `/assets/*.js` module. Requests to `/src/main.jsx` should no longer appear.

## Stripe setup

1. Start with Stripe test mode. Configure a fixed, licensed recurring USD 19 monthly price. Set STRIPE_PRICE_ID and STRIPE_SECRET_KEY on the server. See Backend/.env.example.
2. Send checkout.session.completed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, invoice.paid and invoice.payment_failed to /api/billing/webhook. Set STRIPE_WEBHOOK_SECRET to that endpoint's signing secret. For development use Stripe CLI forwarding to localhost:3000/api/billing/webhook.
3. Configure the Stripe billing portal with cancellation enabled. Customers manage subscriptions through the portal. Only active matching subscriptions grant Pro through their paid period. Redirects do not grant access.
4. Verify checkout, repeat webhooks, renewal, cancellation, failed payment and access expiry with a test account before switching to live credentials. Use separate test and live database records.

## Verification

Run npm run lint --prefix Frontend, npm run build --prefix Frontend and npm test --prefix Backend. The export test needs the generated manifest. Build includes a separate runtime and source archive for each rendering family. Vite and Next exports share the same view code.
