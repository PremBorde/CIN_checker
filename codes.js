(function (root) {
  'use strict';

  var MIN_YEAR = 1850;

  var STATE_CODES = {
    AN: { name: 'Andaman and Nicobar' },
    AP: { name: 'Andhra Pradesh' },
    AR: { name: 'Arunachal Pradesh' },
    AS: { name: 'Assam' },
    BR: { name: 'Bihar' },
    CH: { name: 'Chandigarh' },
    CT: { name: 'Chhattisgarh' },
    DN: { name: 'Dadra and Nagar Haveli' },
    DD: { name: 'Daman and Diu' },
    DL: { name: 'Delhi' },
    GA: { name: 'Goa' },
    GJ: { name: 'Gujarat' },
    HR: { name: 'Haryana' },
    HP: { name: 'Himachal Pradesh' },
    JK: { name: 'Jammu and Kashmir' },
    JH: { name: 'Jharkhand' },
    KA: { name: 'Karnataka' },
    KL: { name: 'Kerala' },
    LH: { name: 'Ladakh' },
    LD: { name: 'Lakshadweep' },
    MP: { name: 'Madhya Pradesh' },
    MH: { name: 'Maharashtra' },
    MN: { name: 'Manipur' },
    ML: { name: 'Meghalaya' },
    MZ: { name: 'Mizoram' },
    NL: { name: 'Nagaland' },
    OR: { name: 'Odisha' },
    OD: { name: 'Odisha' },
    PY: { name: 'Puducherry' },
    PB: { name: 'Punjab' },
    RJ: { name: 'Rajasthan' },
    SK: { name: 'Sikkim' },
    TN: { name: 'Tamil Nadu' },
    TG: { name: 'Telangana' },
    TS: { name: 'Telangana' },
    TR: { name: 'Tripura' },
    UP: { name: 'Uttar Pradesh' },
    UR: { name: 'Uttarakhand' },
    UT: { name: 'Uttarakhand' },
    WB: { name: 'West Bengal' },

    // Registrar codes
    PN: { name: 'Pune (Maharashtra)' },
    TZ: { name: 'Coimbatore (Tamil Nadu)' },

    // Codes reported from 16 February 2026
    DC: { name: 'Delhi', introducedYear: 2026 },
    UW: { name: 'Uttar Pradesh', introducedYear: 2026 },
    MR: { name: 'Maharashtra', introducedYear: 2026 },
    ME: { name: 'Maharashtra', introducedYear: 2026 },
    WR: { name: 'West Bengal', introducedYear: 2026 }
  };

  var COMPANY_TYPES = {
    PTC: 'Private limited company',
    PLC: 'Public limited company',
    OPC: 'One Person Company',
    GOI: 'Central government company',
    SGC: 'State government company',
    NPL: 'Not-for-profit (Section 8) company',
    FTC: 'Private subsidiary of a foreign company',
    FLC: 'Public company, FLC category',
    GAP: 'Public company, GAP category',
    GAT: 'Private company, GAT category',
    ULL: 'Public unlimited company',
    ULT: 'Private unlimited company'
  };

  var exportsObj = {
    STATE_CODES: STATE_CODES,
    COMPANY_TYPES: COMPANY_TYPES,
    MIN_YEAR: MIN_YEAR
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.CIN_CODES = exportsObj;
  }
})(typeof window !== 'undefined' ? window : globalThis);
