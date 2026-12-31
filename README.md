<p align="center">
  <img src="./public/favicon.svg" width="52" height="52" alt="CIN & LLPIN Checker logo">
</p>

<h1 align="center">CIN &amp; LLPIN Checker</h1>

<p align="center">
  Validate and decode Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs) in bulk—entirely in the browser.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-142f30?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-142f30?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-6-142f30?style=flat-square&logo=vite&logoColor=646CFF" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-142f30?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4">
  <img src="https://img.shields.io/badge/Vitest-27%20passing-006751?style=flat-square&logo=vitest&logoColor=white" alt="Vitest 27 passing">
  <img src="https://img.shields.io/badge/Deploy-Vercel-006751?style=flat-square&logo=vercel&logoColor=white" alt="Deployed on Vercel">
</p>

<p align="center">
  <a href="https://cin-checker-ivory.vercel.app/"><strong>Live Demo</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/PremBorde/CIN_Checker"><strong>Repository</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#validation-rules"><strong>Validation Rules</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#local-development-testing--deployment"><strong>Quick Start</strong></a>
</p>

---

## Overview & Scope

CIN &amp; LLPIN Checker is a pure client-side React + TypeScript web application built for chartered accountants, corporate lawyers, and business owners who need to inspect lists of Indian company and LLP identifiers quickly without uploading data to a server.

> **Important scope note:** Structural validation checks **format and encoded fields only** (`registryVerified: false` on every result). For **Maharashtra** identifiers, the app also performs an optional client-side lookup against a local **2026-12-30 MCA CSV snapshot** (`555,592` records) and clearly labels every result as a snapshot match—never as a live MCA query.

## Maharashtra MCA Snapshot Lookup (Static Hash Sharding)

To support real entity lookups on a **100% static Vercel deployment with zero backend or database**:

- **Source CSVs (kept local, gitignored):** `company_master_data_2026-12-30.csv` (`384,709` rows, `126.5 MB`) and `llp_master_data_2026-12-30.csv` (`170,883` rows, `37.0 MB`) — **100% of rows indexed, `0` skipped**.
- **Pre-processing ([`scripts/build-mca-index.mjs`](./scripts/build-mca-index.mjs)):** Drops bulky/redundant columns (full street addresses, capital amounts, repeated state string) and stores compact JSON tuples (`67.33 MB` total across 200 files).
- **Uniform hash sharding:** Partitions records into `100` shards per dataset (`public/data/cin/00.json`–`99.json` and `public/data/llp/00.json`–`99.json`) by the **last 2 digits** of the CIN/LLPIN.
- **Lazy loading + in-memory cache ([`src/utils/mcaSnapshotLookup.ts`](./src/utils/mcaSnapshotLookup.ts)):** When checking or expanding a row, the browser fetches **only that single shard** (~30–110 KB gzipped), performs an `O(1)` lookup, and caches it in a `Map`. Non-Maharashtra CINs skip fetching and clearly display *Outside Maharashtra snapshot scope*.

To rebuild the shards from updated local CSVs:

```bash
node scripts/build-mca-index.mjs
```

## Features & UX

