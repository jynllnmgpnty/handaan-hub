const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidUuid,
  isValidEmail,
  calculateRentalDuration,
  sanitizeString,
} = require('../utils/validators');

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
});
