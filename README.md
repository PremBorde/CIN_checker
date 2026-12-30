<p align="center">
  <img src="favicon.svg" width="48" height="48" alt="CIN & LLPIN Checker logo">
</p>

<h1 align="center">CIN &amp; LLPIN Checker</h1>

<p align="center">
  Validate and decode Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs) in bulk—entirely in the browser.
</p>

<p align="center">
  <a href="https://premborde.github.io/CIN_Checker/"><strong>Live Demo</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/PremBorde/CIN_Checker"><strong>Repository</strong></a>
</p>

---

## Overview

CIN &amp; LLPIN Checker is a zero-dependency web tool designed for chartered accountants, corporate lawyers, and business owners who need to verify and interpret lists of Indian company and LLP identifiers quickly without uploading data to a server.

## Features

- **Bulk validation:** Handles 5,000+ lines using chunked, non-blocking processing with a live progress indicator and a **Stop** control.
- **Structured input editor:** Synced monospace line-number gutter, one-click clipboard **Paste** button (with graceful fallback), sample presets, and `Ctrl+Enter` / `Cmd+Enter` shortcut to run checks.
- **Input normalization:** Automatically skips blank lines while preserving original line numbers; strips letter-case differences, spaces, tabs, zero-width/invisible characters, and trailing commas while displaying the cleaned value.
- **Error and warning clarity:** Highlights exact invalid character spans inline (`<mark>`), reports each error with its position, value found, and expected rule, and flags duplicate entries with a reference to the first occurrence.
- **Expandable inspector:** Clicking any identifier expands a detail view with line number, error/warning messages, duplicate notice, LLPIN missing-hyphen suggestion, 6-part CIN breakdown, and one-click **Copy**.
- **Built-in Format Guide:** Accessible from the header via a native `<dialog>` modal summarizing CIN anatomy, LLPIN structure, and official verification links.
- **Filtering and pagination:** Filter results by `All`, `Valid`, `Invalid`, `Warnings`, or `Duplicates` with live counts, paginated at 100 rows per page.
- **Export options:** Copy a plain-text batch summary (**Copy summary**) or download results as a formula-safe CSV (**Export CSV**).
- **Responsive and accessible:** Clean desktop ledger table that reflows into single-column cards at phone widths (360px+), 16px body/editor text, 44px minimum mobile tap targets, and visible keyboard focus outlines.
- **Client-side privacy and security:** Plain HTML, CSS, and JavaScript with no backend, no sign-in, and no external network requests. Pasted text is rendered strictly via safe DOM APIs (`createElement` / `textContent`).

## Quick Start

No build step, bundler, or package installation is required.

### Run locally

Open `index.html` directly in a modern browser, or serve the directory locally:

```bash
# Python 3
python -m http.server 8000
```

```bash
# Node.js
npx serve .
```

Then open `http://localhost:8000` (or the URL printed by `serve`).

### Run automated tests

Requires Node.js:

```bash
node tests.js
```

Expected result: **24 passed, 0 failed** (exit code `0`), including a 5,000-line batch performance check.

## Project Structure

Data flow: `paste → split into lines → clean → detect CIN or LLPIN → validate each part → render results`

| File | Description |
| --- | --- |
| `index.html` | Page markup, header, editor card, results section, pagination, and Format Guide `<dialog>` |
| `styles.css` | Design system, responsive desktop/mobile layout, focus states, and accessible status pills |
| `codes.js` | State/registrar lookup table (including 2026 codes), `MIN_YEAR` (`1850`), and 12 company type labels |
| `parser.js` | Core parsing and validation logic (`cleanInput`, `parseLine`, `parseBatch`) for browser and Node.js |
| `app.js` | UI state, chunked batch execution, safe DOM rendering, filtering, pagination, clipboard actions, and CSV export |
| `tests.js` | Automated Node.js test suite covering plan cases, edge cases, warnings, duplicates, and 5,000-line performance |
| `city.svg` | Minimal hero illustration displayed on desktop viewports |
| `favicon.svg` | Geometric brand mark used as both favicon and inline header logo |
| `README.md` | Project documentation |

## Validation Rules Reference

### CIN format (21 characters)

Example: `L17110MH1973PLC019786`

