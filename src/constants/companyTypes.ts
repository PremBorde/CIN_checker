export const COMPANY_TYPES: Readonly<Record<string, string>> = {
  PTC: 'Private limited company',
  PLC: 'Public limited company',
  OPC: 'One Person Company',
  PLN: 'Public limited Nidhi company',
  GOI: 'Central government company',
  SGC: 'State government company',
  NPL: 'Not-for-profit (Section 8) company',
  FTC: 'Private subsidiary of a foreign company',
  FLC: 'Public company, FLC category',
  GAP: 'Public company, GAP category',
  GAT: 'Private company, GAT category',
  ULL: 'Public unlimited company',
  ULT: 'Private unlimited company',
};

export function lookupCompanyType(code: string): string | null {
  return Object.prototype.hasOwnProperty.call(COMPANY_TYPES, code)
    ? COMPANY_TYPES[code]
    : null;
}
