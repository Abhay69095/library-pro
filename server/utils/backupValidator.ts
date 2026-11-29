/**
 * Database Backup and Restore Validation Utilities
 */

export interface BackupValidationResult {
  isValid: boolean;
  error?: string;
  stats?: {
    adminsCount: number;
    booksCount: number;
    studentsCount: number;
    transactionsCount: number;
    categoriesCount: number;
  };
}

export function validateBackupPayload(payload: any): BackupValidationResult {
  if (!payload || typeof payload !== 'object') {
    return { isValid: false, error: 'Backup payload must be a valid JSON object.' };
  }

  // Support both wrapped format { version, timestamp, data: { ... } } and direct schema format { books: [], students: [] }
  const data = payload.data && typeof payload.data === 'object' ? payload.data : payload;

  if (!Array.isArray(data.books)) {
    return { isValid: false, error: 'Malformed backup: "books" collection must be an array.' };
  }

  if (!Array.isArray(data.students)) {
    return { isValid: false, error: 'Malformed backup: "students" collection must be an array.' };
  }

  if (!Array.isArray(data.transactions)) {
    return { isValid: false, error: 'Malformed backup: "transactions" collection must be an array.' };
  }

  if (!Array.isArray(data.categories)) {
    return { isValid: false, error: 'Malformed backup: "categories" collection must be an array.' };
  }

  // Validate basic schema for books
  for (let i = 0; i < Math.min(data.books.length, 5); i++) {
    const b = data.books[i];
    if (!b || typeof b.title !== 'string' || typeof b.isbn !== 'string') {
      return { isValid: false, error: `Invalid book record at index ${i}: title and isbn are required strings.` };
    }
  }

  // Validate basic schema for students
  for (let i = 0; i < Math.min(data.students.length, 5); i++) {
    const s = data.students[i];
    if (!s || typeof s.fullName !== 'string' || typeof s.studentId !== 'string') {
      return { isValid: false, error: `Invalid student record at index ${i}: fullName and studentId are required strings.` };
    }
  }

  return {
    isValid: true,
    stats: {
      adminsCount: Array.isArray(data.admins) ? data.admins.length : 0,
      booksCount: data.books.length,
      studentsCount: data.students.length,
      transactionsCount: data.transactions.length,
      categoriesCount: data.categories.length,
    },
  };
}
