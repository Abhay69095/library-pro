import { Request, Response } from 'express';
import { db } from '../db/database';
import { calculateOverdueAndFine, calculateDueDate, validateInventoryChange } from '../utils/fineCalculator';
import { AuthRequest } from '../middleware/auth';

export async function getTransactions(req: Request, res: Response) {
  try {
    const { status, studentId, bookId, search, page = 1, limit = 50 } = req.query;
    const settings = db.getSettings();

    let list = db.getPopulatedTransactions();

    // Dynamically calculate overdue days and fine for active issues based on current date
    list = list.map(t => {
      if (t.status === 'issued') {
        const calc = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
        return {
          ...t,
          overdueDays: calc.overdueDays,
          fineAmount: calc.fineAmount,
          finePaymentStatus: calc.fineAmount > 0 ? (t.finePaymentStatus === 'paid' ? 'paid' : 'unpaid') : 'none',
        };
      }
      return t;
    });

    if (status) {
      if (status === 'issued') {
        list = list.filter(t => t.status === 'issued');
      } else if (status === 'returned') {
        list = list.filter(t => t.status === 'returned');
      } else if (status === 'overdue') {
        list = list.filter(t => t.status === 'issued' && t.overdueDays > 0);
      } else if (status === 'fine_paid') {
        list = list.filter(t => t.finePaymentStatus === 'paid');
      } else if (status === 'fine_unpaid') {
        list = list.filter(t => t.finePaymentStatus === 'unpaid' && t.fineAmount > 0);
      }
    }

    if (studentId) {
      list = list.filter(t => t.student && (t.student._id === studentId || t.student.studentId === studentId));
    }

    if (bookId) {
      list = list.filter(t => t.book && (t.book._id === bookId || t.book.isbn === bookId));
    }

    if (search) {
      const q = String(search).toLowerCase().trim();
      list = list.filter(t =>
        t._id.toLowerCase().includes(q) ||
        (t.student && (t.student.fullName.toLowerCase().includes(q) || t.student.studentId.toLowerCase().includes(q))) ||
        (t.book && (t.book.title.toLowerCase().includes(q) || t.book.isbn.toLowerCase().includes(q)))
      );
    }

    const totalCount = list.length;
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const startIndex = (pageNum - 1) * limitNum;
    const paginated = list.slice(startIndex, startIndex + limitNum);

    return res.status(200).json({
      success: true,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      transactions: paginated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching transactions' });
  }
}

export async function getTransactionById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const list = db.getPopulatedTransactions();
    const tx = list.find(t => t._id === id);

    if (!tx) {
      return res.status(404).json({ success: false, message: 'Transaction record not found' });
    }

    const settings = db.getSettings();
    if (tx.status === 'issued') {
      const calc = calculateOverdueAndFine(tx.dueDate, null, settings.finePerDay);
      tx.overdueDays = calc.overdueDays;
      tx.fineAmount = calc.fineAmount;
    }

    return res.status(200).json({ success: true, transaction: tx });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching transaction' });
  }
}

export async function issueBook(req: Request, res: Response) {
  try {
    const { studentId, bookId, issueDate, dueDate, borrowingDays, notes } = req.body;

    if (!studentId || !bookId) {
      return res.status(400).json({ success: false, message: 'Student ID and Book ID are required to issue a book.' });
    }

    // 1. Validate student
    const student = db.findStudentById(studentId) || db.findStudentByStudentId(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Selected student does not exist.' });
    }

    if (student.status === 'inactive') {
      return res.status(400).json({
        success: false,
        message: `Student ${student.fullName} (${student.studentId}) is marked as Inactive and cannot borrow books.`,
      });
    }

    // 2. Validate borrowing limit and duplicate active issue
    const settings = db.getSettings();
    const activeStudentTransactions = db.getTransactions().filter(
      t => (typeof t.student === 'object' ? t.student._id : t.student) === student._id && t.status === 'issued'
    );

    if (activeStudentTransactions.length >= settings.maxBorrowLimit) {
      return res.status(400).json({
        success: false,
        message: `Student has reached the maximum borrowing limit of ${settings.maxBorrowLimit} books. They must return an issued book first.`,
      });
    }

    const duplicateIssue = activeStudentTransactions.find(
      t => (typeof t.book === 'object' ? t.book._id : t.book) === bookId
    );

    if (duplicateIssue) {
      return res.status(400).json({
        success: false,
        message: `Student already has an active issue of this same book (Issued on ${duplicateIssue.issueDate}). Duplicate active borrowing is not allowed.`,
      });
    }

    // 3. Validate book availability
    const book = db.findBookById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Selected book does not exist.' });
    }

    const inventoryValidation = validateInventoryChange(book.totalCopies, book.availableCopies, 'issue');
    if (!inventoryValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: inventoryValidation.message || 'No copies available for issue at this moment.',
      });
    }

    // 4. Calculate dates
    const effectiveIssueDate = issueDate ? issueDate : new Date().toISOString().split('T')[0];
    const days = borrowingDays ? Number(borrowingDays) : settings.borrowingPeriodDays;
    const effectiveDueDate = dueDate ? dueDate : calculateDueDate(effectiveIssueDate, days);

    // 5. Decrement stock
    db.updateBook(book._id, { availableCopies: inventoryValidation.newAvailableCopies });

    // 6. Create transaction record
    const newTx = db.createTransaction({
      student: student._id,
      book: book._id,
      issueDate: effectiveIssueDate,
      dueDate: effectiveDueDate,
      returnDate: null,
      status: 'issued',
      overdueDays: 0,
      fineAmount: 0,
      finePaymentStatus: 'none',
      notes: notes || '',
      paymentHistory: [],
    });

    const populatedTx = {
      ...newTx,
      student,
      book,
    };

    return res.status(201).json({
      success: true,
      message: `Book "${book.title}" successfully issued to ${student.fullName}. Due date: ${effectiveDueDate}`,
      transaction: populatedTx,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error processing book issue' });
  }
}

