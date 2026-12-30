# FileSure India CIN Checker — Step-by-Step Implementation Guide

## Purpose

Build a professional, responsive web application for FileSure India's CIN Checker take-home project. Users paste multiple CINs and LLPINs, one per line, and receive an independent result for each identifier.

This guide is intended to be handed directly to Antigravity as the implementation brief. Build the application step by step, preserve the agreed architecture, and do not generate an overengineered solution.

## Evaluation rubric

- AI steering and prompting: 35 points
- System architecture: 20 points
- Functionality: 20 points
- Presentation: 15 points
- Design: 10 points

The company explicitly encourages AI use. Keep the implementation explainable and auditable. Do not claim that an AI-generated rule is official unless verified against authoritative MCA documentation.

## Agreed architecture

- React
- TypeScript
- Vite
- Tailwind CSS
- Client-side deterministic validation
- No backend, database, authentication, LLM runtime validation, or microservices
- Public static deployment (Vercel or Netlify)

Keep validation separate from UI. The validation engine must be pure TypeScript functions and easy to test.

### Suggested project structure

```text
src/
├── components/
│   ├── Header.tsx
│   ├── IdentifierInput.tsx
│   ├── SummaryCards.tsx
│   ├── ResultsTable.tsx
│   └── ResultDetails.tsx
├── validators/
│   ├── cinValidator.ts
│   ├── llpinValidator.ts
│   └── identifierParser.ts
├── constants/
│   ├── stateCodes.ts
│   └── companyTypes.ts
├── types/
│   └── validation.ts
├── utils/
│   └── inputProcessor.ts
├── App.tsx
└── main.tsx
```

Use a small, maintainable implementation. Do not add Redux, Next.js, a server, a database, or an external API unless a concrete requirement emerges and the tradeoff is explained first.

## Accuracy and scope

### Structural validation vs official verification

The application performs **format and encoded-field validation only**. It does not verify that an identifier belongs to a real entity, or whether an entity is currently active, unless an official MCA record lookup is separately integrated and documented.

Never show “MCA verified,” “company exists,” or “active” based only on a successful regex or local lookup table.

Recommended result wording:
- **Structurally valid — MCA registration not verified**
- **Invalid — [specific validation reason]**
- Where the structure passes but a code cannot be confirmed: **Structure valid; classification unrecognized / not verified**

Do not invent official rules. Keep verified format rules distinct from application-level plausibility checks.

### CIN format

Commonly documented 21-character CIN structure:

| Positions | Length | Segment | Structural expectation |
|---|---:|---|---|
| 1 | 1 | Listing indicator | `L` or `U` |
| 2–6 | 5 | Industry/NIC segment | Digits |
| 7–8 | 2 | State/jurisdiction code | Letters; must be in verified code list for semantic recognition |
| 9–12 | 4 | Incorporation year | Digits |
| 13–15 | 3 | Company-type code | Letters |
| 16–21 | 6 | ROC registration number | Digits |

Example: `U72900KA2020PTC134567`

Meaning:
- `U`: unlisted indicator
- `72900`: industry/NIC segment
- `KA`: state code
- `2020`: year segment
- `PTC`: company type code
- `134567`: ROC registration number

CIN format alone does not prove that the company exists or is active.

### LLPIN format

Commonly documented LLPIN pattern:

`AAA-0000`

Example: `AAB-1234`

Conventional regex:

```regex
^[A-Z]{3}-[0-9]{4}$
```

This is a format check, not registry verification. The hyphen is required in strict mode. Do not infer state, incorporation year, listing status, NIC, or company type from LLPIN; those fields are not encoded in this identifier.

### Lookup data policy

- Create a state/UT code table only from a verified source.
- Create a company-type code table only from a verified source.
- Do not reject an unfamiliar three-letter company-type code merely because it is unfamiliar. If the structure is correct but the code is not in our verified lookup, report that classification is unrecognized / unverified.
- Do not claim a complete NIC code whitelist unless sourced and maintained.
- Do not add unsupported rules such as “ROC number must not be all zeroes” as official validation.
- Treat future-year rejection as an application-level plausibility check, not an official universal MCA rule. If used, make it a clearly labeled rule and test it.
- Keep source links and a short note in the README for verified lookup tables.

## Result contract

Create a discriminated TypeScript result type. Suggested shape (adjust only if the implementation needs a clearer type-safe model):

```ts
export type IdentifierKind = "CIN" | "LLPIN" | "UNKNOWN";

export type ValidationStatus =
  | "invalid"
  | "structurally-valid"
  | "valid";

export interface BaseResult {
  originalInput: string;
  normalizedInput: string;
  lineNumber: number;
  kind: IdentifierKind;
  status: ValidationStatus;
  isValid: boolean;
  primaryReason?: string;
  errors: string[];
  registryVerified: false;
}

export interface CinResult extends BaseResult {
  kind: "CIN";
  fields?: {
    listingStatus: "Listed" | "Unlisted";
    industryCode: string;
    stateCode: string;
    stateName?: string;
    incorporationYear: number;
    companyTypeCode: string;
    companyTypeName?: string;
    rocRegistrationNumber: string;
  };
}

export interface LlpinResult extends BaseResult {
  kind: "LLPIN";
  fields?: {
    entityType: "Limited Liability Partnership";
  };
}

export interface UnknownResult extends BaseResult {
  kind: "UNKNOWN";
}

export type IdentifierResult = CinResult | LlpinResult | UnknownResult;
```

