# Maharashtra MCA Snapshot & Real-Data Validation

> **Date:** 2026-12-30  
> **Scope:** `scripts/build-mca-index.mjs`, `public/data/`, `src/utils/mcaSnapshotLookup.ts`, `ResultDetails.tsx`, `ResultsTable.tsx`, `samples.ts`, `companyTypes.ts`

---

## You

Added two real Maharashtra MCA CSV snapshots (`company_master_data_2026-12-30.csv` — `126.5 MB`, `llp_master_data_2026-12-30.csv` — `37.0 MB`) and requested keeping the data in a proper format and fetching from it cleanly without breaking GitHub/Vercel.

## Antigravity

### Static Hash Sharding (100% of Rows, Zero Backend)
- Added `/*.csv` to `.gitignore` because GitHub rejects files > 100 MB.
- Created `scripts/build-mca-index.mjs` (zero external dependencies) to parse both CSVs and write **uniformly sharded JSON** into `public/data/` based on the last 2 digits (`00.json`–`99.json`):
  - **Companies:** `384,709` / `384,709` rows (`0` skipped), `100` shards, `53.55 MB` total (~110 KB gzipped/shard).
  - **LLPs:** `170,883` / `170,883` rows (`0` skipped), `100` shards, `13.78 MB` total (~30 KB gzipped/shard).
  - **Columns dropped** to save space: full street addresses, capital amounts, repeated `"Maharashtra"` state, and industrial classification text.
- Created `src/utils/mcaSnapshotLookup.ts` with lazy `fetch()` + in-memory `Map` cache (`O(1)` lookup per shard). Non-Maharashtra CINs skip fetching and show *Outside Maharashtra snapshot scope*.

### UI Updates
- Added **MH Real Data** preset in `src/constants/samples.ts` with 5 real Maharashtra records (`U92100MH2022PTC389835`, `U65999MH2022PLN389836`, `U74999PN2022OPC214448`, `ABC-9673`, `ABC-9680`).
- Added snapshot lookup card inside `src/components/ResultDetails.tsx` (entity name, status badge, registration date, ROC, class/listing or district, clearly labeled as a 2026-12-30 snapshot — not a live MCA query).
- Updated `src/components/ResultsTable.tsx` to display matched **entity name & status badge directly inside each table row** and added a subtle coverage notice below the Results header.

### Real-World Data Catch: `PLN`
- Testing `MH Real Data` flagged `U65999MH2022PLN389836` (`JAI AMBE GAURI NIDHI LIMITED`, `Active`) with an amber `Warning` because `PLN` was missing from `src/constants/companyTypes.ts`.
- Scanning all `384,709` Maharashtra companies confirmed **`PLN` appears `3,001` times** (*Public limited Nidhi company*).
- Added `PLN` to `src/constants/companyTypes.ts` and updated the assertion in `src/validators/__tests__/validators.test.ts` (12 → 13 codes).
- Intentionally left `SFC` out (only 1 legacy/unusual row: `U72900PN2014SFC151895`, `BUGSCORE INDIA PRIVATE LIMITED`, `Strike Off`, `Private`).

### Verification
- `npm run build` (`tsc -b && vite build`): **PASS** (`47` modules, `0` errors)
- `npm test` (`vitest run`): **PASS** (`27/27`)
