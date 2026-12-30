# 01 — React Migration & Swarm Build

> **Date:** 2026-12-30  
> **Project:** CIN & LLPIN Checker (`CIN_Checker_react`)  
> **Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS v4, Vitest

---

## You

Provided `FileSure_CIN_Checker_Implementation_Guide.md` and the complete design breakdown of the existing vanilla UI (`CIN_checker/index.html`, `styles.css`, `app.js`, `city.svg`, `favicon.svg`). Requested using `/swarm` to:
- Build the React + TypeScript + Vite + Tailwind CSS project with clean modular structure, ready for Vercel.
- Run testing and verification.
- Faithfully preserve the calm sage/emerald UI design (`#f5f8f7` ground, `#ffffff` surfaces, `#142f30` ink, `#006751` accent, `#189d88` focus ring), native `<dialog>` Format guide, `city.svg` desktop hero (hidden `<= 850px`), line-number editor with floating `Paste`, filter tabs, expandable `#eff8f4` detail rows with `<mark>` spans, pagination (`100` rows/page), mobile stacked cards, chunked processing with Stop control, and zero `innerHTML`/`dangerouslySetInnerHTML`.

## Antigravity

Split work cleanly across non-overlapping swarm workers:

| Worker | Responsibility | Key Outputs |
|---|---|---|
| `scaffold` | Configs, assets, Tailwind v4 tokens | `package.json`, `vite.config.ts`, `tsconfig*.json`, `vercel.json`, `index.html`, `src/main.tsx`, `src/index.css`, `public/favicon.svg`, `src/assets/city.svg` |
| `engine` | Pure TS validation engine & tests | `src/types/validation.ts`, `src/constants/*`, `src/validators/*`, `src/utils/inputProcessor.ts`, `src/utils/csvExport.ts`, `src/validators/__tests__/validators.test.ts` |
| `ui` | Modular React UI components | `Header.tsx`, `Hero.tsx`, `FormatGuideDialog.tsx`, `IdentifierInput.tsx`, `ResultsTable.tsx`, `ResultDetails.tsx`, `Footer.tsx`, `Icons.tsx`, `src/App.tsx` |
| `docs` | Project documentation | `README.md` |
| `verifier` | Build, tests, XSS & copy audit | Caught missing `src/vite-env.d.ts` (`TS2307` on `./index.css`), verified fix |

### Engineering Decisions Enforced
- **Zero DOM/React deps in validators**: Pure TypeScript functions for easy testing and auditability.
- **Structural vs. official verification**: `registryVerified: false` enforced in types and every return path; never claims "MCA verified," "company exists," or "active."
- **Exact error priority & spans**: Inline `<mark>` highlight offsets + `formatIssueMessage()` helper.
- **Preserved line numbers & duplicates**: Blank lines skipped while keeping original 1-indexed line numbers; duplicate entries tracked via `isDuplicate`, `duplicateOfLine`, `occurrenceCount`.
- **CSV & XSS safety**: Pure React JSX (zero `dangerouslySetInnerHTML`/`innerHTML`/`eval(`) and RFC-4180 CSV with formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`).

### Issue Caught & Fixed During Verification
- `verifier` flagged `tsc -b` error: `src/main.tsx(3,8): error TS2307: Cannot find module './index.css'` because `tsconfig.app.json` enables `noUncheckedSideEffectImports`.
- `scaffold` added `src/vite-env.d.ts` (`/// <reference types="vite/client" />`), resolving the build cleanly.

### Initial Verification Results
- `npm run build` (`tsc -b && vite build`): **PASS** (46 modules, 0 errors/warnings)
- `npm test` (`vitest run`): **PASS** (27/27 tests)
- Security & wording audits: **PASS**