export async function returnBook(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { returnDate, finePaymentStatus, notes, paymentMethod } = req.body;

    const tx = db.findTransactionById(id);
    if (!tx) {
      return res.status(404).json({ success: false, message: 'Transaction record not found.' });
    }

    if (tx.status === 'returned') {
      return res.status(400).json({ success: false, message: 'This book has already been returned.' });
    }

    const bookId = typeof tx.book === 'object' ? (tx.book as any)._id : tx.book;
    const book = db.findBookById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Associated book not found.' });
    }

    const settings = db.getSettings();
    const effectiveReturnDate = returnDate ? returnDate : new Date().toISOString().split('T')[0];

    // Accurate calendar-day fine calculation
    const fineResult = calculateOverdueAndFine(tx.dueDate, effectiveReturnDate, settings.finePerDay);

    let paymentStatus = tx.finePaymentStatus;
    const paymentHistory = [...tx.paymentHistory];

    if (fineResult.fineAmount === 0) {
      paymentStatus = 'none';
    } else {
      if (finePaymentStatus === 'paid') {
        paymentStatus = 'paid';
        paymentHistory.push({
          amount: fineResult.fineAmount,
          paidAt: new Date().toISOString(),
          recordedBy: req.user ? req.user.name : 'System Admin',
          paymentMethod: paymentMethod || 'Cash',
        });
      } else if (finePaymentStatus === 'waived') {
        paymentStatus = 'waived';
      } else {
        paymentStatus = 'unpaid';
      }
    }

    // Increment inventory available copies safely
    const inventoryValidation = validateInventoryChange(book.totalCopies, book.availableCopies, 'return');
    if (inventoryValidation.isValid) {
      db.updateBook(book._id, { availableCopies: inventoryValidation.newAvailableCopies });
    }

    const updatedTx = db.updateTransaction(id, {
      status: 'returned',
      returnDate: effectiveReturnDate,
      overdueDays: fineResult.overdueDays,
      fineAmount: fineResult.fineAmount,
      finePaymentStatus: paymentStatus,
      notes: notes !== undefined ? notes : tx.notes,
      paymentHistory,
    });

    const studentId = typeof tx.student === 'object' ? (tx.student as any)._id : tx.student;
    const student = db.findStudentById(studentId);

    return res.status(200).json({
      success: true,
      message: `Book "${book.title}" returned successfully.${fineResult.fineAmount > 0 ? ` Calculated fine: ₹${fineResult.fineAmount} (${fineResult.overdueDays} days overdue).` : ' Returned on time, ₹0 fine.'}`,
      transaction: {
        ...updatedTx,
        student,
        book,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error returning book' });
  }
}

export async function payFine(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { amount, paymentMethod = 'Cash' } = req.body;

    const tx = db.findTransactionById(id);
    if (!tx) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    if (tx.fineAmount <= 0) {
      return res.status(400).json({ success: false, message: 'No fine is owed for this transaction.' });
    }

    const payAmount = amount ? Number(amount) : tx.fineAmount;
    const paymentHistory = [...tx.paymentHistory];

    paymentHistory.push({
      amount: payAmount,
      paidAt: new Date().toISOString(),
      recordedBy: req.user ? req.user.name : 'System Admin',
      paymentMethod,
    });

    const updatedTx = db.updateTransaction(id, {
      finePaymentStatus: 'paid',
      paymentHistory,
    });

    return res.status(200).json({
      success: true,
      message: `Fine payment of ₹${payAmount} recorded successfully via ${paymentMethod}.`,
      transaction: updatedTx,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error processing fine payment' });
  }
}

export async function exportTransactionsCsv(req: Request, res: Response) {
  try {
    const transactions = db.getPopulatedTransactions();
    const settings = db.getSettings();

    const headers = [
      'Transaction ID',
      'Student Name',
      'Student ID',
      'Student Email',
      'Book Title',
      'ISBN',
      'Issue Date',
      'Due Date',
      'Return Date',
      'Status',
      'Days Overdue',
      'Fine Amount (INR)',
      'Fine Status',
    ];

    const rows = transactions.map(t => {
      let overdueDays = t.overdueDays;
      let fineAmount = t.fineAmount;

      if (t.status === 'issued') {
        const calc = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
        overdueDays = calc.overdueDays;
        fineAmount = calc.fineAmount;
      }

      return [
        `"${t._id}"`,
        `"${t.student?.fullName || 'N/A'}"`,
        `"${t.student?.studentId || 'N/A'}"`,
        `"${t.student?.email || 'N/A'}"`,
        `"${t.book?.title.replace(/"/g, '""') || 'N/A'}"`,
        `"${t.book?.isbn || 'N/A'}"`,
        `"${t.issueDate}"`,
        `"${t.dueDate}"`,
        `"${t.returnDate || 'Not Returned'}"`,
        `"${t.status.toUpperCase()}"`,
        overdueDays,
        fineAmount,
        `"${t.finePaymentStatus.toUpperCase()}"`,
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="library_transactions.csv"');
    return res.status(200).send(csvContent);
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error exporting CSV' });
  }
}