| Position | Example | Rule |
| --- | --- | --- |
| 1 | `L` | Listing status: `L` (Listed) or `U` (Unlisted) |
| 2–6 | `17110` | 5 digits — industry code |
| 7–8 | `MH` | Valid 2-letter state or registrar code |
| 9–12 | `1973` | 4-digit year of incorporation (`1850` to the current year) |
| 13–15 | `PLC` | Valid 3-letter company type code |
| 16–21 | `019786` | 6 digits — warns if all digits are zero (`000000`) |

**Wrong length:** If a CIN-like string is not 21 characters long, the checker reports the length error first and does not guess the meaning of individual positions.

### State and registrar codes

- **States & Union Territories:** `AN` Andaman and Nicobar, `AP` Andhra Pradesh, `AR` Arunachal Pradesh, `AS` Assam, `BR` Bihar, `CH` Chandigarh, `CT` Chhattisgarh, `DN` Dadra and Nagar Haveli, `DD` Daman and Diu, `DL` Delhi, `GA` Goa, `GJ` Gujarat, `HR` Haryana, `HP` Himachal Pradesh, `JK` Jammu and Kashmir, `JH` Jharkhand, `KA` Karnataka, `KL` Kerala, `LH` Ladakh, `LD` Lakshadweep, `MP` Madhya Pradesh, `MH` Maharashtra, `MN` Manipur, `ML` Meghalaya, `MZ` Mizoram, `NL` Nagaland, `OR` / `OD` Odisha, `PY` Puducherry, `PB` Punjab, `RJ` Rajasthan, `SK` Sikkim, `TN` Tamil Nadu, `TG` / `TS` Telangana, `TR` Tripura, `UP` Uttar Pradesh, `UR` / `UT` Uttarakhand, `WB` West Bengal
- **Registrar codes:** `PN` Pune (Maharashtra), `TZ` Coimbatore (Tamil Nadu)
- **Codes reported from 16 February 2026:** `DC` Delhi, `UW` Uttar Pradesh, `MR` Maharashtra, `ME` Maharashtra, `WR` West Bengal. If used with an incorporation year before `2026`, the checker emits a **warning** (not an error).

### Company type codes

| Code | Label |
| --- | --- |
| `PTC` | Private limited company |
| `PLC` | Public limited company |
| `OPC` | One Person Company |
| `GOI` | Central government company |
| `SGC` | State government company |
| `NPL` | Not-for-profit (Section 8) company |
| `FTC` | Private subsidiary of a foreign company |
| `FLC` | Public company, FLC category *(provisional label)* |
| `GAP` | Public company, GAP category *(provisional label)* |
| `GAT` | Private company, GAT category *(provisional label)* |
| `ULL` | Public unlimited company |
| `ULT` | Private unlimited company |

- If a CIN begins with `L` (listed) and has company type `PTC` or `OPC`, a **warning** is displayed asking you to verify the identifier.
- Secondary sources disagree on `FLC`, `GAP`, and `GAT`; their labels are kept intentionally general pending confirmation against official records.

### LLPIN and foreign company numbers

- **LLPIN (`AAA-1234`):** 3 letters, a hyphen, and 4 digits. Identified as entity type `LLP`; listing, state, year, and company type are reported as `Not part of an LLPIN`.
- **Missing hyphen (e.g. `AAA1234`):** Marked invalid with a suggested corrected form (`AAA-1234`).
- **Foreign company registration numbers (e.g. `F01234`):** Detected as foreign company numbers and explicitly reported as not covered by this checker.

## Sources & Accuracy Notes

- Format reference: [FalconEbiz — CIN number meaning, format, and state codes explained](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html)
- Official authority: [Ministry of Corporate Affairs (MCA)](https://www.mca.gov.in/)

Rules were checked against secondary sources on 29 December 2026 rather than an official MCA specification. Always verify the 2026 state/registrar codes (`DC`, `UW`, `MR`, `ME`, `WR`) and the exact definitions of `FLC`, `GAP`, and `GAT` against official MCA documentation.

## Privacy, Security & Limitations

- **Format-only validation:** A valid result confirms structural compliance only—it does **not** verify that a company or LLP exists, is registered, or is currently active.
- **No server or database:** There is no live MCA API integration, account system, or backend storage. All parsing happens locally in your browser.
- **XSS-safe rendering:** User input is never injected as HTML (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, and `eval` are not used).
- **CSV export safety:** Exported cells are neutralized against spreadsheet formula injection.
- **Unsupported identifiers:** Foreign company registration numbers (e.g. `F01234`) are recognized but cannot be decoded.
