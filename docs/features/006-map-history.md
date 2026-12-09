# 006 — Native-cell map and displacement history

Branch: `feat/map-history`, based on `f7a69dd`. Implemented 9 December 2026.

## Behavior

The dashboard reads the published regional archive from Supabase. Leaflet shows
the nine original 0.01° cell footprints near Umka, with OpenStreetMap context and
visible attribution. Selecting a rectangle, cell button or shadcn Select updates
the history and quality panel. Cell 05 is selected initially.

The shadcn/Recharts scatter chart plots finite cumulative LOS estimates at their
actual UTC acquisition dates. It preserves zero and does not connect, smooth or
fill missing observations. The zero line represents the source reference, not a
safety threshold. A paginated shadcn table exposes every acquisition date, with
missing values explicitly labelled. Dates span 28 January 2016–27 February 2024.

Quality fields show the provider mask, mean coherence, network gaps and inversion
residual RMS without inventing confidence classes. The source panel links the
CEDA catalogue and OGL v3, and retains attribution, frame and reference area.
The archive supports regional retrospective inspection only; road priorities
remain unassessed. The original cumulative product is not interchangeable with
later filtered or plate-adjusted velocity products.

## Implementation and failure behavior

The server loads the published catalog; interactive clients request a history
pinned to that dataset ID. Old requests are aborted and ignored after selection
changes. Responses must match the selected dataset/cell, full epoch count,
strictly ordered real dates, finite-or-null values and archive endpoints.
Requests time out after 16 seconds and expose a retry button without fixtures.

Map and chart libraries load only in the browser. The independent cell selector
continues to work if the map fails. Tile failures show a message while retaining
the cell footprints. Browser requests use normal OpenStreetMap caching and do
not bulk-download or prefetch tiles; the external basemap is not an offline
guarantee. A map error boundary preserves the rest of the explorer.

The existing teal palette and saved light/dark/system themes remain. New shadcn
primitives are Select, Tabs, Table and Chart; actions use Lucide icons. The
keyboard-accessible selector and value table provide alternatives to map and
chart interactions. No schema migration or new credentials are required.

TypeScript excludes copied generated filenames containing spaces only inside
`.next/` (for example `routes.d 2.ts`). These local duplicates reappeared during
verification and redeclared Next.js global types. Canonical generated route
files and all application source remain checked. The setting does not delete
files or claim to fix the process creating those copies.

## Test

Use Node 24, stop any development server before building, then run:

```bash
npm run check
npm run build
npm start
```

Open `/dashboard`:

1. Expect nine cells, 356 dates and a clearly historical 2016–2024 archive.
2. Cell 05 has 347 finite values and nine missing. Cell 01 has 344 finite values
   and 12 missing. Both show a 96-day longest acquisition gap.
3. Select cells using the map, buttons and dropdown. Rapidly change selections;
   the title, quality and loaded history must agree with the final selection.
4. Open Table and page forwards/backwards. The first Cell 05 value is 0.00 mm
   on 28 January 2016. Zero is available; nulls are shown as missing.
5. Test the dropdown and tabs using the keyboard. Switch themes and reload.
   Test narrow/mobile layouts, including scrolling the table horizontally.
6. With the page loaded, block the history request in browser developer tools
   and select another cell: expect an error with Retry history. Unblock and
   retry. Block the tile host separately: selectors/history must remain usable.
7. Check `/api/readiness` and both observation endpoints against the hosted URL.

Automated verification: lint, TypeScript, 13 JavaScript tests and the Node 24
production build. Display tests cover real elapsed time, zero/null preservation,
mismatched selections, truncated histories, impossible/duplicate dates and
nonfinite values. Existing API tests cover unavailable/malformed responses.

Browser verification: map click, button and dropdown selections; chart render;
table paging; light/dark palettes; theme persistence on reload; narrow layout
without page overflow. No browser console warnings/errors were observed.
The public Vercel deployment also passed keyboard dropdown/tab checks and the
API checks (nine cells, all 356 dates and nine missing for Cell 05). Network-
blocking checks remain manual acceptance checks. See [the deployment record](../deployment.md).

## Commit

```bash
git add app/dashboard/page.tsx app/globals.css app/page.tsx components/archive \
  components/ui/chart.tsx components/ui/select.tsx components/ui/table.tsx \
  components/ui/tabs.tsx lib/archive-view.ts tests/archive-view.test.ts \
  package.json package-lock.json tsconfig.json README.md docs/roadmap.md docs/deployment.md \
  docs/features/006-map-history.md
git diff --cached --check
git diff --cached --stat
git commit -m "feat(explorer): add native-cell map and displacement history"
```

References: [Leaflet 1.9.4](https://leafletjs.com/reference-1.9.4.html),
[shadcn Chart](https://ui.shadcn.com/docs/components/chart),
[Recharts ScatterChart](https://recharts.github.io/en-US/api/ScatterChart/),
[OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/).
