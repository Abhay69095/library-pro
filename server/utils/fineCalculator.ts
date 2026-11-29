/**
 * Library Fine and Date Calculation Utilities
 */

export interface FineCalculationResult {
  overdueDays: number;
  fineAmount: number;
  isOverdue: boolean;
}

/**
 * Calculates overdue days and fine amount based on due date and actual return date (or current date).
 * Formula:
 * Overdue Days = max(0, difference in calendar days between returnDate/currentDate and dueDate)
 * Fine Amount = Overdue Days * finePerDay (default ₹5)
 */
export function calculateOverdueAndFine(
  dueDateStr: string | Date,
  returnDateStr?: string | Date | null,
  finePerDay: number = 5
): FineCalculationResult {
  const due = new Date(dueDateStr);
  const targetDate = returnDateStr ? new Date(returnDateStr) : new Date();

  // Normalize to UTC calendar days (midnight) to avoid timezone discrepancies
  const dueMidnight = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
  const targetMidnight = Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());

  const diffTime = targetMidnight - dueMidnight;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  const overdueDays = Math.max(0, diffDays);
  const fineAmount = overdueDays * finePerDay;

  return {
    overdueDays,
    fineAmount,
    isOverdue: overdueDays > 0,
  };
}

/**
 * Calculates the default due date given an issue date and borrowing period in days.
 */
export function calculateDueDate(issueDate: string | Date, borrowingDays: number = 14): string {
  const date = new Date(issueDate);
  date.setDate(date.getDate() + borrowingDays);
  return date.toISOString().split('T')[0];
}

/**
 * Validates stock changes when issuing or returning books.
 */
export function validateInventoryChange(
  totalCopies: number,
  availableCopies: number,
  change: 'issue' | 'return'
): { isValid: boolean; newAvailableCopies: number; message?: string } {
  if (change === 'issue') {
    if (availableCopies <= 0) {
      return { isValid: false, newAvailableCopies: availableCopies, message: 'No copies available for issue' };
    }
    return { isValid: true, newAvailableCopies: availableCopies - 1 };
  } else {
    if (availableCopies >= totalCopies) {
      return { isValid: false, newAvailableCopies: availableCopies, message: 'Available copies cannot exceed total copies' };
    }
    return { isValid: true, newAvailableCopies: availableCopies + 1 };
  }
}
