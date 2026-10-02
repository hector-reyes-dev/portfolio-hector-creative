# Cursor hover contrast

## Goal
Make the custom cursor more visible over clickable accent-colored controls by enlarging it and switching to the theme's contrasting accent color on hover.

## Scope
- `src/styles/portfolio/custom-cursor.css`
- `src/features/custom-cursor/custom-cursor.test.ts`

## Task
- Increase hover scale and use the existing theme contrast token; update CSS contract coverage and run the focused test.

## Acceptance
- Hover enlarges the cursor noticeably beyond 120%.
- Hover color is high-contrast against accent buttons and works in light/dark themes.
- Existing interactive hover detection and reduced-motion behavior remain intact.
- Focused custom cursor tests pass.

## Evidence
- Test-first RED: the focused test failed before the CSS update (13 passed, 1 failed).
- GREEN: `pnpm exec vitest run src/features/custom-cursor/custom-cursor.test.ts` passed (14 tests).
- Review preflight was inspected but requires intended-untracked selection; workspace also contains unrelated user changes, so no review START was initiated.
