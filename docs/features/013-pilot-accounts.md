# Feature 013 — Pilot accounts and recent-radar preview

Branch: `feat/pilot-accounts`, based on `9741c85`.
Suggested commit: `feat(auth): protect the pilot and add account reports`.

## User experience

The home page remains public. Opening the pilot requires a confirmed Supabase
email account. `/login` and `/register` provide password login, account creation
and password recovery. A safe return destination preserves a requested case or
the recent-research page through login. The header's user icon opens a shadcn
menu containing **My reports**, **Open pilot** and **Log out** for signed-in
users, or **Log in** and **Create account** for visitors.

“My reports” uses the existing private investigations and immutable evidence
snapshots. There is no second report table and no ownership migration.
`/reports` is an alias for `/investigations`.

The pilot links to `/dashboard/recent`, showing the actual coherence figure from
the 8–20 November 2026 Sentinel-1C pair. It displays the acquisition window,
processing source, raster SHA-256, median coherence and unfinished validation
steps. The image is served through a protected, uncached API route and is included
in Vercel's file trace. It is not stored under `public/` or passed through the
public Next.js image optimizer. This preview is not a displacement time series;
no 2025 or 2026 measurements are inserted into the reviewed archive.

## Access boundaries

- `@supabase/ssr` 0.12.7 stores browser sessions in cookies and uses PKCE for
  email-return flows. Existing localStorage sessions may require logging in again.
- `proxy.ts` refreshes cookies and verifies the user before sending an early
  login redirect. This avoids streaming a 200 response from a loading boundary.
- Protected server pages and API handlers independently verify with `getUser()`;
  they do not authorize a decoded cookie or trust `getSession().user`.
- Accounts must have a confirmed email and must not be anonymous Auth users.
  The verified session token is forwarded to the observation query, so RLS runs
  as that user. The publishable key alone does not grant pilot access after the
  database migration.
- Observation, history, readiness and image endpoints return 401 without data
  when signed out. `/api/health` and the non-scientific region catalog stay public.
- Cookie-bearing responses and auth redirects are uncached. Logout deletes the
  local session and uses a full navigation; other protected tabs react to signout.
  A restored browser history page reloads to re-check access.
- Safe return paths are limited to known pilot/report routes. Callback errors
  expose no provider response, token or email address.
- `20261211153308_require_pilot_accounts.sql` revokes anonymous observation SELECT
  and adds restrictive registered-user policies alongside the original published
  dataset and mask policies. Anonymous Auth sessions and missing anonymous claims
  fail closed. Existing report owner policies and immutable snapshots remain.

## Hosted setup and deployment order

The application changes and database migration are **not deployed by this feature
work**. The production database still has the preceding public observation read
policies until the migration is applied. Local route protection does not imply
that the hosted Data API is already private.

On 11 December, Supabase's URL settings were inspected and corrected. The Site
URL was `http://localhost:3000` with no redirects; it is now
`https://deformguard.vercel.app`. These entries were saved and read back:

- `https://deformguard.vercel.app/auth/callback**`
- `http://localhost:3000/auth/callback**`
- `http://localhost:3011/auth/callback**`
- `https://deformguard.vercel.app/investigations`
- `http://localhost:3011/investigations`

The callback suffix accommodates the safe `next` query and recovery query. The
legacy investigation destinations support the preceding production application.
No wildcard Vercel hostname is allowed. Add a specific trusted preview hostname
before testing email callbacks on that preview.

1. Test the branch locally, then commit and deploy the application through the
   normal PR workflow. Verify login, reports and a signed-in catalog read.
2. Apply **only** the new account-access migration to the hosted project after
   the cookie-aware app is ready. Applying it before the app would break its old
   anonymous server reads. Do not reset the database or reimport the release.
3. Check signed-out HTTP access and direct Supabase anonymous access; then check
   signed-in history reads and report creation again. The release must still have
   nine cells, 3,204 observations and 90 missing values.
