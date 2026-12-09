# 001 - Next.js website and pilot workspace

## Purpose

Put the first DeformGuard website online and prove the connection to the pilot
catalog while preserving the distinction between project setup and monitoring
evidence. The interface introduces the Umka use case and makes the current lack
of measurements visible.

## Delivered behavior

- A responsive home page describing the planned observation-to-inspection flow.
- A pilot workspace at `/dashboard`, with map, priorities, and displacement-history
  empty states.
- Umka catalog details read from Supabase using a typed SDK query.
- Separate missing-configuration, failed-connection, missing-row, and connected
  states, plus a refresh action.
- Liveness and catalog-readiness endpoints.
- Shared shadcn/ui button, badge, and card components, plus page navigation and
  a consistent visual style.

The app does not draw a real map, invent a chart, rank assets, authenticate users,
or call the Python server in this feature. These limits are visible in the UI.

## Configuration and data

The application runs from the repository root with Node 24, Next.js 16,
TypeScript, React 19, Tailwind CSS 4, and shadcn/ui. The dependency lockfile is
the reproducible install source.

Required for the connected state:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Only modern publishable keys are accepted. HTTP URLs are accepted only for
localhost; remote connections require HTTPS. The query rejects partial or
invalid configuration before making a request. No secret/service-role key is
required. See [feature 002](002-supabase-foundation.md) for the table and policies.

The Supabase query selects `id,name,country,asset_focus` for `id = 'umka'` and has
a six-second abort timeout. It bypasses cached fetches. Invalid results, access
errors, and network failures yield a generic unavailable state rather than
exposing raw connection diagnostics. Static pilot context may still be shown
with the connection state labelled.

## HTTP contract

| Route | Success | Failure/limitation |
| --- | --- | --- |
| `GET /api/health` | 200, `status: "ok"`, `application: "deformguard"` | Does not check Supabase |
| `GET /api/readiness` | 200, `catalog: "connected"` | 503 for other catalog states |

Readiness also returns `application: "deformguard"` and
`measurements: "not_configured"`. Both responses use `Cache-Control: no-store`.
A 200 readiness result confirms the catalog only.

## Acceptance checks

Run `npm run check` and `npm run build`. Unit tests cover:

- No request when configuration is absent or invalid.
- Rejection of privileged keys and unsafe remote HTTP URLs.
- A successful typed Umka lookup with a timeout signal and uncached fetch.
- Empty results versus permission/network failures.
- Invalid catalog rows never being reported as connected.

Manual browser checks:

1. Open `/`, follow “Explore the pilot,” and navigate back with the header link.
2. Confirm that the dashboard shows the correct catalog identity and connection
   state, with “Insufficient data” still present.
3. Use “Refresh connection”; confirm the pending label appears and the button
   becomes available again when the request finishes.
4. Check a narrow phone viewport and a desktop viewport for overflow, readable
   labels, and usable links/buttons.
5. Use Tab and Enter to navigate the page; verify visible focus and a usable
   skip-to-content link.
6. In local development only, remove both configuration values, restart, and
   expect “Awaiting connection” with HTTP 503 at `/api/readiness`.
7. Test a deliberately wrong publishable key in local development and expect
   “Connection unavailable,” HTTP 503, and no credentials/raw SQL in responses.
8. Restore valid configuration and confirm `/api/readiness` returns 200 with
   `catalog: "connected"` and `measurements: "not_configured"`.

Repeat the normal path on Vercel after deployment. A successful local build
alone does not verify the deployed environment or Supabase connectivity.

## Next dependency

A source-licensed, reviewed dataset with dated locations and quality metadata
is needed before map/time-series work can show real observations. See the
[roadmap](../roadmap.md).

Suggested commit: `feat(web): add Next.js pilot workspace with Supabase status`.
