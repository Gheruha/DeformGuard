# 003 - Dark mode and UI refinement

## Purpose

Preserve the existing teal/slate design while making the website comfortable in
light and dark environments. Use shared shadcn/ui components and Lucide icons
for consistent controls, feedback, and empty states.

## Behavior

The header theme menu offers **Light**, **Dark**, and **System**. System is the
default and follows the operating system's preference. A selected preference
persists across page navigation and reloads in the same browser.

The menu uses a shadcn DropdownMenu radio group, a Tooltip, and Lucide sun, moon,
and monitor icons. Dashboard, loading, and not-found screens use Alert, Empty,
Separator, and Skeleton components alongside the existing Cards, Badges, and
Buttons. Shared color tokens define both palettes; the light teal/slate design
and dark decorative hero/CTA panels remain part of the visual direction.

This feature changes presentation only. Supabase queries, measurement availability,
and the health/readiness contracts remain unchanged.

## Implementation

`next-themes` 0.4.6 supplies the provider with `attribute="class"`,
`defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`, and
`storageKey="deformguard-theme"`. The root HTML element uses
`suppressHydrationWarning` for the theme attribute applied in the browser.
Theme colors live in `app/globals.css`.

## Acceptance checks

Run `npm run check` and `npm run build`, then check the browser behavior:

1. Select Light, Dark, and System from the header menu. Confirm the selected
   option and visible palette agree on `/`, `/dashboard`, and a not-found page.
2. Select Dark, navigate between pages, then reload. Repeat with Light. The
   explicit preference should remain selected and visible.
3. Select System and change the operating system appearance. The site should
   follow it without overwriting the saved System choice.
4. Open the menu with the keyboard, move between options, and choose one. Press
   Escape to close the menu and confirm focus returns to its trigger. Check
   visible focus and a readable tooltip in both palettes.
5. Check text, borders, alerts, empty states, icons, and loading placeholders in
   dark mode. Check a narrow phone viewport for overflow and reachable controls.
6. Confirm the dashboard still says “Insufficient data” when the catalog is
   connected. Verify `/api/health` remains HTTP 200 and `/api/readiness` retains
   its existing catalog status and `measurements: "not_configured"` behavior.

## Verification record

Verified locally on 9 December 2026:

- Lint, TypeScript, all five existing catalog-query tests, and the production
  build passed.
- Light and Dark choices persisted after reload. Dark mode stayed active when
  navigating to the dashboard and not-found page.
- System resolved to the browser's current light preference. Changing the
  operating system appearance while the page is open remains a manual check.
- Keyboard selection worked; closing the menu returned focus to its trigger.
- Home, dashboard, and not-found screens were visually inspected in both
  palettes. Dark loading placeholders were also inspected. The 390px mobile layout had no
  horizontal overflow and retained accessible navigation and theme controls.
- No browser warnings or errors occurred during home/dashboard theme checks.
- The dashboard continued to show Catalog connected and Insufficient data.

See [deployment.md](../deployment.md) for the hosted release record.

Suggested commit: `feat(ui): add dark mode and refine shadcn components`.