- **Bulk chunked processing:** Handles 5,000+ lines using non-blocking chunked execution with a live progress indicator and a **Stop** control.
- **Structured input editor:** Synced monospace line-number gutter, live line count, one-click clipboard **Paste** button (with graceful fallback), outlined **Try with samples** buttons (`MH Real Data`, `Valid CINs`, `LLPINs`, `Mixed Identifiers`, `Edge Cases`), and `Ctrl+Enter` / `Cmd+Enter` shortcut to run checks.
- **Input normalization:** Trims leading/trailing whitespace and uppercases ASCII letters while preserving `originalInput` and original 1-indexed line numbers across skipped blank lines. Internal spaces and punctuation are never silently stripped.
- **Inline error & warning clarity:** Highlights exact invalid character spans inline (`<mark>`), reports each error with position, found value, and expected rule, and flags duplicate entries with a reference to the first occurrence.
- **Filter tabs & pagination:** Filter results by `All`, `Valid`, `Invalid`, `Warnings`, or `Duplicates` with live counts and accessible `aria-pressed` states, paginated at 100 rows per page.
- **Expandable detail inspector:** Click any identifier to expand its line number, full issue messages, duplicate notice, LLPIN missing-hyphen suggestion, 6-part CIN breakdown, and one-click **Copy**.
- **Formula-safe export:** Copy a plain-text batch summary (**Copy summary**) or download results as an RFC-4180 CSV (**Export CSV**) that neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`).
- **Built-in Format Guide:** Accessible from the header via a native `<dialog>` modal (`Esc` or backdrop click to close) summarizing CIN anatomy, LLPIN format, and official MCA verification links.
- **Responsive & accessible:** Clean desktop ledger table that reflows into stacked single-column cards on viewports `<= 850px`, `>= 44px` mobile tap targets, `16px` editor/body text, icons + labels (never color alone), visible focus rings (`#189d88`), and `role="status"` announcements.
- **Client-side privacy & security:** Zero backend, zero network requests, and pure React JSX rendering (no `dangerouslySetInnerHTML`, no `innerHTML`).

## Tech Stack & Project Structure

- **UI:** React 19, TypeScript, Tailwind CSS v4
- **Build & Dev:** Vite
- **Testing:** Vitest (`27/27` tests passing)
- **Deployment:** Pure static SPA configured for Vercel via `vercel.json`
- **No unnecessary bloat:** No Redux, Next.js, database, server, or runtime LLM dependencies

Validation logic lives in pure TypeScript modules under `src/validators/`, `src/constants/`, and `src/utils/`, completely decoupled from React components and the DOM.

```text
CIN_Checker_react/
├── public/
│   ├── data/
│   │   ├── cin/00.json–99.json
│   │   ├── llp/00.json–99.json
│   │   └── meta.json
│   └── favicon.svg
├── scripts/
│   └── build-mca-index.mjs
├── src/
│   ├── assets/
│   │   └── city.svg
│   ├── components/
│   │   ├── Footer.tsx
│   │   ├── FormatGuideDialog.tsx
│   │   ├── Header.tsx
│   │   ├── Hero.tsx
│   │   ├── Icons.tsx
│   │   ├── IdentifierInput.tsx
│   │   ├── ResultDetails.tsx
│   │   └── ResultsTable.tsx
│   ├── constants/
│   │   ├── companyTypes.ts
│   │   ├── samples.ts
│   │   └── stateCodes.ts
│   ├── types/
│   │   └── validation.ts
│   ├── utils/
│   │   ├── csvExport.ts
│   │   ├── inputProcessor.ts
│   │   └── mcaSnapshotLookup.ts
│   ├── validators/
│   │   ├── __tests__/
│   │   │   └── validators.test.ts
│   │   ├── cinValidator.ts
│   │   ├── identifierParser.ts
│   │   └── llpinValidator.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json
└── vite.config.ts
```

Data flow: `paste → split lines (preserve line numbers) → normalize → detect CIN / LLPIN / Foreign / Unknown → validate segments & track duplicates → render results`

## Validation Rules

### Input normalization & batch handling

- **Original vs. normalized:** Both `originalInput` and `normalizedInput` are preserved on every result.
- **Normalization policy:** Leading and trailing whitespace is trimmed and ASCII letters are uppercased. Internal spaces and punctuation are **not** silently removed.
- **Line numbers:** Blank lines are skipped from result generation while original 1-indexed line numbers from the pasted text are preserved.
- **Duplicates:** Duplicate lines are retained (each line receives its own result) and flagged with duplicate metadata (`isDuplicate`, `duplicateOfLine`, `occurrenceCount`).
- **Batch isolation:** One malformed row never fails the rest of the batch.

### CIN format (21 characters)

Example: `U72900KA2020PTC134567`

| Positions | Length | Segment | Rule |
| --- | ---: | --- | --- |
| 1 | 1 | Listing indicator | `L` (Listed) or `U` (Unlisted) |
| 2–6 | 5 | Industry / NIC segment | 5 ASCII digits |
| 7–8 | 2 | State / registrar code | 2 ASCII letters; checked against the lookup table below |
| 9–12 | 4 | Incorporation year | 4 ASCII digits |
| 13–15 | 3 | Company-type code | 3 ASCII letters; decoded against the lookup table below |
| 16–21 | 6 | ROC registration number | 6 ASCII digits |

