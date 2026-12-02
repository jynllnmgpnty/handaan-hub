const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidUuid,
  isValidEmail,
  calculateRentalDuration,
  sanitizeString,
} = require('../utils/validators');
const {
  TANAUAN_BARANGAYS,
  normalizeTanauanAddress,
} = require('../config/tanauanBarangays');

describe('Validators Unit Tests', () => {
  it('validates UUIDs properly', () => {
    assert.equal(isValidUuid('11111111-1111-4111-8111-111111111111'), true);
    assert.equal(isValidUuid('not-a-uuid'), false);
    assert.equal(isValidUuid(''), false);
  });

  it('validates email addresses', () => {
    assert.equal(isValidEmail('maria.host@handaanhub.ph'), true);
    assert.equal(isValidEmail('invalid-email'), false);
  });

  it('calculates inclusive rental duration correctly', () => {
    assert.equal(calculateRentalDuration('2026-12-10', '2026-12-10'), 1);
    assert.equal(calculateRentalDuration('2026-12-10', '2026-12-12'), 3);
    assert.equal(calculateRentalDuration('2026-12-12', '2026-12-10'), -1);
    assert.equal(calculateRentalDuration('2026-02-30', '2026-03-01'), null);
  });

  it('sanitizes and trims strings', () => {
    assert.equal(sanitizeString('  Tanauan City  ', 20), 'Tanauan City');
    assert.equal(sanitizeString('abcdef', 3), 'abc');
  });

  it('enforces all 48 official Tanauan City barangays and rejects other cities', () => {
    assert.equal(TANAUAN_BARANGAYS.length, 48);
    assert.equal(normalizeTanauanAddress('Darasa'), 'Brgy. Darasa, Tanauan City, Batangas');
    assert.equal(normalizeTanauanAddress('Brgy. Poblacion 1'), 'Brgy. Poblacion Barangay 1, Tanauan City, Batangas');
    assert.equal(normalizeTanauanAddress('Brgy. Banadero, Tanauan City, Batangas'), 'Brgy. Bañadero, Tanauan City, Batangas');
    assert.equal(normalizeTanauanAddress('Brgy. Sabang, Lipa City, Batangas'), null);
    assert.equal(normalizeTanauanAddress('Makati City, Metro Manila'), null);
  });
});
