# CIN and LLPIN Checker

Paste Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs), one per line, to see what each one means.

**Live demo:** https://premborde.github.io/CIN_Checker/  
**Repository:** https://github.com/PremBorde/CIN_Checker

## What it does

A fast, plain-language checker built for CAs, lawyers, and business owners—no sign-in required, and designed to work on both phones and laptops.

- **Batch checking:** Paste one number per line. Blank lines are skipped while original line numbers are preserved.
- **Automatic cleanup:** Ignores letter case, spaces, tabs, invisible/zero-width characters, and trailing commas, and displays the cleaned value.
- **Clear breakdown:** Shows validity status, company vs. LLP, listing status, industry code, state/registrar, year of incorporation, company type, and serial number.
- **Actionable errors and warnings:** Flags each problem with its position, what was found, and what was expected; highlights invalid character spans; suggests fixes (for example, adding a missing hyphen to an LLPIN); and marks duplicate entries.
- **Built for real lists:** Summary counts (Total, Valid, Invalid, Warnings, Duplicates) double as clickable filters, results are paginated at 100 rows per page to handle 5,000+ lines smoothly, and results can be downloaded as CSV.
- **Keyboard friendly:** Press `Ctrl+Enter` (or `Cmd+Enter` on macOS) to run a check.
- **Client-side & private:** Runs entirely in your browser with plain HTML, CSS, and JavaScript. Pasted numbers never leave your device, and pasted text is never inserted as HTML.

## How to run locally

No build step, bundler, or dependency installation is required.

- **Option 1 (fastest):** Open `index.html` directly in any modern browser.
- **Option 2 (local static server):** From the project directory, run either:
  ```bash
  python -m http.server 8000
  ```
  or:
  ```bash
  npx serve .
  ```
  Then open `http://localhost:8000` (or the URL printed by `serve`).

## How to run the tests

Requires Node.js:

```bash
node tests.js
```

Exits with code `0` when all test cases pass (covering valid CINs/LLPINs, cleanup, invalid states/years/types, wrong lengths, missing hyphens, 2026 codes, warnings, duplicates, foreign company numbers, and a 5,000-line batch check).

## Files and architecture

Data flow: `paste → split into lines → clean → detect CIN or LLPIN → check each part → show results`

| Path | Role |
| --- | --- |
| `index.html` | Page structure (header, paste box, filters, results, pagination, CIN diagram) |
| `styles.css` | Visual styling, accessible contrast, and responsive desktop/phone layout |
| `codes.js` | State/registrar code list (including 2026 codes) and company type lookup table |
| `parser.js` | Cleans input, parses and validates single lines and batches (`cleanInput`, `parseLine`, `parseBatch`) |
| `app.js` | Wires up UI events, filtering, pagination, chunked batch checks, safe DOM rendering, and CSV export |
| `tests.js` | Automated Node.js test suite for `parser.js` and `codes.js` |
| `ai-chats/` | Unedited Markdown transcripts of the AI conversations used to build this project |

## Validation rules summary

### CIN (21 characters)

| Position | Rule |
| --- | --- |
| 1 | `L` (listed) or `U` (unlisted) |
| 2–6 | 5 digits — shown as the industry code |
| 7–8 | Valid state or registrar code (see below) |
| 9–12 | 4-digit year of incorporation, from `1850` to the current year |
| 13–15 | Valid company type code (see below) |
| 16–21 | 6 digits — warns if all digits are zero (`000000`) |

If the length is not 21 characters, the checker reports the length error first and does not guess the meaning of individual positions. If a CIN starts with `L` and has company type `PTC` or `OPC`, a warning is shown asking you to verify it.

### State and registrar codes

- **States & UTs:** `AN` Andaman and Nicobar, `AP` Andhra Pradesh, `AR` Arunachal Pradesh, `AS` Assam, `BR` Bihar, `CH` Chandigarh, `CT` Chhattisgarh, `DN` Dadra and Nagar Haveli, `DD` Daman and Diu, `DL` Delhi, `GA` Goa, `GJ` Gujarat, `HR` Haryana, `HP` Himachal Pradesh, `JK` Jammu and Kashmir, `JH` Jharkhand, `KA` Karnataka, `KL` Kerala, `LH` Ladakh, `LD` Lakshadweep, `MP` Madhya Pradesh, `MH` Maharashtra, `MN` Manipur, `ML` Meghalaya, `MZ` Mizoram, `NL` Nagaland, `OR` / `OD` Odisha, `PY` Puducherry, `PB` Punjab, `RJ` Rajasthan, `SK` Sikkim, `TN` Tamil Nadu, `TG` / `TS` Telangana, `TR` Tripura, `UP` Uttar Pradesh, `UR` / `UT` Uttarakhand, `WB` West Bengal
- **Registrar codes:** `PN` Pune (Maharashtra), `TZ` Coimbatore (Tamil Nadu)
- **Codes reported from 16 February 2026:** `DC` Delhi, `UW` Uttar Pradesh, `MR` Maharashtra, `ME` Maharashtra, `WR` West Bengal. If one of these codes appears with an incorporation year before `2026`, the checker shows a **warning** (not an error).

### Company type codes

| Code | Displayed as |
| --- | --- |
| `PTC` | Private limited company |
| `PLC` | Public limited company |
| `OPC` | One Person Company |
| `GOI` | Central government company |
| `SGC` | State government company |
| `NPL` | Not-for-profit (Section 8) company |
| `FTC` | Private subsidiary of a foreign company |
| `FLC` | Public company, FLC category |
| `GAP` | Public company, GAP category |
| `GAT` | Private company, GAT category |
| `ULL` | Public unlimited company |
| `ULT` | Private unlimited company |

### LLPIN and other numbers

- **LLPIN (`AAA-1234`):** 3 letters, a hyphen, and 4 digits. Reported as type `LLP`; listing, state, year, and company type are shown as `Not part of an LLPIN`.
- **Missing hyphen (e.g., `AAA1234`):** Marked invalid with a suggestion for the corrected form (`AAA-1234`).
- **Foreign company numbers (e.g., `F01234`):** Recognized as a foreign company registration number and flagged as not covered by this checker.

## Sources

- [FalconEbiz — CIN number meaning, format, and state codes explained](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html)

These rules were checked on 29 December 2026 against secondary sources rather than an official MCA specification. The 2026 state/registrar codes (`DC`, `UW`, `MR`, `ME`, `WR`) and the exact meanings of `FLC`, `GAP`, and `GAT` (where secondary sources disagree) should be confirmed against official Ministry of Corporate Affairs (MCA) documentation.

## Limitations

- **Format-only check:** Passing validation means the number follows the expected structure, **not** that a company or LLP actually exists, is registered, or is currently active.
- **No server or database:** There is no live MCA lookup, API, or backend storage—everything runs locally in the browser.
- **Foreign company numbers unsupported:** Numbers such as `F01234` are detected but cannot be decoded by this tool.
- **Secondary-source code lists:** Code tables reflect publicly documented values as of December 2026 and should be verified against official MCA releases when relying on them for compliance or legal work.