**Validation order (deterministic priority):**

1. Exact length (21 characters) — stops segment decoding if length is wrong.
2. Listing indicator (`L` / `U`).
3. 5-digit industry / NIC segment.
4. 2-letter state / registrar segment.
5. 4-digit year segment.
6. 3-letter company-type segment.
7. 6-digit ROC registration number segment.
8. State / jurisdiction code recognition.
9. Company-type classification.
10. Application-level plausibility checks (clearly labeled as warnings, never official MCA rules).

### Structural validity vs. unrecognized codes vs. plausibility checks

- **Invalid (structural or syntax error):** Fails required length, character class, or state/jurisdiction recognition (e.g., 20/22-character CIN, invalid listing letter, non-numeric year/NIC/ROC segment, unknown state code such as `ZZ`).
- **Structurally valid — classification unrecognized:** Passes 21-character syntax and state checks, but uses an unfamiliar 3-letter company-type code (e.g., `XYZ`). It is not rejected as malformed; instead it is surfaced for review.
- **Application-level plausibility checks (warnings, not official MCA rules):** Checks such as future incorporation years (e.g., `2099`), `L` (listed) paired with `PTC`/`OPC`, or 2026 registrar codes used with a pre-2026 year are reported clearly as warnings rather than claiming official MCA rejection.

### LLPIN format (strict `AAA-0000`)

Example: `AAB-1234`

- Regex: `^[A-Z]{3}-[0-9]{4}$` (3 ASCII letters, required hyphen, 4 ASCII digits).
- If an input matches `^[A-Z]{3}[0-9]{4}$` (missing hyphen), it fails strict format and includes a suggested corrected form (`AAA-0000`).
- **No inferred fields:** Listing status, state, incorporation year, NIC code, and company type are **not** encoded in an LLPIN and are displayed as `Not applicable` / `Not encoded`.

## Verified Lookup Tables & Sources

### State and registrar codes

- **States & Union Territories:** `AN` Andaman and Nicobar, `AP` Andhra Pradesh, `AR` Arunachal Pradesh, `AS` Assam, `BR` Bihar, `CH` Chandigarh, `CT` Chhattisgarh, `DN` Dadra and Nagar Haveli, `DD` Daman and Diu, `DL` Delhi, `GA` Goa, `GJ` Gujarat, `HR` Haryana, `HP` Himachal Pradesh, `JK` Jammu and Kashmir, `JH` Jharkhand, `KA` Karnataka, `KL` Kerala, `LH` Ladakh, `LD` Lakshadweep, `MP` Madhya Pradesh, `MH` Maharashtra, `MN` Manipur, `ML` Meghalaya, `MZ` Mizoram, `NL` Nagaland, `OR` / `OD` Odisha, `PY` Puducherry, `PB` Punjab, `RJ` Rajasthan, `SK` Sikkim, `TN` Tamil Nadu, `TG` / `TS` Telangana, `TR` Tripura, `UP` Uttar Pradesh, `UR` / `UT` Uttarakhand, `WB` West Bengal.
- **Registrar codes:** `PN` Pune (Maharashtra), `TZ` Coimbatore (Tamil Nadu).
- **Codes reported from 16 February 2026:** `DC` Delhi, `UW` Uttar Pradesh, `MR` Maharashtra, `ME` Maharashtra, `WR` West Bengal. Using one of these with an incorporation year before `2026` emits a warning rather than an error.

### Company type codes

| Code | Label |
| --- | --- |
| `PTC` | Private limited company |
| `PLC` | Public limited company |
| `OPC` | One Person Company |
| `PLN` | Public limited Nidhi company *(confirmed across 3,001 Maharashtra MCA rows)* |
| `GOI` | Central government company |
| `SGC` | State government company |
| `NPL` | Not-for-profit (Section 8) company |
| `FTC` | Private subsidiary of a foreign company |
| `FLC` | Public company, FLC category *(provisional label)* |
| `GAP` | Public company, GAP category *(provisional label)* |
| `GAT` | Private company, GAT category *(provisional label)* |
| `ULL` | Public unlimited company |
| `ULT` | Private unlimited company |

