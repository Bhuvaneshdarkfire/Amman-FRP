# Amman FRP Roofings — admin guide

## Sign in on a phone or computer

Open `/admin/login` and use an account created by the project owner. Public sign-up is disabled. Password resets are sent using Firebase Authentication. Admin access is granted through a Firebase custom claim; a Firestore profile field cannot grant access. After a new claim is added, sign out and sign back in.

## Add a product

From the admin dashboard choose **Products**, then fill in the product name, category, short/full description, features, applications and display order. The web address (slug) is optional: it is created from the name (e.g. "FRP Water Tank" → `/products/frp-water-tank`) and duplicates are refused.

Note: while the database has no published products, the website shows the three built-in products. As soon as one product is published, the website shows only the products from the admin, so add all real products. You can choose whether it is published. Published product records appear on the public catalogue when the Firebase project and rules are configured. Delete requires confirmation in the records table.

## Add an image

**Google Drive:** share the approved image for viewer access, copy its file-sharing link, then use **Media Library → Import public Google Drive image**. Set an image title and validate/import. The server verifies the admin token, sharing access, image signature, file size and dimensions, then copies the image to Firebase Storage. The Drive importer currently publishes the asset to the public media path.

**Phone upload:** use **Upload from this device**, select an image, add alt text/title/caption/category and tick Publish only if it is approved for the public website. Private uploads use the private Storage path. Uploads are limited to raster images under 12 MB.

## Show images in the public gallery

Upload the image in **Media Library** with **Publish** ticked. Either tick **Also show it in the website Gallery** while uploading, or open **Gallery** later and click **Add to gallery** on the image. Click **In gallery** to remove it from the website (the image stays in the Media Library). Deleting an image in the Media Library also removes it from the gallery.

## Website content

Use **Website Content** to save a heading and description under a section key. Firestore-backed products and gallery records load publicly when published. The admin UI is still a starter content manager: full page editing, media-to-gallery assignment/reordering, product edit forms, logo/hero assignment and complete business-settings management are not included yet.

## Estimation requests

Visitors fill in the estimate form, review the generated message and choose **Open WhatsApp** or **Copy enquiry**. No enquiry form data is stored by this website. Opening WhatsApp does not send the message; the customer must choose Send inside WhatsApp.

Never upload confidential images to the public media path. Do not publish technical performance claims, prices or specifications unless the business has confirmed them.

## Test the admin locally (no real Firebase needed)

1. `npm run emulators` (needs Java). If port 4000 is taken, the emulator UI can be disabled in a copy of `firebase.json`.
2. In another terminal: `npm run dev:emulators`.
3. Create a test admin in the Auth emulator and give it the `admin` claim (see the emulator REST API), then sign in at `/admin/login`.
