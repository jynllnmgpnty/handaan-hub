const TANAUAN_BARANGAYS = [
  'Altura Bata',
  'Altura Matanda',
  'Altura South',
  'Ambulong',
  'Bagbag',
  'Bagumbayan',
  'Balele',
  'Bañadero',
  'Banjo East',
  'Banjo Laurel (Banjo West)',
  'Bilog-bilog',
  'Boot',
  'Cale',
  'Darasa',
  'Gonzales',
  'Hidalgo',
  'Janopol Occidental',
  'Janopol Oriental',
  'Laurel',
  'Luyos',
  'Mabini',
  'Malaking Pulo',
  'Maria Paz',
  'Maugat',
  'Montaña (Ik-ik)',
  'Natatas',
  'Pagaspas',
  'Pantay Bata',
  'Pantay Matanda',
  'Poblacion Barangay 1',
  'Poblacion Barangay 2',
  'Poblacion Barangay 3',
  'Poblacion Barangay 4',
  'Poblacion Barangay 5',
  'Poblacion Barangay 6',
  'Poblacion Barangay 7',
  'Sala',
  'Sambat',
  'San Jose',
  'Santol (Doña Jacoba Garcia)',
  'Santor',
  'Sulpoc',
  'Suplang',
  'Talaga',
  'Tinurik',
  'Trapiche',
  'Ulango',
  'Wawa',
];

function stripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const LOOKUP = new Map();
for (const name of TANAUAN_BARANGAYS) {
  LOOKUP.set(stripAccents(name), name);
}
// Common aliases for official Tanauan barangays
LOOKUP.set('altura-south', 'Altura South');
LOOKUP.set('banadero', 'Bañadero');
LOOKUP.set('banjo west', 'Banjo Laurel (Banjo West)');
LOOKUP.set('banjo laurel', 'Banjo Laurel (Banjo West)');
LOOKUP.set('janopol', 'Janopol Occidental');
LOOKUP.set('montana', 'Montaña (Ik-ik)');
LOOKUP.set('santol', 'Santol (Doña Jacoba Garcia)');
for (let i = 1; i <= 7; i++) {
  LOOKUP.set(`poblacion ${i}`, `Poblacion Barangay ${i}`);
  LOOKUP.set(`poblacion brgy ${i}`, `Poblacion Barangay ${i}`);
  LOOKUP.set(`poblacion brgy. ${i}`, `Poblacion Barangay ${i}`);
}

/**
 * Validates that an input refers to one of the 48 official barangays of
 * Tanauan City, Batangas, and returns the standardized address:
 * "Brgy. <Official Name>, Tanauan City, Batangas"
 * Returns null if the input is from another city or not a valid Tanauan barangay.
 */
function normalizeTanauanAddress(rawInput) {
  if (typeof rawInput !== 'string') return null;
  let cleaned = rawInput.trim();
  if (!cleaned) return null;

  // Reject explicitly if another city/municipality is mentioned
  const lower = stripAccents(cleaned);
  if (lower.includes(',')) {
    const parts = lower.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2 && !parts[1].includes('tanauan')) {
      return null;
    }
    cleaned = cleaned.split(',')[0].trim();
  }

  // Strip leading "Brgy." / "Barangay"
  const withoutPrefix = cleaned.replace(/^(brgy\.?|barangay)\s+/i, '').trim();
  const canonical = LOOKUP.get(stripAccents(withoutPrefix));
  if (!canonical) return null;

  return `Brgy. ${canonical}, Tanauan City, Batangas`;
}

module.exports = {
  TANAUAN_BARANGAYS,
  normalizeTanauanAddress,
};
