export type SamplePresetKey = 'valid' | 'codes2026' | 'edge' | 'llpin';

export const SAMPLE_PRESETS: Readonly<Record<SamplePresetKey, string>> = {
  valid: [
    'L17110MH1973PLC019786',
    'L85110KA1981PLC013115',
    'U72900MH2016PTC281055',
    'U62011UW2026PTC200001',
    'AAA-1234',
  ].join('\n'),
  codes2026: [
    'U62011UW2026PTC200001',
    'U62011DC2026PTC100001',
    'U62011MR2026PTC100002',
    'U62011ME2026PTC100003',
    'U62011WR2026PTC100004',
    'U62011UW2024PTC200001',
  ].join('\n'),
  edge: [
    '  l17110mh1973plc019786  ',
    'L17110XX1973PLC019786',
    'U72900KA2099PTC134567',
    'U72900KA2020XYZ134567',
    'L17110MH1973PLC01978',
    'L17110MH2020PTC019786',
    'U72900KA2020PTC000000',
    'AAB1234',
    'F01234',
    'L17110MH1973PLC019786',
  ].join('\n'),
  llpin: [
    'AAA-1234',
    'AAZ-9876',
    '  abc-0042 ',
    'AAB1234',
    'AA-1234',
    'AAA-1234',
  ].join('\n'),
};

export const EXAMPLE_BATCH = [
  'L17110MH1973PLC019786',
  'L85110KA1981PLC013115',
  'U72900KA2020PTC134567',
  'U62011UW2026PTC200001',
  'AAB-1234',
  '  u72900ka2020ptc134567  ',
  'U72900ZZ2020PTC134567',
  'U72900KA2099PTC134567',
  'U72900KA2020XYZ134567',
  'U72900KA2020PTC000000',
  'U72900KA2020PTC13456',
  'AAB1234',
  'F01234',
].join('\n');

export const SAMPLE_LABELS: ReadonlyArray<{ key: SamplePresetKey; label: string }> = [
  { key: 'valid', label: 'Valid mix' },
  { key: 'codes2026', label: '2026 codes' },
  { key: 'edge', label: 'Errors & edge cases' },
  { key: 'llpin', label: 'LLPINs' },
];
