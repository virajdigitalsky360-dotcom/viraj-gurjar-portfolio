# Viraj Gurjar — Video Editor Portfolio

A responsive, cinematic static portfolio with a public project gallery, project detail pages, and an authenticated Supabase-backed admin dashboard. Built with HTML, CSS, and vanilla JavaScript; GitHub Pages deploys the site automatically using the existing Actions workflow.

## What’s included

- `index.html` — public portfolio: hero, work, reels/YouTube/client sections, about, skills, tools, contact and social links.
- `project.html` — shareable project detail page (`project.html?id=<project-uuid>`).
- `admin.html` — password-authenticated CMS for projects, media, profile, skills, tools, contact details and social links. Dashboard numbers are counts from the database, not simulated analytics.
- `assets/config.js` — public Supabase URL and anon/publishable key configuration. This file must never contain a service-role key.
- `supabase/schema.sql` — PostgreSQL tables, RLS policies, and Storage bucket policies.
- `.github/workflows/pages.yml` — automated GitHub Pages deployment on pushes to `main`.

## Supabase setup

1. Create a Supabase project and open **SQL Editor**. Run `supabase/schema.sql`.
2. In **Authentication → Users**, create your admin account with a strong password. Disable public signups in **Authentication → Settings** if you don't need them.
3. Set the account's server-managed `app_metadata.role` to `admin`. In Supabase SQL Editor, replace the email and run the commented `UPDATE auth.users` statement at the end of `supabase/schema.sql`. This is a privileged operation; do not expose the database service credential or SQL editor to the public. Sign in again after changing the role so the refreshed token has the claim.
4. Copy your Supabase **Project URL** and **publishable/anon key** into `assets/config.js`. The anon key is meant to be public; RLS is the security boundary. Do not use a `service_role` or secret key in browser code or commit it to Git.
5. Open `/admin.html`, sign in, and add projects. Use the `published` toggle to control public visibility. The site reads only published projects; authenticated admins can manage drafts too.

### Storage and media notes

The SQL creates a public `portfolio-media` bucket so published portfolio images/videos can be embedded on the public site. Uploads are restricted to admin users by Storage RLS. Public bucket files are accessible to anyone with their URL: upload only content you have permission to publish, not private client footage. Upload limit is 100 MB; large video files are best hosted on a video platform or optimized CDN and linked from the CMS. The app accepts direct MP4/WebM links, YouTube links, and Instagram links. For Instagram, the detail page links out rather than embedding a third-party widget.

## GitHub Pages deployment

The workflow at `.github/workflows/pages.yml` publishes the repository root on every push to `main`. In GitHub, open **Settings → Pages**, choose **GitHub Actions** as the build and deployment source, then check **Actions** for the deploy status. The URL will be shown in Pages settings (typically `https://virajdigitalsky360-dotcom.github.io/viraj-gurjar-portfolio/`). Changes to `assets/config.js` are committed to the repository, so it contains only the public anon key. For a stricter configuration workflow, populate the file from a repository variable during deployment rather than committing it.

## Local preview

Because the Supabase client and Google Fonts load from CDNs, use a local HTTP server rather than opening the HTML directly. For example: `python3 -m http.server 8000`, then visit `http://localhost:8000`. Configure Supabase first to use CMS and dynamic projects.

## Security and operations

- RLS is enabled on both public tables. Visitors can read published projects and public profile content; writes require a JWT with server-managed `app_metadata.role = admin`.
- The CMS uses Supabase Auth password sign-in. Do not enable public signups unless required. Enforce MFA for admin users in Supabase for stronger account security.
- The project detail view queries by UUID and published status; unpublished project records are not visible through the public anon key.
- Contact is a validated `mailto:` handoff; there is no pretend form submission or analytics. Replace your own social/contact details and publish your actual work before sharing the site.
- Static hosting cannot keep secret credentials. Database and Storage access must remain protected by RLS and the Supabase Auth role checks.
