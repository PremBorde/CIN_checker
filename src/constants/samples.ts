export type SamplePresetKey = 'valid' | 'llpin' | 'mixed' | 'edge' | 'mhReal';

export const SAMPLE_PRESETS: Readonly<Record<SamplePresetKey, string>> = {
  mhReal: [
    'U92100MH2022PTC389835',
    'U65999MH2022PLN389836',
    'U74999PN2022OPC214448',
    'ABC-9673',
    'ABC-9680',
  ].join('\n'),
  valid: [
    'L17110MH1973PLC019786',
    'L85110KA1981PLC013115',
    'U72900MH2016PTC281055',
    'U62011UW2026PTC200001',
    'U72900KA2020PTC134567',
  ].join('\n'),
  llpin: [
    'AAA-1234',
    'AAZ-9876',
    '  abc-0042 ',
    'AAB1234',
    'AA-1234',
    'AAA-1234',
  ].join('\n'),
  mixed: [
    'L17110MH1973PLC019786',
    'L85110KA1981PLC013115',
    'U62011UW2026PTC200001',
    'AAB-1234',
    '  u72900ka2020ptc134567  ',
    'U72900ZZ2020PTC134567',
    'U72900KA2020PTC13456',
    'AAB1234',
  ].join('\n'),
  edge: [
    '  l17110mh1973plc019786  ',
    'L17110XX1973PLC019786',
    'U72900KA2099PTC134567',
    'U72900KA2020XYZ134567',
    'L17110MH1973PLC01978',
    'L17110MH2020PTC019786',
    'U72900KA2020PTC000000',
    'U62011UW2024PTC200001',
    'AAB1234',
    'F01234',
    'L17110MH1973PLC019786',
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
  { key: 'mhReal', label: 'MH Real Data' },
  { key: 'valid', label: 'Valid CINs' },
  { key: 'llpin', label: 'LLPINs' },
  { key: 'mixed', label: 'Mixed Identifiers' },
  { key: 'edge', label: 'Edge Cases' },
];
