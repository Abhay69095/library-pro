export interface IAdmin {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'librarian';
  profileImage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IBook {
  _id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  publisher: string;
  publicationYear: number;
  description: string;
  coverImage: string;
  totalCopies: number;
  availableCopies: number;
  createdAt: string;
  updatedAt: string;
}

export interface IStudent {
  _id: string;
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  department: string;
  course: string;
  academicYear: string;
  address: string;
  profileImage: string;
  status: 'active' | 'inactive';
  registrationDate: string;
  createdAt: string;
  updatedAt: string;
  activeBooksCount?: number;
  hasOverdue?: boolean;
}

export interface IPaymentRecord {
  amount: number;
  paidAt: string;
  recordedBy: string;
  paymentMethod: string;
}

export interface ITransaction {
  _id: string;
  student: IStudent;
  book: IBook;
  issueDate: string;
  dueDate: string;
  returnDate: string | null;
  status: 'issued' | 'returned';
  overdueDays: number;
  fineAmount: number;
  finePaymentStatus: 'paid' | 'unpaid' | 'waived' | 'none';
  notes?: string;
  paymentHistory: IPaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface ICategory {
  _id: string;
  name: string;
  description: string;
  bookCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ISettings {
  finePerDay: number;
  borrowingPeriodDays: number;
  maxBorrowLimit: number;
  libraryName: string;
  contactEmail: string;
  contactPhone: string;
  updatedAt: string;
}

export interface IDashboardStats {
  totalBooks: number;
  uniqueTitles: number;
  totalStudents: number;
  issuedBooks: number;
  overdueBooks: number;
  availableBooks: number;
  totalFinesCollected: number;
  totalOutstandingFines: number;
}

export interface IRecentActivity {
  type: 'issue' | 'return' | 'registration';
  id: string;
  date: string;
  title: string;
  description: string;
  studentName?: string;
  bookTitle?: string;
  status?: string;
}

export interface IOverdueNotification {
  transactionId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  studentId: string;
  bookTitle: string;
  dueDate: string;
  overdueDays: number;
  fineAmount: number;
}