4. Verify confirmation and password-reset emails end to end. Supabase's default
   sender only supports project-team recipients; public registration requires
   custom SMTP or a Send Email hook. Do not disable email confirmation to avoid
   configuring delivery. See [Supabase email delivery](https://supabase.com/docs/guides/auth/auth-smtp).

The hosted security advisor reports leaked-password protection is disabled.
This pre-existing notice is separate from row permissions; see
[password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
No credentials were created, read from the browser, or added to the repository.

## Verification

- `npm run check`: lint, type generation/checking and 38 tests passed.
- Isolated PostgreSQL tests: registered reads, guest/anonymous denial, publication
  and mask filters, owner isolation, immutable evidence, real-release counts and
  evidence exports passed. The test database never connects to hosted Supabase.
- Local signed-out HTTP checks: all 13 pass, including direct case URLs and image.
- Production build passed; the protected PNG is present in the route's build trace.
- Browser: direct pilot URL reached login; account menu and registration form
  rendered correctly in the existing dark theme.
- Live signed-in report/logout flow, fresh email confirmation/recovery, mobile
  layout and post-deployment checks remain acceptance steps. Unit fixtures do
  not prove actual email delivery or a real user's session lifecycle.

Commands (Node 24; `PG_BIN` only needed when PostgreSQL is not on PATH):

```bash
npm run check
npm run build
PG_BIN=/opt/homebrew/opt/postgresql@16/bin bash scripts/test-database.sh
npm run demo:check -- --url http://localhost:3011
git diff --check
```

`demo:check` now checks public pages plus **denial** of signed-out pilot access.
For all nine reviewed histories, `--authenticated` uses a valid session cookie
from the private `DEFORMGUARD_TEST_COOKIE` environment variable. It is never
printed or committed; don't paste it into chat or put it in command arguments.
The two modes are separate checks, and neither replaces browser acceptance.

### Manual acceptance

1. In a private window, open `/dashboard/recent` and a saved case URL. Both must
   lead to login, with the original destination preserved through registration.
2. Register with a mailbox you control and open its confirmation in the same
   browser. Confirm the pilot opens. If opened elsewhere, return to login after
   email confirmation. Test invalid password and expired-link error states.
3. Open the user menu → My reports. Reopen an existing report and create a new
   investigation from a historical cell. Another account must not see it.
4. Open the research preview. Confirm the figure loads and all research labels
   remain visible. Historical dates and measurements must still end in 2024.
5. Log out, revisit the pilot with Back, reload, and open the direct image URL.
   No pilot content should become accessible without signing in again.
6. Request password recovery, open its email in the same browser, set the new
   password yourself, then sign out and log in with it.
7. Repeat navigation and the user menu at phone width, with keyboard, light and
   dark themes. Do not record account credentials or reset links in demo footage.

### Commit handoff

Review the diff, stage only this feature and its documentation, then commit:

```bash
git add app components/account-menu.tsx components/account-page.tsx \
  components/site-header.tsx components/investigations/auth-panel.tsx \
  components/investigations/auth-provider.tsx components/investigations/workspace.tsx \
  lib/auth-navigation.ts lib/supabase/browser.ts lib/supabase/server.ts \
  lib/observation-query.ts lib/pilot-query.ts proxy.ts next.config.ts \
  package.json package-lock.json assets/research \
  scripts/demo scripts/data/release-test-sql.mjs scripts/test-database.sh \
  supabase/migrations/20261211153308_require_pilot_accounts.sql supabase/tests \
  tests/auth-access.test.ts tests/demo-check.test.ts tests/observation-query.test.ts \
  README.md CONTRIBUTING.md docs/features/013-pilot-accounts.md \
  docs/architecture.md docs/deployment.md docs/demo/walkthrough.md
git diff --cached --stat
git commit -m "feat(auth): protect the pilot and add account reports"
```
