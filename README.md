# Viraj Gurjar — Video Editor Portfolio

A dark cinematic static portfolio website.

## Files
- `index.html` — public portfolio landing page
- `admin.html` — admin setup / local preview editor (not a secure CMS yet)

## Free static hosting
This is a static HTML site and can be deployed using GitHub Pages:
1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch **main** and folder **/(root)**, then Save.
4. Wait for GitHub Pages to publish. The public URL will be shown in Settings → Pages.

## Important admin security note
The current admin page is only a setup screen and browser-local preview editor. It does not authenticate an admin or publish content to the public site. Before using it as a real CMS, connect a hosted backend such as Supabase Auth + Database + Storage and enforce Row Level Security. Never put a service-role key in browser code.

## Personalize before publishing
Replace the placeholder email (hello@example.com) and Instagram profile link in `index.html`. Add actual project video URLs, thumbnails and profile/contact information.
