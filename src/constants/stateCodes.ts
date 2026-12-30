export interface StateCodeInfo {
  name: string;
  introducedYear?: number;
  category?: 'state-ut' | 'registrar' | '2026-addition';
}

export const MIN_PLAUSIBLE_YEAR = 1850;

export const STATE_CODES: Readonly<Record<string, StateCodeInfo>> = {
  AN: { name: 'Andaman and Nicobar', category: 'state-ut' },
  AP: { name: 'Andhra Pradesh', category: 'state-ut' },
  AR: { name: 'Arunachal Pradesh', category: 'state-ut' },
  AS: { name: 'Assam', category: 'state-ut' },
  BR: { name: 'Bihar', category: 'state-ut' },
  CH: { name: 'Chandigarh', category: 'state-ut' },
  CT: { name: 'Chhattisgarh', category: 'state-ut' },
  DN: { name: 'Dadra and Nagar Haveli', category: 'state-ut' },
  DD: { name: 'Daman and Diu', category: 'state-ut' },
  DL: { name: 'Delhi', category: 'state-ut' },
  GA: { name: 'Goa', category: 'state-ut' },
  GJ: { name: 'Gujarat', category: 'state-ut' },
  HR: { name: 'Haryana', category: 'state-ut' },
  HP: { name: 'Himachal Pradesh', category: 'state-ut' },
  JK: { name: 'Jammu and Kashmir', category: 'state-ut' },
  JH: { name: 'Jharkhand', category: 'state-ut' },
  KA: { name: 'Karnataka', category: 'state-ut' },
  KL: { name: 'Kerala', category: 'state-ut' },
  LH: { name: 'Ladakh', category: 'state-ut' },
  LD: { name: 'Lakshadweep', category: 'state-ut' },
  MP: { name: 'Madhya Pradesh', category: 'state-ut' },
  MH: { name: 'Maharashtra', category: 'state-ut' },
  MN: { name: 'Manipur', category: 'state-ut' },
  ML: { name: 'Meghalaya', category: 'state-ut' },
  MZ: { name: 'Mizoram', category: 'state-ut' },
  NL: { name: 'Nagaland', category: 'state-ut' },
  OR: { name: 'Odisha', category: 'state-ut' },
  OD: { name: 'Odisha', category: 'state-ut' },
  PY: { name: 'Puducherry', category: 'state-ut' },
  PB: { name: 'Punjab', category: 'state-ut' },
  RJ: { name: 'Rajasthan', category: 'state-ut' },
  SK: { name: 'Sikkim', category: 'state-ut' },
  TN: { name: 'Tamil Nadu', category: 'state-ut' },
  TG: { name: 'Telangana', category: 'state-ut' },
  TS: { name: 'Telangana', category: 'state-ut' },
  TR: { name: 'Tripura', category: 'state-ut' },
  UP: { name: 'Uttar Pradesh', category: 'state-ut' },
  UR: { name: 'Uttarakhand', category: 'state-ut' },
  UT: { name: 'Uttarakhand', category: 'state-ut' },
  WB: { name: 'West Bengal', category: 'state-ut' },

  // Regional ROC codes
  PN: { name: 'Pune (Maharashtra)', category: 'registrar' },
  TZ: { name: 'Coimbatore (Tamil Nadu)', category: 'registrar' },

  // Codes reported from 16 February 2026
  DC: { name: 'Delhi', introducedYear: 2026, category: '2026-addition' },
  UW: { name: 'Uttar Pradesh', introducedYear: 2026, category: '2026-addition' },
  MR: { name: 'Maharashtra', introducedYear: 2026, category: '2026-addition' },
  ME: { name: 'Maharashtra', introducedYear: 2026, category: '2026-addition' },
  WR: { name: 'West Bengal', introducedYear: 2026, category: '2026-addition' },
};

export function lookupStateCode(code: string): StateCodeInfo | null {
  return Object.prototype.hasOwnProperty.call(STATE_CODES, code)
    ? STATE_CODES[code]
    : null;
}
