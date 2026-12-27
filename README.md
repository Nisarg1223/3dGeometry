# GeoMotion product studio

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

Open http://localhost:5173/#can and choose Artwork. Development uses http://localhost:5000/api by default. Without MongoDB, local test accounts and saved versions disappear on restart and billing is disabled. Production requires MongoDB and JWT_SECRET.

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

## Stripe setup

1. Start with Stripe test mode. Configure a fixed, licensed recurring USD 19 monthly price. Set STRIPE_PRICE_ID and STRIPE_SECRET_KEY on the server. See Backend/.env.example.
2. Send checkout.session.completed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, invoice.paid and invoice.payment_failed to /api/billing/webhook. Set STRIPE_WEBHOOK_SECRET to that endpoint's signing secret. For development use Stripe CLI forwarding to localhost:5000/api/billing/webhook.
3. Configure the Stripe billing portal with cancellation enabled. Customers manage subscriptions through the portal. Only active matching subscriptions grant Pro through their paid period. Redirects do not grant access.
4. Verify checkout, repeat webhooks, renewal, cancellation, failed payment and access expiry with a test account before switching to live credentials. Use separate test and live database records.

## Verification

Run npm run lint --prefix Frontend, npm run build --prefix Frontend and npm test --prefix Backend. The export test needs the generated manifest. Build includes a separate runtime and source archive for each rendering family. Vite and Next exports share the same view code.
