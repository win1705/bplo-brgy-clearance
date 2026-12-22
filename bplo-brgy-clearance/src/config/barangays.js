export const PAPER_SIZES = [
  { id: 'A4', label: 'A4 (210 × 297 mm)', width: '210mm', height: '297mm', cssSize: '210mm 297mm' },
  { id: 'Letter', label: 'Letter (8.5 × 11 in)', width: '8.5in', height: '11in', cssSize: '8.5in 11in' },
  { id: 'Legal', label: 'Legal (8.5 × 14 in)', width: '8.5in', height: '14in', cssSize: '8.5in 14in' },
];

export const BARANGAYS = [
  { id: 'banaban', name: 'Banaban', captain: 'HON. FERNANDO P. DELA TORRE', template: '/templates/banaban.jpg' },
  { id: 'baybay', name: 'Baybay', captain: 'HON. JOSE RICKY A. DELOS SANTOS', template: '/templates/baybay.jpg' },
  { id: 'binagbag', name: 'Binagbag', captain: 'HON. CHRISTOPHER F. VILLARAMA', template: '/templates/binagbag.jpg' },
  { id: 'donacion', name: 'Donacion', captain: 'HON. JESSIE SP. CALDERON', template: '/templates/donacion.jpg' },
  { id: 'encanto', name: 'Encanto', captain: 'HON. CRISOSTOMO S. GARCIA', template: '/templates/encanto.jpg' },
  { id: 'laog', name: 'Laog', captain: 'HON. PATERNO B. MANAYAO JR.', template: '/templates/laog.jpg' },
  { id: 'marungko', name: 'Marungko', captain: 'HON. DORIS DG. RAMOS', template: '/templates/marungko.jpg' },
  { id: 'niugan', name: 'Niugan', captain: 'HON. ROBERTO L. MAXIMO', template: '/templates/niugan.jpg' },
  { id: 'paltok', name: 'Paltok', captain: 'HON. VILLAMOR R. LAZARO JR.', template: '/templates/paltok.jpg' },
  // I-add mo lang dito ang remaining 7 barangays kapag na-upload mo na sa public/templates/
];

export function getBarangayByName(name) {
  return BARANGAYS.find((b) => b.name === name) || BARANGAYS[0];
}
