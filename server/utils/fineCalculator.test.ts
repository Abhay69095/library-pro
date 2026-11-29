import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOverdueAndFine, calculateDueDate, validateInventoryChange } from './fineCalculator';

test('Fine calculation: returned before due date has 0 overdue days and 0 fine', () => {
  const result = calculateOverdueAndFine('2026-11-15', '2026-11-10', 5);
  assert.equal(result.overdueDays, 0);
  assert.equal(result.fineAmount, 0);
  assert.equal(result.isOverdue, false);
});

test('Fine calculation: returned on exact due date has 0 fine', () => {
  const result = calculateOverdueAndFine('2026-11-15', '2026-11-15', 5);
  assert.equal(result.overdueDays, 0);
  assert.equal(result.fineAmount, 0);
  assert.equal(result.isOverdue, false);
});

test('Fine calculation: returned 3 days late charges ₹15 at ₹5/day', () => {
  const result = calculateOverdueAndFine('2026-11-15', '2026-11-18', 5);
  assert.equal(result.overdueDays, 3);
  assert.equal(result.fineAmount, 15);
  assert.equal(result.isOverdue, true);
});

test('Fine calculation: returned 7 days late charges ₹35 at ₹5/day', () => {
  const result = calculateOverdueAndFine('2026-11-10', '2026-11-17', 5);
  assert.equal(result.overdueDays, 7);
  assert.equal(result.fineAmount, 35);
  assert.equal(result.isOverdue, true);
});

test('calculateDueDate computes exact 14 days later', () => {
  const due = calculateDueDate('2026-11-01', 14);
  assert.equal(due, '2026-11-15');
});

test('validateInventoryChange prevents issuing when 0 copies available', () => {
  const result = validateInventoryChange(5, 0, 'issue');
  assert.equal(result.isValid, false);
  assert.equal(result.newAvailableCopies, 0);
});

test('validateInventoryChange decrements available copy on valid issue', () => {
  const result = validateInventoryChange(5, 3, 'issue');
  assert.equal(result.isValid, true);
  assert.equal(result.newAvailableCopies, 2);
});

test('validateInventoryChange prevents returning beyond total copies', () => {
  const result = validateInventoryChange(5, 5, 'return');
  assert.equal(result.isValid, false);
});

test('validateInventoryChange increments available copy on valid return', () => {
  const result = validateInventoryChange(5, 4, 'return');
  assert.equal(result.isValid, true);
  assert.equal(result.newAvailableCopies, 5);
});
