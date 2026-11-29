import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeCsvField, generateReportCsv } from './reportExporter.ts';

test('escapeCsvField properly wraps values with commas or quotes', () => {
  assert.equal(escapeCsvField('Clean Code'), '"Clean Code"');
  assert.equal(escapeCsvField('Martin, Fowler'), '"Martin, Fowler"');
  assert.equal(escapeCsvField('Book with "Quotes"'), '"Book with ""Quotes"""');
  assert.equal(escapeCsvField(null), '""');
  assert.equal(escapeCsvField(undefined), '""');
  assert.equal(escapeCsvField(123), '"123"');
});

test('generateReportCsv generates most_borrowed report CSV structure', () => {
  const result = generateReportCsv('most_borrowed', {
    mostBorrowed: [
      {
        bookId: '1',
        title: 'Design Patterns',
        author: 'Gang of Four',
        isbn: '978-0201633610',
        category: 'Software Engineering',
        totalCopies: 5,
        availableCopies: 3,
        borrowCount: 12,
      },
    ],
  });

  assert.ok(result.filename.startsWith('absontech_most_borrowed_books_'));
  assert.ok(result.content.includes('Rank'));
  assert.ok(result.content.includes('Design Patterns'));
  assert.ok(result.content.includes('Gang of Four'));
  assert.ok(result.content.includes('"12"'));
});

test('generateReportCsv generates overdue report CSV structure', () => {
  const result = generateReportCsv('overdue', {
    overdueList: [
      {
        _id: 'tx-1',
        student: { fullName: 'Aarav Sharma', studentId: 'CS2023001', department: 'Computer Science' },
        book: { title: 'Clean Code', isbn: '978-0132350884' },
        issueDate: '2026-10-01',
        dueDate: '2026-10-15',
        overdueDays: 4,
        fineAmount: 20,
        finePaymentStatus: 'unpaid',
      },
    ],
  });

  assert.ok(result.filename.startsWith('absontech_overdue_loans_report_'));
  assert.ok(result.content.includes('Aarav Sharma'));
  assert.ok(result.content.includes('CS2023001'));
  assert.ok(result.content.includes('Clean Code'));
  assert.ok(result.content.includes('"4"'));
  assert.ok(result.content.includes('"20"'));
});

test('generateReportCsv generates fines audit CSV structure', () => {
  const result = generateReportCsv('fines', {
    fineReport: {
      summary: { totalGenerated: 150, totalCollected: 100, totalOutstanding: 50 },
      fineHistory: [
        {
          studentName: 'Priya Patel',
          studentId: 'CS2023002',
          bookTitle: 'Algorithms',
          dueDate: '2026-10-10',
          returnDate: '2026-10-14',
          daysOverdue: 4,
          fineAmount: 20,
          status: 'paid',
        },
      ],
    },
  });

  assert.ok(result.filename.startsWith('absontech_fine_collection_audit_'));
  assert.ok(result.content.includes('Priya Patel'));
  assert.ok(result.content.includes('Algorithms'));
  assert.ok(result.content.includes('paid'));
});

test('generateReportCsv generates student leaderboard report CSV structure', () => {
  const result = generateReportCsv('students', {
    studentReport: [
      {
        fullName: 'Kavya Nair',
        studentId: 'EE2023004',
        department: 'Electrical Engineering',
        semester: 4,
        totalBorrowed: 9,
        currentlyIssued: 2,
        totalReturned: 7,
        outstandingFine: 0,
      },
    ],
  });

  assert.ok(result.filename.startsWith('absontech_student_borrowing_leaderboard_'));
  assert.ok(result.content.includes('Kavya Nair'));
  assert.ok(result.content.includes('EE2023004'));
  assert.ok(result.content.includes('"9"'));
});

test('generateReportCsv generates comprehensive all reports CSV structure', () => {
  const result = generateReportCsv('all', {
    mostBorrowed: [{ title: 'Operating Systems', author: 'Tanenbaum', isbn: '978-0133591620', category: 'CS', availableCopies: 2, totalCopies: 4, borrowCount: 5 }],
    overdueList: [{ student: { fullName: 'Vikram Malhotra', studentId: 'CS2023005' }, book: { title: 'Modern OS' }, dueDate: '2026-10-20', overdueDays: 3, fineAmount: 15, finePaymentStatus: 'unpaid' }],
    fineReport: { summary: { totalGenerated: 15, totalCollected: 0, totalOutstanding: 15 }, fineHistory: [] },
    studentReport: [{ fullName: 'Vikram Malhotra', studentId: 'CS2023005', department: 'CS', totalBorrowed: 3, currentlyIssued: 1, totalReturned: 2, outstandingFine: 15 }],
  });

  assert.ok(result.filename.startsWith('absontech_comprehensive_library_audit_'));
  assert.ok(result.content.includes('SECTION 1: TOP BORROWED BOOKS') || result.content.includes('MOST BORROWED BOOKS'));
  assert.ok(result.content.includes('Tanenbaum'));
  assert.ok(result.content.includes('Vikram Malhotra'));
});
