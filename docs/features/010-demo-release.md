# Demo verification and handover

Branch: `chore/demo-release`, based on production merge `2804299`.
Suggested commit: `chore(demo): add release checks and presentation materials`.

## Purpose

A healthy server is insufficient for a demonstration: it may serve an older
application, the wrong dataset, or incomplete histories. `npm run demo:check`
checks the actual public application and all observations in the reviewed Umka
release. The accompanying materials explain the delivered workflow and its
remaining validation needs.

## Run the check

Use Node 24, installed dependencies and the repository's reviewed release files:

```bash
npm run demo:check -- --url http://localhost:3011
npm run demo:check -- --url https://deformguard.vercel.app
# Machine-readable output, without npm's command banner:
node --import tsx scripts/demo/verify.ts --url https://deformguard.vercel.app --json
```

Fifteen checks cover home, archive and Cases shells; health and readiness;
dataset identity/hash, units/sign and native footprints; and all nine histories.
The checker verifies 3,204 dates/values, retaining the release's 90 missing
values. It rejects altered/truncated/reordered histories and missing-to-zero
substitution. Dates, missing values and zeros match exactly. Other numbers allow
at most `1e-10` mm for JSON decimal serialization: the live API may emit fewer
digits than the local JSON, for example `-0.484024047851562` versus
`-0.4840240478515625`. This is not a scientific uncertainty or change to the data.

The local release file must match its approved SHA-256 before requests begin.
Requests are read-only, uncached and bounded to 15 seconds each. Histories use
at most three concurrent requests. There are no automatic retries or sign-ins.
Any failure exits nonzero and prints its check name. Network failure is not
reported as a data-integrity pass. Reports contain no private case contents.

Pass an origin, without credentials or URL query parameters. HTTPS is required
except for local loopback HTTP. Redirects/protection pages fail explicitly;
verify a protected preview through the authenticated deployment tools/browser,
or run against the public origin. Do not disable deployment protection to make
the checker pass. No new dependency, environment variable or migration is used.

## Verification

`npm run check` passed lint, TypeScript and all 34 application tests. New
tests exercise an older release missing Cases, changed measurements, preserved
missing values, decimal serialization, protection redirects and unsafe URL
inputs. A clean Node 24 production build is run outside the active dev server's
build directory and passed. All 15 live checks passed locally and in production
at `2804299`. An earlier network timeout was reported as failure, followed by a
successful explicit rerun. See the run results in [deployment.md](../deployment.md).

A pass verifies public HTTP responses and reviewed data, not browser rendering,
authentication, private writes, actual download completion, email redirects or
scientific validity. Feature 009 records signed-in browser acceptance against
the hosted database and the remaining manual export/redirect checks.

## Handover materials

- [Walkthrough and submission checklist](../demo/walkthrough.md): three-minute
  sequence, expected values, preflight, recording and fallback steps.
- [Pitch](../demo/pitch.md): five-minute speaker script, six-slide content outline
  and questions to rehearse.
- [Business model](../demo/business-model.md): SWOT and PESTEL linked to a nine-part
  canvas and a proposed pilot-validation exercise.

These are repository documents. A slide deck and demo video have not been
generated, and no organizer submission has been made. Commercial and engineering
claims remain hypotheses until independently tested. The November brief is
background context; its proposed rankings/ML are not represented as delivered.
