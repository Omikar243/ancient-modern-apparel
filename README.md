# Ancient Modern Apparel

Ancient Modern Apparel is a Next.js fashion-tech prototype that blends traditional Indian design language with modern digital customization. The app combines a storefront, account system, garment catalog, and 3D avatar workflows so users can explore fusion apparel in a more interactive way.

## What This Repo Contains

- A marketing landing page for the Ancient Modern Apparel concept
- Authentication flows built with Better Auth
- A garment catalog with product detail and cart flows
- Avatar creation and body-scan style upload flows for 3D preview experiences
- API routes for garments, avatars, designs, and supporting debug/seed utilities
- Turso + Drizzle database integration for app data and seed content

## Tech Stack

- Next.js 15 with the App Router
- React 19 and TypeScript
- Tailwind CSS 4
- Drizzle ORM with Turso
- Better Auth for sessions and login
- Three.js / React Three Fiber for 3D experiences
- Supabase for hosted asset integrations

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Create a local `.env` file with the values your environment needs:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
TURSO_CONNECTION_URL=
TURSO_AUTH_TOKEN=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

3. Start the development server:

```bash
npm run dev
```

4. Open `http://localhost:3000`

### Production Auth Environment (Vercel)

Set these environment variables in Vercel to avoid `Invalid origin` login failures:

```env
BETTER_AUTH_URL=https://your-primary-domain.com
NEXT_PUBLIC_SITE_URL=https://your-primary-domain.com
BETTER_AUTH_TRUSTED_ORIGINS=https://your-primary-domain.com,https://www.your-primary-domain.com,https://your-project.vercel.app
```

- Use full `https://` origins only.
- Separate multiple origins with commas.
- Redeploy after changing environment variables.

### Optional Google and GitHub sign-in

Create a Google OAuth **Web application** and a GitHub **OAuth App**. Register the exact
redirect URLs for the website origin used by `BETTER_AUTH_URL`:

- Google: `https://ancient-modern-apparel-six.vercel.app/api/auth/callback/google`
- GitHub: `https://ancient-modern-apparel-six.vercel.app/api/auth/callback/github`

In Vercel's Production environment, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`GITHUB_CLIENT_ID`, and `GITHUB_CLIENT_SECRET`. Use the same production origin for
`BETTER_AUTH_URL`. Set the secrets only in the deployment environment, never in source
control or in `NEXT_PUBLIC_*` variables. A button appears only when its own two credentials
are present at build time. Redeploy after configuration; do not reuse production credentials
on arbitrary preview URLs. Use separate OAuth clients and explicit callback URLs for local tests.

Existing users can still sign in with their email and password. Social providers are not
automatically attached to an existing account with the same email. A separate, authenticated
account-linking flow is needed before offering that behavior.

After successful Google or GitHub sign-in, the server mirrors app user ID, name,
email, email-verification status, and update time into the existing Supabase
`public.user` table. Keep RLS enabled and remove `anon` and `authenticated`
grants from that table; only the server's Supabase service role writes profiles.
Sign-in and sessions remain in Turso. No provider tokens, passwords, gender, or
dates of birth are mirrored. The sync matches by app user ID, not email; it
does not overwrite a legacy row with a different ID. A failed sync does not
lock users out and retries on the next successful OAuth sign-in.



## Project Structure

- `src/app` contains routes, pages, and API handlers
- `src/components` contains shared UI, navigation, and 3D presentation components
- `src/db` contains schema definitions and seed data
- `src/lib` contains auth, Supabase, and shared application utilities
- `drizzle` contains generated database artifacts

## Current Prototype Focus

This repository is currently centered on proving the end-to-end concept:

- showcase Indian heritage-inspired fashion in a modern interface
- let users register and manage a personalized session
- support avatar-driven garment preview flows
- seed catalog data quickly for testing and demos

## Scripts

- `npm run dev` starts the local dev server
- `npm run build` creates a production build
- `npm run start` runs the production server
- `npm run lint` runs linting
- `npm run typecheck` runs TypeScript checking
- `npm run db:push` pushes the current Drizzle schema to Turso
- `npm run backend:dev` starts the local Python avatar pipeline service

## Avatar Local Validation

To validate the new 4-view avatar flow locally:

1. Install frontend dependencies with `npm install`
2. Install backend dependencies with `python -m pip install -r backend/requirements.txt`
3. Push the schema with `npm run db:push`
4. Set `AVATAR_PIPELINE_URL=http://127.0.0.1:8000` in `.env`
5. If the backend uses `AVATAR_PIPELINE_TOKEN`, set the same token in both the frontend and backend environments
6. Start the Python service with `npm run backend:dev`
7. Start Next.js with `npm run dev`
8. Open `/avatar` and complete the upload -> process -> preview flow

## Avatar Processing and Storage

- Uploads require a signed-in user and four images: `front`, `back`, `left`, and `right`. Each image must be 10 MB or smaller.
- Images are stored in the private Supabase `avatars` bucket. Avatar session records keep storage paths rather than expiring signed URLs; the app creates fresh signed URLs when images are needed. Legacy Supabase signed URLs are also resolved back to their storage paths.
- The frontend calls the Python service at `AVATAR_PIPELINE_URL` when configured. If it is unset or unavailable, avatar processing uses the built-in fallback pipeline.
- Set `AVATAR_PIPELINE_TOKEN` on both services to require Bearer-token authentication for the Python service.
- The current Python pipeline is a baseline for segmentation, alignment, and estimated measurements; SAM 3 segmentation and higher-fidelity model exports are not implemented yet. See [backend/README.md](./backend/README.md) for its API and current stages.

## Release

The current prototype release tag is `v1_prototype`.
