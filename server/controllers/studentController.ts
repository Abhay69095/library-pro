import { Request, Response } from 'express';
import { db } from '../db/database';
import { calculateOverdueAndFine } from '../utils/fineCalculator';

export async function getStudents(req: Request, res: Response) {
  try {
    let students = [...db.getStudents()];

    const { search, department, status, page = 1, limit = 50 } = req.query;

    if (search) {
      const q = String(search).toLowerCase().trim();
      students = students.filter(s =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    }

    if (department && department !== 'all') {
      students = students.filter(s => s.department.toLowerCase() === String(department).toLowerCase());
    }

    if (status && status !== 'all') {
      students = students.filter(s => s.status.toLowerCase() === String(status).toLowerCase());
    }

    const totalCount = students.length;
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedStudents = students.slice(startIndex, startIndex + limitNum);

    // Attach active issues count for easy display
    const settings = db.getSettings();
    const studentsWithMeta = paginatedStudents.map(student => {
      const transactions = db.getTransactions().filter(
        t => (typeof t.student === 'object' ? t.student._id : t.student) === student._id
      );
      const activeIssues = transactions.filter(t => t.status === 'issued');
      const overdueIssues = activeIssues.filter(t => {
        const { isOverdue } = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
        return isOverdue;
      });

      return {
        ...student,
        activeBooksCount: activeIssues.length,
        hasOverdue: overdueIssues.length > 0,
      };
    });

    return res.status(200).json({
      success: true,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      students: studentsWithMeta,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching students' });
  }
}

export async function getStudentById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const student = db.findStudentById(id);

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const settings = db.getSettings();
    const allTransactions = db.getPopulatedTransactions().filter(
      t => (typeof t.student === 'object' ? t.student._id : t.student) === id
    );

    const activeIssues = allTransactions.filter(t => t.status === 'issued').map(t => {
      const calc = calculateOverdueAndFine(t.dueDate, null, settings.finePerDay);
      return {
        ...t,
        overdueDays: calc.overdueDays,
        fineAmount: calc.fineAmount,
        isOverdue: calc.isOverdue,
      };
    });

    const returnedBooks = allTransactions.filter(t => t.status === 'returned');
    const overdueBooks = activeIssues.filter(t => t.isOverdue);

    // Calculate outstanding fines
    let outstandingFines = 0;
    activeIssues.forEach(t => {
      outstandingFines += t.fineAmount;
    });
    returnedBooks.forEach(t => {
      if (t.finePaymentStatus === 'unpaid') {
        outstandingFines += t.fineAmount;
      }
    });

    return res.status(200).json({
      success: true,
      student,
      stats: {
        totalBorrowed: allTransactions.length,
        currentlyIssued: activeIssues.length,
        returnedCount: returnedBooks.length,
        overdueCount: overdueBooks.length,
        outstandingFines,
      },
      currentlyIssuedBooks: activeIssues,
      transactionHistory: allTransactions,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching student profile' });
  }
}

export async function createStudent(req: Request, res: Response) {
  try {
    const {
      fullName,
      studentId,
      email,
      phone,
      department,
      course,
      academicYear,
      address,
      profileImage,
      status,
    } = req.body;

    if (!fullName || !studentId || !email || !phone || !department || !course) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: full name, student ID, email, phone, department, and course.',
      });
    }

    // Check unique Student ID
    const existingId = db.findStudentByStudentId(studentId);
    if (existingId) {
      return res.status(400).json({ success: false, message: `Student ID "${studentId}" is already registered (${existingId.fullName}).` });
    }

    // Check unique Email
    const existingEmail = db.findStudentByEmail(email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: `Email "${email}" is already registered to another student.` });
    }

    const newStudent = db.createStudent({
      fullName: fullName.trim(),
      studentId: studentId.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      department: department.trim(),
      course: course.trim(),
      academicYear: academicYear ? academicYear.trim() : '1st Year',
      address: address ? address.trim() : '',
      profileImage: profileImage && profileImage.trim() !== '' ? profileImage.trim() : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      status: status === 'inactive' ? 'inactive' : 'active',
      registrationDate: new Date().toISOString().split('T')[0],
    });

    return res.status(201).json({ success: true, message: 'Student registered successfully', student: newStudent });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error creating student' });
  }
}

export async function updateStudent(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const student = db.findStudentById(id);

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const {
      fullName,
      studentId,
      email,
      phone,
      department,
      course,
      academicYear,
      address,
      profileImage,
      status,
    } = req.body;

    if (studentId && studentId.trim().toUpperCase() !== student.studentId) {
      const existing = db.findStudentByStudentId(studentId);
      if (existing && existing._id !== id) {
        return res.status(400).json({ success: false, message: `Student ID "${studentId}" is already taken.` });
      }
    }

    if (email && email.trim().toLowerCase() !== student.email) {
      const existing = db.findStudentByEmail(email);
      if (existing && existing._id !== id) {
        return res.status(400).json({ success: false, message: `Email "${email}" is already registered to another student.` });
      }
    }

    const updated = db.updateStudent(id, {
      fullName: fullName ? fullName.trim() : student.fullName,
      studentId: studentId ? studentId.trim().toUpperCase() : student.studentId,
      email: email ? email.trim().toLowerCase() : student.email,
      phone: phone ? phone.trim() : student.phone,
      department: department ? department.trim() : student.department,
      course: course ? course.trim() : student.course,
      academicYear: academicYear !== undefined ? academicYear.trim() : student.academicYear,
      address: address !== undefined ? address.trim() : student.address,
      profileImage: profileImage !== undefined ? profileImage.trim() : student.profileImage,
      status: status !== undefined ? status : student.status,
    });

    return res.status(200).json({ success: true, message: 'Student updated successfully', student: updated });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error updating student' });
  }
}

export async function deleteStudent(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const student = db.findStudentById(id);

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Business rule: Students with active borrowed books cannot be deleted
    const hasActiveBooks = db.getTransactions().some(
      t => (typeof t.student === 'object' ? t.student._id : t.student) === id && t.status === 'issued'
    );

    if (hasActiveBooks) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete student who currently has active borrowed books. Please return all books before deleting.',
      });
    }

    db.deleteStudent(id);
    return res.status(200).json({ success: true, message: 'Student removed successfully' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error deleting student' });
  }
}
