import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Rules = require('../js/school_rules.js');
const Catalog = require('../js/school_schema_catalog.js');

test('attendance percentage excludes Excused (E) and weights Half-day (H) at 0.5', () => {
  assert.equal(Rules.calcAttendancePct(['P', 'L', 'OD', 'H', 'A', 'E']), 70.0);
  assert.equal(Rules.calcAttendancePct(['E', 'E']), null);
  assert.equal(Rules.isLowAttendance(72.5, 75), true);
  assert.equal(Rules.isLowAttendance(75.0, 75), false);
});

test('grade band, assessment weight cap, and credit-weighted GPA/CGPA', () => {
  assert.deepEqual(Rules.resolveGradeBand(94), { letter: 'A', point: 4.0, status: 'pass' });
  assert.deepEqual(Rules.resolveGradeBand(52), { letter: 'F', point: 0.0, status: 'fail' });
  assert.equal(Rules.validateAssessmentWeights([20, 50, 30]).valid, true);
  assert.equal(Rules.validateAssessmentWeights([40, 40, 30]).valid, false);
  const gpa = Rules.calcTermGpa([
    { credits: 4, gradePoint: 4.0, status: 'published' },
    { credits: 3, gradePoint: 3.0, status: 'published' },
    { credits: 3, gradePoint: 0.0, status: 'withheld' },
  ]);
  assert.equal(gpa, 3.57);
});

test('finance invoice status derivation and library overdue fine', () => {
  assert.equal(Rules.deriveInvoiceStatus({ status: 'draft', totalAmount: 1000, paidAmount: 0, dueOn: '2020-01-01' }, '2026-01-01'), 'draft');
  assert.equal(Rules.deriveInvoiceStatus({ status: 'issued', totalAmount: 1000, paidAmount: 1000, dueOn: '2026-01-01' }, '2026-02-01'), 'paid');
  assert.equal(Rules.deriveInvoiceStatus({ status: 'issued', totalAmount: 1000, paidAmount: 400, dueOn: '2026-01-01' }, '2026-02-01'), 'partially_paid');
  assert.equal(Rules.deriveInvoiceStatus({ status: 'issued', totalAmount: 1000, paidAmount: 0, dueOn: '2026-01-01' }, '2026-02-01'), 'overdue');
  assert.equal(Rules.calcLibraryFine('2026-03-01', '2026-03-05', 0.5), 2.0);
  assert.equal(Rules.calcLibraryFine('2026-03-10', '2026-03-05', 0.5), 0);
});

test('canteen allergen hard block (anaphylaxis) and wallet daily limit guard', () => {
  const blocked = Rules.checkAllergenConflict(
    ['Peanuts', 'Gluten'],
    [{ allergen: 'Peanuts', severity: 'anaphylaxis' }],
  );
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.requiresOverride, false);

  const warned = Rules.checkAllergenConflict(
    ['Dairy'],
    [{ allergen: 'Dairy', severity: 'moderate' }],
  );
  assert.equal(warned.blocked, false);
  assert.equal(warned.requiresOverride, true);

  assert.equal(Rules.validateWalletDebit({ status: 'active', balance: 20, spentToday: 8, dailyLimit: 12 }, 5).ok, false);
  assert.equal(Rules.validateWalletDebit({ status: 'active', balance: 20, spentToday: 5, dailyLimit: 12 }, 5).newBalance, 15);
});

test('schema catalog matches SMS-SQL_97010932.sql exactly (26 schemas, 203 tables, 14 views)', () => {
  assert.equal(Catalog.totalSchemas, 26);
  assert.equal(Catalog.totalTables, 203);
  assert.equal(Catalog.totalViews, 14);
  assert.equal(Catalog.searchSchemas('canteen')[0].tables.length, 20);
  assert.equal(Catalog.searchSchemas('wallet').some((s) => s.name === 'canteen'), true);
});
