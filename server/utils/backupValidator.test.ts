import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBackupPayload } from './backupValidator';

test('validateBackupPayload rejects null or non-object payloads', () => {
  assert.equal(validateBackupPayload(null).isValid, false);
  assert.equal(validateBackupPayload('string').isValid, false);
  assert.equal(validateBackupPayload([]).isValid, false);
});

test('validateBackupPayload rejects payloads missing collections', () => {
  const missingBooks = { students: [], transactions: [], categories: [] };
  const res = validateBackupPayload(missingBooks);
  assert.equal(res.isValid, false);
  assert.match(res.error || '', /books/);
});

test('validateBackupPayload accepts valid wrapped backup format', () => {
  const valid = {
    version: '1.0',
    timestamp: new Date().toISOString(),
    data: {
      admins: [{ _id: '1', email: 'admin@library.com' }],
      books: [{ _id: 'b1', title: 'Clean Code', isbn: '978-0132350884' }],
      students: [{ _id: 's1', fullName: 'Aarav Sharma', studentId: 'STU001' }],
      transactions: [],
      categories: [{ _id: 'c1', name: 'Computer Science', description: '' }],
    },
  };
  const res = validateBackupPayload(valid);
  assert.equal(res.isValid, true);
  assert.equal(res.stats?.booksCount, 1);
  assert.equal(res.stats?.studentsCount, 1);
});

test('validateBackupPayload accepts valid direct schema format', () => {
  const validDirect = {
    admins: [],
    books: [{ _id: 'b1', title: 'Introduction to Algorithms', isbn: '978-0262033848' }],
    students: [{ _id: 's1', fullName: 'Priya Patel', studentId: 'STU002' }],
    transactions: [],
    categories: [],
  };
  const res = validateBackupPayload(validDirect);
  assert.equal(res.isValid, true);
  assert.equal(res.stats?.booksCount, 1);
});

test('validateBackupPayload catches malformed book records', () => {
  const badBook = {
    books: [{ _id: 'b1' }], // missing title and isbn
    students: [],
    transactions: [],
    categories: [],
  };
  const res = validateBackupPayload(badBook);
  assert.equal(res.isValid, false);
  assert.match(res.error || '', /title and isbn/);
});
