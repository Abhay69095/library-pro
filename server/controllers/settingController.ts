import { Request, Response } from 'express';
import { db } from '../db/database';

export async function getSettings(req: Request, res: Response) {
  try {
    const settings = db.getSettings();
    return res.status(200).json({ success: true, settings });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching settings' });
  }
}

export async function updateSettings(req: Request, res: Response) {
  try {
    const { finePerDay, borrowingPeriodDays, maxBorrowLimit, libraryName, contactEmail, contactPhone } = req.body;

    const updated = db.updateSettings({
      finePerDay: finePerDay !== undefined ? Number(finePerDay) : undefined,
      borrowingPeriodDays: borrowingPeriodDays !== undefined ? Number(borrowingPeriodDays) : undefined,
      maxBorrowLimit: maxBorrowLimit !== undefined ? Number(maxBorrowLimit) : undefined,
      libraryName: libraryName ? libraryName.trim() : undefined,
      contactEmail: contactEmail ? contactEmail.trim() : undefined,
      contactPhone: contactPhone ? contactPhone.trim() : undefined,
    });

    return res.status(200).json({ success: true, message: 'Settings updated successfully', settings: updated });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error updating settings' });
  }
}

export async function reseedDatabase(req: Request, res: Response) {
  try {
    db.seedInitialData();
    return res.status(200).json({ success: true, message: 'Database successfully reset and reseeded with demo data.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error reseeding database' });
  }
}

export async function globalSearch(req: Request, res: Response) {
  try {
    const query = String(req.query.q || '').toLowerCase().trim();
    if (!query) {
      return res.status(200).json({ success: true, results: { books: [], students: [], transactions: [] } });
    }

    const books = db.getBooks().filter(b =>
      b.title.toLowerCase().includes(query) ||
      b.author.toLowerCase().includes(query) ||
      b.isbn.toLowerCase().includes(query) ||
      b.category.toLowerCase().includes(query)
    ).slice(0, 5);

    const students = db.getStudents().filter(s =>
      s.fullName.toLowerCase().includes(query) ||
      s.studentId.toLowerCase().includes(query) ||
      s.email.toLowerCase().includes(query) ||
      s.department.toLowerCase().includes(query)
    ).slice(0, 5);

    const transactions = db.getPopulatedTransactions().filter(t =>
      t._id.toLowerCase().includes(query) ||
      (t.student?.fullName && t.student.fullName.toLowerCase().includes(query)) ||
      (t.book?.title && t.book.title.toLowerCase().includes(query))
    ).slice(0, 5);

    return res.status(200).json({
      success: true,
      results: {
        books,
        students,
        transactions,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error performing global search' });
  }
}

export async function createBackup(req: Request, res: Response) {
  try {
    const backup = db.exportBackup();
    return res.status(200).json({ success: true, backup });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error generating database backup' });
  }
}

export async function downloadBackup(req: Request, res: Response) {
  try {
    const backup = db.exportBackup();
    const filename = `absontech_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(JSON.stringify(backup, null, 2));
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error downloading database backup' });
  }
}

export async function restoreBackup(req: Request, res: Response) {
  try {
    const { backup } = req.body;
    if (!backup) {
      return res.status(400).json({ success: false, message: 'Please provide backup data to restore.' });
    }

    const { validateBackupPayload } = await import('../utils/backupValidator');
    const validation = validateBackupPayload(backup);

    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.error || 'Invalid backup format.',
      });
    }

    const result = db.restoreBackup(backup);
    return res.status(200).json(result);
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error restoring database backup' });
  }
}

