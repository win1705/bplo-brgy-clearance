export const DEFAULT_MUNICIPAL_LOGO = '/logos/angat-logo.png';

export const BARANGAYS = [
  { id: 'banaban', name: 'Banaban', logo: '/logos/barangays/banaban.png' },
  { id: 'baybay', name: 'Baybay', logo: '/logos/barangays/baybay.png' },
  { id: 'binagbag', name: 'Binagbag', logo: '/logos/barangays/binagbag.png' },
  { id: 'donacion', name: 'Donacion', logo: '/logos/barangays/donacion.png' },
  { id: 'encanto', name: 'Encanto', logo: '/logos/barangays/encanto.png' },
  { id: 'laog', name: 'Laog', logo: DEFAULT_MUNICIPAL_LOGO },
  { id: 'marungko', name: 'Marungko', logo: DEFAULT_MUNICIPAL_LOGO },
  { id: 'niugan', name: 'Niugan', logo: '/logos/barangays/niugan.png' },
  { id: 'paltok', name: 'Paltok', logo: '/logos/barangays/paltok.png' },
  { id: 'pulong-yantok', name: 'Pulong Yantok', logo: '/logos/barangays/pulong-yantok.png' },
  { id: 'san-roque', name: 'San Roque', logo: DEFAULT_MUNICIPAL_LOGO },
  { id: 'sta-cruz', name: 'Sta. Cruz', logo: '/logos/barangays/sta-cruz.png' },
  { id: 'sta-lucia', name: 'Sta. Lucia', logo: DEFAULT_MUNICIPAL_LOGO },
  { id: 'sto-cristo', name: 'Sto. Cristo', logo: DEFAULT_MUNICIPAL_LOGO },
  { id: 'sulucan', name: 'Sulucan', logo: '/logos/barangays/sulucan.png' },
  { id: 'taboc', name: 'Taboc', logo: '/logos/barangays/taboc.png' },
];

export const PAPER_SIZES = [
  { id: 'A4', label: 'A4 (210 × 297 mm)', width: '210mm', height: '297mm', cssSize: 'A4 portrait' },
  { id: 'Letter', label: 'Short / Letter (8.5 × 11 in)', width: '8.5in', height: '11in', cssSize: 'letter portrait' },
  { id: 'Legal', label: 'Long / Legal (8.5 × 13 in)', width: '8.5in', height: '13in', cssSize: '8.5in 13in' },
];

export function getBarangayByName(name) {
  return BARANGAYS.find((b) => b.name === name) || BARANGAYS[0];
}
