# Restwise
A responsive adult wellness starter: sleep and screen-time check-ins, trends, explainable evening suggestions, CSV export, private accounts, and deletion.

## Run locally
Requires Node 22+.
```sh
npm install
npm run dev
```
Open the URL printed by Wrangler. Demo mode works without Supabase. Sample readings are explicitly labeled; check-ins in demo mode remain in browser local storage and are never uploaded automatically. Clear demo readings before entering personal data on a shared computer.

## Set up Supabase
1. Create a Supabase project and run `supabase/migrations/001_initial.sql` in the SQL editor (or apply with the Supabase CLI).
2. Enable email/password authentication, keep email confirmation enabled, and configure your deployed origin in Auth URL configuration. Configure a suitable email provider before public launch.
3. Copy `.dev.vars.example` to `.dev.vars`; populate project URL and publishable/legacy anon key. Never use a service-role key in this project.
4. For Cloudflare, set the same two environment variables on the Worker. The publishable key is intentionally public; row-level security protects records. Keep `.dev.vars` out of Git.
5. Restart the development server. Create an account, confirm your email, then sign in.

## Password recovery
In Supabase Auth → URL Configuration, add the exact allowed redirect URL
`https://YOUR-WORKER-HOST/?reset-password=1` (and the equivalent local URL if testing locally).
Use a recovery email template that links to `{{ .ConfirmationURL }}`.
From **Sign in → Forgot password?**, request a link for an existing test account,
open it, set a new password, then sign in with the new password. Verify that an
expired link lets you request a replacement. Configure custom SMTP for users
outside the Supabase project team.

## GitHub and Cloudflare
1. Create a private GitHub repository and push this folder as its root. The starter is stored in the private repository `sharvarim12/rest_well`.
2. Run `npm install` and commit the generated package-lock.json. Use `npm ci` in CI once that lockfile is committed. Wrangler's major version is constrained; the exact installed version is not pinned in this package.
3. Set GitHub repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Use a token scoped to the intended account and Worker deployment.
4. Add the two Supabase variables to the Cloudflare Worker settings. The production configuration file contains blanks; replace these blanks with the public project configuration before deploying, or manage them as Worker secrets using `npx wrangler secret put SUPABASE_URL` and `npx wrangler secret put SUPABASE_PUBLISHABLE_KEY` (do not define the same names simultaneously as vars and secrets).
5. Push to `main`: the included workflow runs tests, and when both Cloudflare secrets are configured, deploys the static app and API to Cloudflare Workers. Configure required review for the GitHub `production` environment if desired.
6. Verify signup, login, read/write, export, deletion, and cross-user isolation in the deployed environment before using real readings.

## What works now
- Responsive dashboard, seven-reading chart, history, daily check-in; same-day entries replace prior manual entries.
- Adjustable sleep goal and wake time; bedtime and screen-free buffer suggestions with an explanation.
- Supabase email/password sign-in and signup screens; Cloudflare authenticated API with Supabase row-level security.
- Session tokens remain in sessionStorage and expire normally. This starter prompts a new sign-in after expiry; automatic refresh is not implemented.
- CSV export of the latest 90 cloud readings, or all locally stored demo readings. Delete removes all readings for the current account, but does not delete the Supabase Auth account.
- User goals are browser-local. No cloud profile or cross-device goal syncing yet.

## Recommendations
This is an adult (18+) wellness app. The default 8-hour sleep opportunity is configurable from 7–10 hours. Bedtime = chosen wake time minus sleep goal. Screen-free buffer starts at 30 minutes; it increases to 60 when the latest reading has over 30 minutes of screen use in the two hours before bed. Wind-down is 20 minutes, or 30 if reported sleep is below the chosen goal. The 60-minute threshold and wind-down durations are product heuristics, not validated treatment recommendations. The latest record may be old: its date is displayed. No diagnosis, physical recovery score, causal inference, or guaranteed outcomes are produced.

## Verification
`npm test`: eight meaningful unit/API tests, including invalid inputs, midnight arithmetic, authenticated identity binding, and rejected tokens. JavaScript syntax checked. Live Supabase, Cloudflare deployment, native permissions, browser layout, and multi-user database policies were not exercised in this environment.

See [Architecture](docs/ARCHITECTURE.md) for data flow, device constraints, API contract, and milestones.
