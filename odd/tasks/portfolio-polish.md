# Tasks — portfolio-polish

**Goal:** Apply the requested portfolio adjustments: simplify project presentation, add a fourth clearly fictional placeholder card, label experiments, animate image entrance on load/focus, and add a primary-color custom cursor.

**Scope:** `src/components/molecules/ProjectShowcase.astro`, `src/components/molecules/ProjectCard.astro`, `src/components/organisms/ProjectsSection.astro`, `src/components/organisms/ExperimentsSection.astro`, project content in `src/lib/core/site-content.ts`, relevant `src/features/` initializers/tests, `src/styles/portfolio/` and `src/styles/components/`.

**Decisions / constraints:**
- Organic Driven Development (ODD), not SDD; the user explicitly confirmed the new project may be invented because the portfolio is unpublished and will be replaced with real projects.
- Remove inline padding from `.project-showcase__copy`; omit descriptions from project cards while retaining descriptions for case details.
- Add one fourth card as a clearly marked fictional placeholder, without fabricating a documented case study.
- Add a visible H3 titled “Experimentos” immediately before the demo grid; preserve section labeling and update semantic tests.
- All eligible site images and image-like media animate into view left-to-right at initial page load and on window focus, then restore their normal presentation. Respect reduced motion and avoid disturbing existing reveal behavior.
- Custom cursor: circle in the primary accent color; while over interactive/hoverable content, use 30% opacity and 120% size. Gate to fine pointer/hover-capable devices and preserve native cursor behavior where unsupported; support reduced motion.
- No new dependencies. Technical artifacts remain English; user-facing visible heading/copy follows the site's Spanish convention.
- TDD strict mode is not configured per project exploration. Test runner: `pnpm test` (Vitest); project check command: `pnpm agent:test` (`pnpm check && pnpm build`).
- No commit, push, PR, or merge without explicit user authorization.

## Work units

- [x] 1. Update project presentation: remove showcase padding, remove card descriptions, add the fourth fictional placeholder, and cover markup/data behavior with focused tests. Route: delegated writer. Verification: PASS 12 files/136 tests; PASS `pnpm check` (0 errors, 0 warnings; 33 existing deprecation hints). Placeholder inert/unlinked and explicitly fictional. No commit.
- [x] 2. Make the experiments H3 visible and update heading semantics tests. Route: delegated writer. Verification: PASS 12 files/136 tests; PASS `pnpm check` (0 errors, 0 warnings; 33 existing hints). Visible “Experimentos” H3 remains directly before demo grid and is the accessible section label. No commit.
- [x] 3. Implement accessible image entrance replay and primary-color custom cursor with reduced-motion/pointer safeguards and focused tests. Route: delegated writer. Independent verification found stagger-variable mismatch and missing cursor top/left anchors; delegated repair added CSS-property contract tests and viewport-origin anchor test. Post-repair verification: PASS 14 files/160 tests; PASS `pnpm check` (0 errors, 0 warnings; 33 existing hints). Visible `<img>` and `[role="img"]` targets indexed once; aria-hidden excluded. Replay occurs on load and blur→focus. Cursor fine-hover-only; interactive targets opacity .3 and scale 1.2. No commit.
- [x] 4. Run independent final checks and inspect resulting diff; report browser-only checks. Route: delegated verifier. `pnpm test`: 14 files/160 tests passed. `pnpm agent:test`: Astro check 0 errors/0 warnings (33 existing hints); Astro build complete (1 page; existing empty-content collection glob warnings). Read-only diff review confirmed paths in scope. No commit.

## Evidence / progress

- User confirmed “Inventalo” and clarified that the site is unpublished and the invented item will be replaced with real projects. The fourth item remains an explicitly marked fictional inert placeholder, not a documented case.
- Existing showcase sizing tests prohibit adding keyframes to their checked project panel CSS; entrance animation lives in a separate stylesheet.
- Work unit 1 complete. Focused suite 12 files/136 tests; `pnpm check` pass, with 33 existing deprecation hints. Dead `.card__desc` CSS remains as a harmless unused rule.
- Work unit 2 complete. Focused suite 12 files/136 tests and `pnpm check` pass. Visible heading uses `.subsection-title`; spacing is a literal equivalent because project tests reject the existing token-name substring in this stylesheet.
- Work unit 3 repair completed. Independent verifier initially found that JS wrote a data attribute while CSS read a custom property, and the fixed cursor lacked top/left anchoring. The worker corrected both and added regression checks tying the JS-written custom property to CSS and asserting viewport-origin anchors. Post-repair: 14 files/160 tests and `pnpm check` pass.
- Final independent verification passed `pnpm test` (14 files/160 tests) and `pnpm agent:test` (check/build). Build emitted only pre-existing empty content collection warnings; status was unchanged across checks.
- Native review: candidate selected including all seven intended untracked implementation/tracker files; native medium-risk review reached approved and exact acknowledgement completed. Receipt authority burned; delivery remains ordinary repository policy. Non-blocking advisory findings R3-001 (`src/features/custom-cursor/init.ts:44-52`) and R3-002 (`src/features/image-entrance/init.ts:26-28`) were recorded; no correction opened.
- During native inspect, the provider required managed-assets sync; the exact continuation ran and reported two global files changed: `/Users/hectorreyes/.pi/agent/settings.json` and `/Users/hectorreyes/.pi/agent/npm/package.json`. These are outside the project and were not inspected or reverted.
- Browser-only behavior was not verified: visual timing/stagger and focus replay, cursor visibility/follow/hover on a fine-pointer browser, cursor layering over dock/window, and visual spacing/card appearance. The placeholder uses neutral fill; `.card__desc` remains an unused CSS rule; cursor also hides the I-beam over text fields.