Important:
- Do not fill LLPIN-only unavailable fields with invented values.
- Keep `originalInput` and `normalizedInput` distinct.
- `lineNumber` should refer to the original pasted text line.
- Use a deterministic error priority and concise primary reason.
- If the app's binary Valid/Invalid display requires it, define exactly which verified semantic checks are mandatory. Still preserve structural status separately so users can see why a code is unknown rather than malformed.

## Implementation sequence

Implement in this order. Do not skip directly to a giant generated application.

### Step 1 — Project setup and shared types

**Build**
- Vite React TypeScript project
- Tailwind setup
- Shared validation types
- Minimal app shell and responsive page layout

**Technical decisions**
- Use TypeScript for typed result objects and CIN/LLPIN distinction.
- Keep initial app state simple with React state; no state-management library.
- Use semantic HTML and accessible labels.

**Edge cases**
- App should render before results exist.
- Mobile layout should not overflow horizontally.
- Long identifiers and error text should wrap safely.

**Tests**
- `npm run dev` starts successfully.
- `npm run build` succeeds.
- Empty app shell renders on desktop and mobile.

### Step 2 — Input processing

**Build**
- Multiline textarea
- Validate button
- Clear input button
- Optional example input action
- Parser that splits lines and creates one record per non-empty line

**Normalization policy**
- Trim leading/trailing whitespace on each line.
- Convert ASCII alphabetic characters to uppercase.
- Preserve original input.
- Do not remove internal spaces, punctuation, or separators silently.
- Ignore blank lines for result generation but preserve original line numbers.
- Keep duplicate entries; each input line gets its own result.

**Limits**
- Set a documented reasonable limit, e.g. 1,000 non-empty identifiers.
- Provide a clear message when the limit is exceeded.
- Prevent extremely long single-line input from freezing the UI.
- Do not silently truncate the user's list.

**Tests**
- Empty input and whitespace-only input show helpful empty states.
- Leading/trailing spaces are trimmed.
- Lowercase identifiers normalize to uppercase.
- Blank lines are skipped while source line numbers remain correct.
- Duplicate lines produce duplicate results.
- A mixed CIN/LLPIN batch continues even if some rows are invalid.
- Input above the configured limit shows a clear error and is not silently truncated.

### Step 3 — CIN validator

**Build**
- Pure function `validateCIN(input, lineNumber)` in `cinValidator.ts`
- Check exact 21-character length first.
- Check character/segment syntax.
- Extract segments only after safe structural parsing.
- Validate state code against a verified state/UT lookup.
- Decode company type only when the code is in a verified lookup.
- Keep industry/NIC validation limited to verified rules.
- Use deterministic primary error priority.

**Suggested validation order**
1. Length
2. Listing indicator
3. Numeric industry segment
4. Alphabetic state segment
5. Numeric year segment
6. Alphabetic company type segment
7. Numeric ROC segment
8. Recognized state/jurisdiction code
9. Known company-type classification, if the project chooses to require it
10. Explicitly labeled plausibility checks, if any

Do not describe application-level plausibility checks as official MCA rules.

**Tests**
- `U72900KA2020PTC134567`: expected to pass the documented structure.
- `L17110MH1973PLC019786`: expected to pass the documented structure.
- Lowercase version: accepted after normalization.
- Surrounding whitespace: accepted after trimming.
- 20 and 22 character values: fail length.
- Invalid listing indicator: fail with exact reason.
- Letter in numeric segment: fail with segment-specific reason.
- Numeric state segment: fail syntax.
- Unknown state `ZZ`: structure may pass, semantic state recognition fails.
- Year containing a letter: fail syntax.
- Future year: only fail if an explicit application plausibility policy is implemented; label the reason accordingly.
- Unknown three-letter type: structure passes, classification remains unrecognized/unverified; do not invent its meaning.
- Unknown NIC code: do not reject unless a verified NIC policy exists.
- All-zero ROC segment: do not reject based on an invented official rule.
- Letter in ROC segment: fail syntax.

### Step 4 — LLPIN validator

**Build**
- Pure function `validateLLPIN(input, lineNumber)` in `llpinValidator.ts`
- Strict conventional format: three ASCII letters, hyphen, four digits.
- Do not derive CIN fields from LLPIN.
- Do not claim registration verification.

**Tests**
- `AAB-1234`: conventional format passes.
- `abc-1234`: passes after normalization.
- Surrounding whitespace: passes after trimming.
- Missing hyphen: fails strict format.
- Two or four letters: fails.
- Three or five digits: fails.
- Letter in numeric segment: fails.
- Digits in alphabetic segment: fails.
- Slash or doubled hyphen: fails.
- A CIN passed to LLPIN validator: fails format.

### Step 5 — Identifier classification and batch engine

