import { Request, Response } from 'express';
import { db } from '../db/database';
import { calculateOverdueAndFine } from '../utils/fineCalculator';

export async function getDashboardStats(req: Request, res: Response) {
  try {
    const books = db.getBooks();
    const students = db.getStudents();
    const transactions = db.getPopulatedTransactions();
    const settings = db.getSettings();

    // 1. Total book copies
    const totalBookCopies = books.reduce((acc, b) => acc + b.totalCopies, 0);

    // 2. Total registered students
    const totalStudents = students.length;

    // 3. Active issued books
    const activeIssued = transactions.filter(t => t.status === 'issued');
    const issuedCount = activeIssued.length;

    // 4. Overdue books
    const overdueTransactions = activeIssued.map(t => {
      const calc = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
      return {
        ...t,
        overdueDays: calc.overdueDays,
        fineAmount: calc.fineAmount,
        isOverdue: calc.isOverdue,
      };
    }).filter(t => t.isOverdue);
    const overdueCount = overdueTransactions.length;

    // 5. Total available book copies
    const availableBookCopies = books.reduce((acc, b) => acc + b.availableCopies, 0);

    // 6. Total fines collected (all time paid fines)
    let totalFinesCollected = 0;
    transactions.forEach(t => {
      if (t.paymentHistory && t.paymentHistory.length > 0) {
        t.paymentHistory.forEach(p => {
          totalFinesCollected += p.amount;
        });
      } else if (t.finePaymentStatus === 'paid' && t.fineAmount > 0) {
        totalFinesCollected += t.fineAmount;
      }
    });

    // 7. Outstanding unpaid fines
    let totalOutstandingFines = 0;
    overdueTransactions.forEach(t => {
      totalOutstandingFines += t.fineAmount;
    });
    transactions.filter(t => t.status === 'returned' && t.finePaymentStatus === 'unpaid').forEach(t => {
      totalOutstandingFines += t.fineAmount;
    });

    // 8. Monthly Book Issue & Return statistics (last 6 months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = new Date();
    const monthlyDataMap: { [key: string]: { month: string; issued: number; returned: number } } = {};

    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      monthlyDataMap[key] = { month: label, issued: 0, returned: 0 };
    }

    transactions.forEach(t => {
      if (t.issueDate) {
        const issueKey = t.issueDate.substring(0, 7);
        if (monthlyDataMap[issueKey]) {
          monthlyDataMap[issueKey].issued += 1;
        }
      }
      if (t.returnDate) {
        const returnKey = t.returnDate.substring(0, 7);
        if (monthlyDataMap[returnKey]) {
          monthlyDataMap[returnKey].returned += 1;
        }
      }
    });

    const monthlyChart = Object.values(monthlyDataMap);

    // 9. Book Return Statistics (Donut/Ratio)
    const returnedCount = transactions.filter(t => t.status === 'returned').length;
    const returnStats = [
      { name: 'Currently Issued', value: issuedCount, color: '#3B82F6' },
      { name: 'Returned Books', value: returnedCount, color: '#10B981' },
      { name: 'Overdue Books', value: overdueCount, color: '#EF4444' },
    ];

    // 10. Most Borrowed Books (Top 5)
    const borrowCountMap: { [bookId: string]: number } = {};
    transactions.forEach(t => {
      const bId = typeof t.book === 'object' ? t.book._id : t.book;
      borrowCountMap[bId] = (borrowCountMap[bId] || 0) + 1;
    });

    const mostBorrowedBooks = Object.entries(borrowCountMap)
      .map(([bookId, count]) => {
        const book = db.findBookById(bookId);
        return {
          bookId,
          count,
          title: book?.title || 'Unknown Title',
          author: book?.author || 'Unknown Author',
          coverImage: book?.coverImage || '',
          category: book?.category || 'General',
          availableCopies: book?.availableCopies ?? 0,
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 11. Recent Activities
    const recentActivities = [
      ...transactions.map(t => ({
        type: t.status === 'issued' ? 'issue' : 'return',
        id: t._id,
        date: t.returnDate || t.issueDate,
        title: t.status === 'issued' ? 'Book Issued' : 'Book Returned',
        description: `"${t.book?.title}" ${t.status === 'issued' ? 'issued to' : 'returned by'} ${t.student?.fullName}`,
        studentName: t.student?.fullName,
        bookTitle: t.book?.title,
        status: t.status,
      })),
      ...students.map(s => ({
        type: 'registration',
        id: s._id,
        date: s.registrationDate,
        title: 'New Student Registered',
        description: `${s.fullName} registered under ${s.department}`,
        studentName: s.fullName,
        bookTitle: '',
        status: 'active',
      })),
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);

    // 12. Overdue Notifications (immediate alerts for top nav and dashboard)
    const overdueNotifications = overdueTransactions.map(t => ({
      transactionId: t._id,
      studentName: t.student?.fullName,
      studentEmail: t.student?.email,
      studentPhone: t.student?.phone,
      studentId: t.student?.studentId,
      bookTitle: t.book?.title,
      dueDate: t.dueDate,
      overdueDays: t.overdueDays,
      fineAmount: t.fineAmount,
    }));

    return res.status(200).json({
      success: true,
      stats: {
        totalBooks: totalBookCopies,
        uniqueTitles: books.length,
        totalStudents,
        issuedBooks: issuedCount,
        overdueBooks: overdueCount,
        availableBooks: availableBookCopies,
        totalFinesCollected,
        totalOutstandingFines,
      },
      monthlyChart,
      returnStats,
      mostBorrowedBooks,
      recentActivities,
      overdueNotifications,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching dashboard stats' });
  }
}

export async function getMostBorrowedReport(req: Request, res: Response) {
  try {
    const transactions = db.getPopulatedTransactions();
    const borrowCountMap: { [bookId: string]: number } = {};

    transactions.forEach(t => {
      const bId = typeof t.book === 'object' ? t.book._id : t.book;
      borrowCountMap[bId] = (borrowCountMap[bId] || 0) + 1;
    });

    const report = Object.entries(borrowCountMap)
      .map(([bookId, count]) => {
        const book = db.findBookById(bookId);
        return {
          bookId,
          borrowCount: count,
          title: book?.title || 'Unknown Title',
          author: book?.author || 'Unknown Author',
          isbn: book?.isbn || 'N/A',
          category: book?.category || 'General',
          coverImage: book?.coverImage || '',
          totalCopies: book?.totalCopies || 0,
          availableCopies: book?.availableCopies || 0,
        };
      })
      .sort((a, b) => b.borrowCount - a.borrowCount)
      .slice(0, 10);

    return res.status(200).json({ success: true, report });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error generating most borrowed report' });
  }
}

export async function getOverdueReport(req: Request, res: Response) {
  try {
    const settings = db.getSettings();
    const transactions = db.getPopulatedTransactions();

    const overdueRecords = transactions
      .filter(t => t.status === 'issued')
      .map(t => {
        const calc = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
        return {
          ...t,
          overdueDays: calc.overdueDays,
          fineAmount: calc.fineAmount,
          isOverdue: calc.isOverdue,
        };
      })
      .filter(t => t.isOverdue)
      .sort((a, b) => b.overdueDays - a.overdueDays);

    const totalOverdueFines = overdueRecords.reduce((sum, r) => sum + r.fineAmount, 0);

    return res.status(200).json({
      success: true,
      totalCount: overdueRecords.length,
      totalFineOwed: totalOverdueFines,
      records: overdueRecords,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error generating overdue report' });
  }
}

export async function getFineReport(req: Request, res: Response) {
  try {
    const transactions = db.getPopulatedTransactions();
    const settings = db.getSettings();

    let totalGenerated = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;

    const monthlyFines: { [month: string]: { month: string; collected: number; generated: number } } = {};

    transactions.forEach(t => {
      let fine = t.fineAmount;
      if (t.status === 'issued') {
        const calc = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
        fine = calc.fineAmount;
      }

      totalGenerated += fine;

      if (t.paymentHistory && t.paymentHistory.length > 0) {
        t.paymentHistory.forEach(p => {
          totalCollected += p.amount;
          const monthKey = p.paidAt.substring(0, 7);
          if (!monthlyFines[monthKey]) {
            monthlyFines[monthKey] = { month: monthKey, collected: 0, generated: 0 };
          }
          monthlyFines[monthKey].collected += p.amount;
        });
      } else if (t.finePaymentStatus === 'paid' && fine > 0) {
        totalCollected += fine;
      }

      if (t.finePaymentStatus === 'unpaid' && fine > 0) {
        totalOutstanding += fine;
      }
    });

    const fineHistory = transactions
      .filter(t => t.fineAmount > 0)
      .map(t => ({
        transactionId: t._id,
        studentName: t.student?.fullName,
        studentId: t.student?.studentId,
        bookTitle: t.book?.title,
        dueDate: t.dueDate,
        returnDate: t.returnDate,
        overdueDays: t.overdueDays,
        fineAmount: t.fineAmount,
        status: t.finePaymentStatus,
        paymentHistory: t.paymentHistory,
      }))
      .sort((a, b) => b.fineAmount - a.fineAmount);

    return res.status(200).json({
      success: true,
      summary: {
        totalGenerated,
        totalCollected,
        totalOutstanding,
      },
      fineHistory,
      monthlyFines: Object.values(monthlyFines),
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error generating fine report' });
  }
}

export async function getStudentBorrowingReport(req: Request, res: Response) {
  try {
    const students = db.getStudents();
    const transactions = db.getPopulatedTransactions();
    const settings = db.getSettings();

    const report = students.map(student => {
      const studentTx = transactions.filter(
        t => (typeof t.student === 'object' ? t.student._id : t.student) === student._id
      );

      const activeIssues = studentTx.filter(t => t.status === 'issued');
      const returnedIssues = studentTx.filter(t => t.status === 'returned');

      let studentFines = 0;
      studentTx.forEach(t => {
        if (t.status === 'issued') {
          const calc = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
          studentFines += calc.fineAmount;
        } else if (t.finePaymentStatus === 'unpaid') {
          studentFines += t.fineAmount;
        }
      });

      return {
        studentId: student.studentId,
        studentDbId: student._id,
        fullName: student.fullName,
        department: student.department,
        email: student.email,
        phone: student.phone,
        status: student.status,
        totalBorrowed: studentTx.length,
        currentlyIssued: activeIssues.length,
        totalReturned: returnedIssues.length,
        outstandingFine: studentFines,
      };
    }).sort((a, b) => b.totalBorrowed - a.totalBorrowed);

    return res.status(200).json({ success: true, report });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error generating student borrowing report' });
  }
}