Secondary sources disagree on `FLC`, `GAP`, and `GAT`; their labels are kept intentionally general pending confirmation against official MCA records.

### What is NOT whitelisted

- **NIC / industry codes (positions 2–6):** Only checked for 5 ASCII digits. The app does not maintain or claim a complete official NIC code whitelist.
- **All-zero ROC numbers (`000000`):** Not rejected as an official rule; syntax only checks for 6 ASCII digits.
- **Future years / cross-field hints:** Treated strictly as clearly labeled application-level plausibility warnings, not universal MCA rules.

### Reference sources

- Format reference: [FalconEbiz — CIN number meaning, format, and state codes explained](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html)
- Official authority: [Ministry of Corporate Affairs (MCA)](https://www.mca.gov.in/)

Rules were checked against secondary sources on 29 December 2026 rather than an official MCA specification. Always verify the 2026 state/registrar codes (`DC`, `UW`, `MR`, `ME`, `WR`) and the exact definitions of `FLC`, `GAP`, and `GAT` against official MCA documentation.

## Local Development, Testing & Deployment

### Prerequisites

- Node.js 18+ and npm

### Commands

```bash
# Install dependencies
npm install

# Start the local dev server
npm run dev

# Run the Vitest unit test suite
npm test

# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```

### Deploying to Vercel

The repository includes `vercel.json` configured for a static Vite single-page app.

1. Push the repository to GitHub (or deploy directly via the Vercel CLI).
2. Import the project in Vercel—it detects Vite automatically (`npm run build`, output directory `dist`).
3. Deploy; no environment variables, secrets, or serverless functions are required.

Or deploy directly from the terminal:

```bash
npx vercel --prod
```

## Known Limitations

- **No official registry lookup:** Structural validation cannot confirm whether a CIN or LLPIN exists, belongs to a specific entity, or is currently active.
- **Secondary-source lookup tables:** State/registrar codes (especially 2026 additions `DC`, `UW`, `MR`, `ME`, `WR`) and provisional company-type labels (`FLC`, `GAP`, `GAT`) should be cross-checked against official MCA documentation.
- **Foreign company numbers:** Identifiers such as `F01234` are detected as foreign company numbers and explicitly reported as not decoded by this tool.
- **No persistence:** Results live strictly in browser memory and clear when you refresh the page.

## AI-Assisted Development & Verification

This React port was built incrementally with AI assistance under a strict separation of concerns:

- **Modular architecture:** Scaffolding (`vite.config.ts`, `tsconfig*`, design tokens), pure TypeScript validation engine (`src/validators/`, `src/constants/`, `src/utils/`), React UI components (`src/components/`, `src/App.tsx`), and documentation (`README.md`) were separated so business rules remain pure, framework-free, and straightforward to audit.
- **Rule discipline:** Unsupported rules (such as inventing a complete NIC whitelist, rejecting all-zero ROC segments, or marking local regex matches as “MCA verified”) were explicitly excluded. Application-level plausibility checks are separated from syntax checks and labeled as warnings.
- **Automated verification:** The validation engine and utilities are verified by Vitest in `src/validators/__tests__/validators.test.ts` (`27/27` tests passing), covering standard CINs, lowercase/whitespace normalization, blank-line numbering, duplicates, unknown state/company-type codes, future-year warnings, all-zero ROC/NIC inputs, strict LLPIN format and missing-hyphen suggestions, CSV formula-injection neutralization, and a 1,500-line chunked batch processing test with cancellation.
- **Build & QA:** Type-checking and bundling pass cleanly (`npm run build` exits `0`), and `src/` has been audited for zero XSS sinks (`dangerouslySetInnerHTML`, `innerHTML`), zero claims of official MCA verification, and `registryVerified: false` on every result path.
- **Human verification:** Run `npm test` and `npm run build` after any rule or lookup-table change, and verify edge cases against official [MCA documentation](https://www.mca.gov.in/).