**Build**
- `identifierParser.ts` determines likely kind and routes to correct validator.
- Unknown format returns a useful result instead of throwing.
- `inputProcessor.ts` handles multiline parsing and maps every non-empty line to a result.
- One malformed row must not fail the entire batch.

**Tests**
- Mixed CIN and LLPIN.
- Unknown/malformed identifier.
- Duplicates retained.
- One invalid row among valid rows.
- Blank lines and preserved source line numbers.
- Batch of 1,000 ordinary-length inputs completes without UI freeze.

### Step 6 — Results UI

**Build**
- Summary cards: total, valid, invalid, unrecognized/needs review.
- Results table with columns:
  - Original input / normalized identifier
  - Status
  - Identifier type
  - Listed/unlisted (CIN only; LLPIN = Not applicable)
  - State (CIN only; LLPIN = Not encoded)
  - Incorporation year (CIN only; LLPIN = Not encoded)
  - Company type (CIN only; LLPIN = Not applicable)
  - Primary validation reason / classification note
- Search/filter by status and identifier type.
- Expandable details if necessary.
- Copy results or export CSV only if time allows and core functionality is complete.

**UX decisions**
- Do not show green “verified” for locally validated identifiers.
- Use labels/icons plus color; color alone must not convey status.
- Keep table usable on small screens. Prefer a mobile card layout or horizontal table container with clear behavior.
- Provide clear empty, input-error, and result states.
- Keep error messages concise and understandable.

**Tests**
- CIN fields display correctly.
- LLPIN unavailable fields show “Not encoded” / “Not applicable.”
- Invalid reason is visible without excessive clicking.
- Search and filters work.
- Keyboard focus and textarea/button labels are usable.
- Mobile view does not cause page-level horizontal overflow.

### Step 7 — Final verification and deployment

**Build**
- Final test pass
- README documenting architecture, rules, known limitations, and AI collaboration
- Public static deployment to Vercel or Netlify
- Verify deployed URL in desktop and mobile browsers

**Tests**
- Production build passes.
- Live app loads without console errors.
- Example inputs produce same results locally and in deployment.
- No claim of official MCA verification appears unless a genuine official lookup is integrated.
- README clearly states limitations and data sources.

## Test batch for manual QA

Paste this into the app and check that each row is independently handled:

```text
U72900KA2020PTC134567
L17110MH1973PLC019786
u72900ka2020ptc134567
 U72900KA2020PTC134567
U72900KA2020PTC13456
U72900KA2020PTC1345678
X72900KA2020PTC134567
U7290AKA2020PTC134567
U72900ZZ2020PTC134567
U72900KA20A0PTC134567
U72900KA2099PTC134567
U72900KA2020XYZ134567
U00000KA2020PTC134567
U72900KA2020PTC000000
U72900KA2020PTC13456A
AAB-1234
abc-1234
 AAB-1234
AAB1234
AB-1234
ABCD-1234
AAB-123
AAB-12345
AAB-12X4
123-1234
AAB/1234
AAB--1234
L85110KA1981PLC013115
INVALID123

U72900KA2020PTC134567
```

Expected outcomes should distinguish:
- Structural failure
- Structure passes but code is unknown/unverified
- Structurally valid, registry not verified

Do not mark every row as officially valid/invalid based on whether it appears in a sample.

## Design direction

Create a professional fintech / compliance-tool aesthetic:
- Clean light background
- Dark navy or charcoal typography
- Subtle blue accent
- Strong visual hierarchy
- Compact but readable summary cards
- Clear status badges
- Spacious input panel
- Results table with restrained borders
- Responsive mobile layout
- Avoid excessive gradients, glassmorphism, animations, and decorative elements

Prioritize clarity, trust, and usability over visual gimmicks.

## AI collaboration and documentation

Since AI steering and prompting is 35% of the rubric:
- Work in stages and inspect the generated code after each stage.
- Ask AI to explain rules and cite official sources.
- Challenge unsupported claims.
- Run tests, record failures, and prompt targeted corrections.
- Keep a short README section: “AI-assisted development and verification.”
- Be honest about what AI generated, what was tested, and what remains unverified.
- Never fabricate AI mistakes or corrections just to satisfy the rubric.

## Completion checklist

- [ ] React + TypeScript + Vite + Tailwind confirmed
- [ ] No unapproved architecture change
- [ ] Input processing preserves original and normalized values
- [ ] CIN validator isolated and tested
- [ ] LLPIN validator isolated and tested
- [ ] State/type lookup sources documented
- [ ] Structural validation separated from registry verification
- [ ] Exact primary invalid reason shown
- [ ] Mixed batch and duplicate inputs handled
- [ ] Empty and large input handled
- [ ] Results table and summary work
- [ ] Responsive desktop/mobile UI
- [ ] Production build succeeds
- [ ] Public deployment works
- [ ] README explains rules, architecture, limitations, and AI collaboration

## Instruction to Antigravity

Implement this guide incrementally. Begin with Step 1 only, then show the created files and explain the decisions. Do not generate the entire application in one pass. Before changing the agreed architecture or introducing a dependency, explain the reason and ask for approval. Never invent official MCA validation rules or imply registry verification from structural validation.
