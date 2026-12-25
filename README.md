# Amman FRP Roofing — cinematic website

## Model colour and mobile update

The palette button in the public navigation switches between **Ocean teal**, **Cobalt blue** and **Terracotta**. Each keeps a light background and updates buttons, headings, accents and section surfaces together. Only this display preference is saved locally; estimation details are never saved. Model finish controls remain independent, illustrative product colours.

The viewers now use colour-managed, non-metallic composite materials with teal, blue, terracotta and porcelain illustrative swatches. Roofing has closed geometry; doors open on a hinge; tank cutaways expose the lining; warehouse roofs lift into an assembly view. Product pages include the corresponding viewer. Colours are illustrative, not a claim of stocked finishes.

On touch screens, rotate using the arrow controls while vertical swipes scroll the page. Rendering runs on demand, pauses off-screen, caps mobile pixel ratio at 1.25 and disables mobile shadow maps. Reduced-motion and WebGL failure paths use product-specific SVG illustrations. No external model or lighting downloads are needed.

Browser regression checks: `npm run test:browser` (install Chromium first with `npx playwright install chromium`). They cover desktop/mobile models and controls, estimation switching/preview, application selection, navigation, gallery dialogs and unauthenticated admin routing. Live Firebase/Drive operations still require configured credentials.

React + Vite + TypeScript public site, a procedural Three.js roofing-sheet experience, Firebase-backed content/admin foundations, and a WhatsApp-only estimation flow. No Supabase dependency or customer-enquiry database is used.

## Local development

Use Node 24.12+ as pinned in `.nvmrc` (required by the selected Firebase web SDK release).

```sh
npm install
cp .env.example .env.local
npm run dev
```

The public experience and WhatsApp form work without Firebase credentials. Firebase-backed product/gallery content, administrator login, device uploads and Drive imports require a configured Firebase project. The estimation preview is only held in page memory; it is not stored in Firestore, local storage, or analytics. Clicking the WhatsApp action opens a prefilled chat; the visitor must send it in WhatsApp.

## Firebase setup

1. Create a Firebase project. Register a Web App and put its public web configuration in `VITE_FIREBASE_*` values in Vercel/local environment.
2. Enable **Authentication → Email/Password**, create administrator accounts yourself (do not enable public registration), create Cloud Firestore, and enable Storage.
3. Deploy rules/indexes with Firebase CLI: `npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage`.
4. Configure server environment values `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET`, and `SITE_URL`. Vercel Functions use Firebase Admin SDK credentials. Prefer workload identity/application default credentials if your hosting setup supports it; never expose a service-account private key as `VITE_` config.
5. Create the first Auth user in Firebase Console, then set its custom claim from a trusted environment:

   ```sh
   FIREBASE_PROJECT_ID=... FIREBASE_CLIENT_EMAIL=... FIREBASE_PRIVATE_KEY='...\n...' npm run create-admin -- admin@example.com
   ```

   Sign out and back in after the claim is set. The claim, not an editable Firestore profile, controls access. No administrator password is hardcoded.
6. Add the production domain to Firebase Auth authorized domains. Configure Emulator Suite ports in `firebase.json`; run `npx firebase-tools emulators:start --only auth,firestore,storage` to test rules locally.

The Web App API key is public project configuration, not an administrator credential. Firebase rules deny all unspecified collections. Published records are readable; mutations require the `admin: true` custom claim. The Drive serverless endpoint verifies Firebase ID tokens and that claim independently.

## Firebase Storage billing

Cloud Storage for Firebase requires the Blaze (pay-as-you-go) plan for current projects/features. Usage includes Google Cloud Storage free allowances where eligible, but availability and amounts vary by region, bucket and current Google terms. Egress, operations and storage can incur charges. Review Firebase/Google Cloud pricing for your selected region, set budget alerts and monitor usage before public launch. Do not assume that the free allowance covers production traffic.

## Google Drive image import

Set `GOOGLE_DRIVE_API_KEY` only in Vercel server environment and enable Drive API. Restrict the key to the Drive API. Images must be shared for viewer access; the endpoint does not bypass Drive permissions. It validates Drive host/file ID, content type/signature, duplicate IDs/hashes and a 12 MB limit, then copies validated bytes to Firebase Storage and writes media metadata to Firestore. Drive access and Storage IAM/rules must be tested in a configured Firebase project.

Current import supports sharing links for individual files. Folder import, image-dimension parsing, WebP re-encoding and thumbnail generation are not implemented yet. Direct device upload is available in the admin media section, with file-size/type checks and Storage rules.

## Vercel

1. Import the repository into Vercel. Set build command `npm run build`, output directory `dist`, and Node runtime compatible with Firebase Admin.
2. Configure the environment variables from `.env.example`. Set `SITE_URL` and `VITE_SITE_URL` to the production HTTPS origin; server-generated robots and sitemap use `SITE_URL`.
3. Deploy. `vercel.json` serves `/robots.txt` and `/sitemap.xml` through serverless functions and rewrites client routes to the Vite SPA. Admin paths receive `X-Robots-Tag: noindex, nofollow`.
4. Verify metadata and canonical URLs on the deployed production domain. Set `VITE_NOINDEX=true` for Preview deployments and leave it unset/false in Production. The Preview robots endpoint disallows crawling; production robots permits public pages and blocks only `/api/`.
5. Verify admin claims, Firestore rules, Storage rules, image import and WhatsApp on production before public release.

## SEO and current rendering limits

The app updates titles, descriptions, canonical tags and admin robots metadata client-side. `/api/sitemap` dynamically lists public routes plus published Firestore product slugs; `/api/robots` returns the configured production sitemap URL and does not block admin paths. Submit the production `/sitemap.xml` URL in Google Search Console after launch.

This Vite app is currently a client-rendered SPA, not SSR/prerendered HTML. Client-side metadata and dynamic product pages do not fully satisfy the requested server-rendering/indexability goal, and the SPA fallback cannot emit a true HTTP 404 for unknown routes. Add a Vercel-compatible SSR/prerender layer before relying on product pages for SEO. The organization JSON-LD uses only the supplied company name and phone; the address could not be verified, so no address/map embed is invented.

Illustrative stock photography is labelled as such and is not represented as client projects. The interactive models are procedural, lightweight studies rather than engineering-accurate product models. 3D geometry and light transmission are illustrative, not verified performance claims.

## Admin guide

See `ADMIN_GUIDE.md`. Current dashboard supports Auth/claim verification, product creation and deletion, Google Drive import, direct device image upload, public content edits and record listings. Product editing, full media metadata controls, gallery assignment/reordering/deletion, complete business-settings editor and account management remain follow-up work.

## Validation

```sh
npm run lint
npm test
npm run build
npm audit
```

Tests cover area/unit conversion, required-field validation and WhatsApp message/URL generation. Live Firebase/Drive/security-rule flows require project credentials and were not verified in this workspace.
