# Viraj Gurjar — Video Editor Portfolio

A responsive cinematic portfolio with Supabase-backed public project data, shareable project detail pages, and an authenticated admin CMS. Built with HTML, CSS, and vanilla JavaScript; GitHub Pages deploys the existing site through GitHub Actions.

## Project files

- `index.html` — public portfolio: selected projects, reels, YouTube/client projects, about, skills, tools, contact and social links.
- `project.html` — project detail (`project.html?id=<project-uuid>`).
- `admin.html` — Supabase-authenticated CMS for projects, media, profile, skills, tools, contact details and social links.
- `assets/config.js` — Supabase URL and public publishable/anon key only. Never put a service-role or secret key in frontend code.
- `supabase/schema.sql` — database tables, RLS policies and Storage bucket policies.
- `.github/workflows/pages.yml` — automated GitHub Pages deployment on `main`.
- `AUDIT.md` — reviewed files, remediations, security assumptions, and runtime verification checklist.

## Supabase setup / operation

This repository is configured with the existing Supabase URL and publishable key in `assets/config.js`. In Supabase, confirm `supabase/schema.sql` has been applied and that the `projects`, `portfolio_settings`, and `portfolio-media` resources are present. Create the admin user in **Authentication → Users**, disable public signup if it is not needed, then set the user's server-managed `app_metadata.role` to `admin` using a trusted Supabase admin/SQL session. A commented SQL example is at the end of `supabase/schema.sql`. Sign out and back in after updating the role so the JWT includes the claim.

The CMS validates the account role before displaying the dashboard; table and Storage RLS policies independently enforce permissions. Public project reads filter to published records. The public media bucket means anyone with an asset URL can view it: only upload media you are allowed to publish. The CMS accepts supported image, MP4 and WebM files up to 100 MB; larger video is better linked from a video host/CDN.

## GitHub Pages deployment

The existing workflow publishes the repository root on pushes to `main`. In **Settings → Pages**, choose **GitHub Actions** as the deployment source, and check the Actions run for status. The resulting URL is shown under Pages settings (usually `https://virajdigitalsky360-dotcom.github.io/viraj-gurjar-portfolio/`).

## Local preview and QA

Run `python3 -m http.server 8000` from the repository root and visit `http://localhost:8000`. Configure Supabase to test dynamic data and the CMS. The repository code audit and changes are documented in `AUDIT.md`; actual browser/device rendering and live Supabase authorization must be verified against the deployed project. Test admin and non-admin access, project CRUD/publishing, supported uploads, contact/social settings, public published-only visibility, project details, and mobile/desktop layouts.

## Security

- Never expose service-role/secret credentials in `assets/config.js`, browser scripts, or the Git repository.
- Use server-managed `app_metadata.role = admin`, not user-editable user metadata; restrict trusted access to changing this claim.
- Keep RLS enabled and public signup disabled unless you explicitly need signup. Enable MFA for the admin account when available.
- The CMS is not a private file vault; public bucket objects are accessible to anyone with their URL.
- Contact handoff uses a validated `mailto:` link; the website does not pretend to submit a contact form or report fake analytics.
