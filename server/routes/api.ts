import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth';
import * as authCtrl from '../controllers/authController';
import * as bookCtrl from '../controllers/bookController';
import * as studentCtrl from '../controllers/studentController';
import * as txCtrl from '../controllers/transactionController';
import * as catCtrl from '../controllers/categoryController';
import * as reportCtrl from '../controllers/reportController';
import * as setCtrl from '../controllers/settingController';

const router = Router();

// Health Check Route (used by Render, Koyeb, Railway, Fly.io)
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'AbsonTech Library Management System',
    timestamp: new Date().toISOString(),
  });
});

// Auth Routes
router.post('/auth/login', authCtrl.login);
router.post('/auth/logout', (req, res) => res.status(200).json({ success: true, message: 'Logged out successfully' }));
router.get('/auth/me', authenticateJWT, authCtrl.getMe);
router.put('/auth/profile', authenticateJWT, authCtrl.updateProfile);
router.put('/auth/change-password', authenticateJWT, authCtrl.changePassword);

// Books Routes
router.get('/books', bookCtrl.getBooks);
router.get('/books/:id', bookCtrl.getBookById);
router.post('/books', authenticateJWT, bookCtrl.createBook);
router.put('/books/:id', authenticateJWT, bookCtrl.updateBook);
router.delete('/books/:id', authenticateJWT, bookCtrl.deleteBook);

// Students Routes
router.get('/students', studentCtrl.getStudents);
router.get('/students/:id', studentCtrl.getStudentById);
router.post('/students', authenticateJWT, studentCtrl.createStudent);
router.put('/students/:id', authenticateJWT, studentCtrl.updateStudent);
router.delete('/students/:id', authenticateJWT, studentCtrl.deleteStudent);

// Transactions Routes
router.get('/transactions/export/csv', txCtrl.exportTransactionsCsv);
router.get('/transactions', txCtrl.getTransactions);
router.get('/transactions/:id', txCtrl.getTransactionById);
router.post('/transactions/issue', authenticateJWT, txCtrl.issueBook);
router.post('/transactions/:id/return', authenticateJWT, txCtrl.returnBook);
router.post('/transactions/:id/pay-fine', authenticateJWT, txCtrl.payFine);

// Categories Routes
router.get('/categories', catCtrl.getCategories);
router.post('/categories', authenticateJWT, catCtrl.createCategory);
router.put('/categories/:id', authenticateJWT, catCtrl.updateCategory);
router.delete('/categories/:id', authenticateJWT, catCtrl.deleteCategory);

// Reports & Analytics Routes
router.get('/reports/dashboard', reportCtrl.getDashboardStats);
router.get('/reports/most-borrowed-books', reportCtrl.getMostBorrowedReport);
router.get('/reports/overdue-books', reportCtrl.getOverdueReport);
router.get('/reports/fines', reportCtrl.getFineReport);
router.get('/reports/student-borrowing', reportCtrl.getStudentBorrowingReport);

// Settings & Global Search
router.get('/settings', setCtrl.getSettings);
router.put('/settings', authenticateJWT, setCtrl.updateSettings);
router.post('/settings/reseed', authenticateJWT, setCtrl.reseedDatabase);
router.get('/settings/backup', authenticateJWT, setCtrl.createBackup);
router.get('/settings/backup/download', authenticateJWT, setCtrl.downloadBackup);
router.post('/settings/restore', authenticateJWT, setCtrl.restoreBackup);
router.get('/search', setCtrl.globalSearch);

export default router;
