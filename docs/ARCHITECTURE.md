# Restwise architecture

## Initial system
```mermaid
flowchart TD
  G[GitHub repository and CI] --> C[Cloudflare Worker and static app]
  W[Responsive web client] --> C
  N[Future native companion] --> C
  C --> A[Supabase Auth]
  C --> D[Supabase PostgreSQL with RLS]
```
GitHub owns code, reviews, tests, and deployment automation. Cloudflare serves the web UI and authenticated API. Supabase owns accounts and durable readings. The client computes the initial deterministic evening plan using the same documented inputs; add server-side versioned recommendation storage when native clients and history require reproducibility.

## Data flow and isolation
1. Demo is local only and labeled. Sign-in switches to an independent cloud dataset; sample readings are never silently imported.
2. Supabase authenticates email/password and returns a short-lived user access token. The client holds it for the browser session.
3. Every data API call validates the bearer token with Supabase Auth. The Worker sets user_id from that verified response, ignoring client-supplied identity.
4. Database calls retain the user's token. RLS checks auth.uid() for reads, inserts, updates and deletion. There is no service-role bypass.
5. The UI explains recommendations derived from the latest dated reading and browser-local goals.

## Implemented data model
`daily_readings`: UUID, owner UUID, local calendar date, sleep minutes, total screen minutes, screen minutes in the two hours before bed, source, creation timestamp. Unique owner/date supports idempotent daily manual upsert. SQL checks prevent impossible totals. Account deletion cascades readings. Deleting readings from the UI does not remove an authentication account.

## API
| Route | Method | Behaviour |
|---|---|---|
| `/api/config` | GET | Public Supabase URL/key and configured status; never private keys |
| `/api/readings` | GET | Auth required; latest 90 owner readings |
| `/api/readings` | POST | Auth required; validates and upserts a manual daily reading |
| `/api/readings` | DELETE | Auth required; deletes all owner readings |

POST body: `{ "date": "2026-10-08", "sleep_minutes": 420, "screen_minutes": 245, "late_screen_minutes": 50 }`. Response is the saved record array. Errors return JSON with an error and suitable 400/401/413/503 status (upstream database failure is 502). Unsupported paths/methods return 404/405. Requests are same-origin; no permissive cross-origin policy is added. Configuration is not an authorization boundary.

## Device collection: next milestone, not implemented
| Platform | Sleep | Screen usage | Constraint |
|---|---|---|---|
| Web | Manual entries today | Manual entries today | Browser cannot read system-wide device usage or HealthKit |
| iOS / Apple Watch | Native HealthKit reader for authorized sleep samples | Native Family Controls / Device Activity feasibility work | Screen Time entitlement approval required; report access is privacy constrained. FamilyActivityData broad access is region/entitlement restricted; do not assume US totals can be exported to Supabase |
| Android | Native Health Connect reader for SleepSessionRecord | UsageStatsManager with user-enabled usage access | Both require permission and native implementation; avoid double-counting overlapping app intervals |

Start Android automatic import as a separate companion app and use iOS HealthKit sleep plus manual Screen Time totals until feasibility is confirmed. Request each permission with a purpose statement; show denied/revoked and last-sync states. Do not request access to browsing content, messages, or screenshots.

## Native ingestion design
Add devices, consent records, raw sleep sessions, and usage aggregates before enabling automatic sources. Each sample needs owner, device ID, source record ID, UTC start/end, source timezone, ingestion timestamp and deletion provenance. Deduplicate on owner/source/source-record ID. Merge overlapping asleep stages rather than summing them; exclude in-bed-but-awake intervals. Separate naps from overnight sleep. Define daily attribution by local wake date for sleep and local calendar date for screens. Mark unknown values as missing, not zero. Keep per-device screen totals separate; cross-device simultaneous activity needs an explicit aggregation policy. The current manual-only endpoint deliberately forces source=manual and is not yet a native import endpoint.

## Recommendation expansion
The initial rules support habit planning. Next, use rolling coverage-aware summaries, bedtime consistency and user-reported energy/stress to explain patterns. Do not label sleep-duration deficits as measured physiological recovery. Store ruleset version and provenance if recommendations are persisted. Validate any clinical claims before changing the product's scope. Support for teens needs age-specific sleep goals, consent and a separate product review; current version is adult-only.

## Production follow-up
- Exercise RLS with two real test users and verify account A cannot access account B with REST requests.
- Add session refresh, account deletion flow, cloud profile preferences, email delivery, throttling and monitoring without logging health payloads.
- Add stronger response headers/CSP, accessibility and mobile browser testing, retention controls and backup/restore checks.
- Add integration tests against Supabase and a Wrangler deployment dry run; commit a dependency lockfile and pin reviewed CI action versions.
- Native adapters, ingestion conflict handling, background synchronization and permission revocation tests.

## Verified references
- Cloudflare Workers static assets: https://developers.cloudflare.com/workers/static-assets/
- Supabase authenticated getUser: https://supabase.com/docs/reference/javascript/auth-getuser
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- HealthKit setup: https://developer.apple.com/documentation/healthkit/setting-up-healthkit
- Apple Screen Time entitlement: https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement
- Apple FamilyActivityData region constraints: https://developer.apple.com/documentation/familycontrols/familyactivitydata
- Android sleep sessions: https://developer.android.com/health-and-fitness/health-connect/features/sleep-sessions
- Android UsageStatsManager: https://developer.android.com/reference/android/app/usage/UsageStatsManager
- CDC sleep habits (including at least 30 minutes without electronic devices before bedtime): https://www.cdc.gov/sleep/about/index.html
