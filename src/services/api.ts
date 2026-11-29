import {
  IAdmin,
  IBook,
  IStudent,
  ITransaction,
  ICategory,
  ISettings,
  IDashboardStats,
  IRecentActivity,
  IOverdueNotification,
} from '../types';

const API_BASE = '/api';

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('absontech_token') || localStorage.getItem('bibliotech_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({ success: false, message: 'Invalid response from server' }));
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  // Auth
  async login(credentials: { email: string; password: string }): Promise<{ success: boolean; token: string; admin: IAdmin }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return handleResponse(res);
  },

  async getMe(): Promise<{ success: boolean; admin: IAdmin }> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async updateProfile(profile: Partial<IAdmin>): Promise<{ success: boolean; message: string; admin: IAdmin }> {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(profile),
    });
    return handleResponse(res);
  },

  async changePassword(passwords: { currentPassword: string; newPassword: string }): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(passwords),
    });
    return handleResponse(res);
  },

  // Books
  async getBooks(params?: { search?: string; category?: string; availability?: string; publicationYear?: string; page?: number; limit?: number }): Promise<{
    success: boolean;
    books: IBook[];
    totalCount: number;
    page: number;
    totalPages: number;
  }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') query.append(k, String(v));
      });
    }
    const res = await fetch(`${API_BASE}/books?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getBookById(id: string): Promise<{ success: boolean; book: IBook; activeBorrowers: ITransaction[] }> {
    const res = await fetch(`${API_BASE}/books/${id}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async createBook(book: Partial<IBook>): Promise<{ success: boolean; message: string; book: IBook }> {
    const res = await fetch(`${API_BASE}/books`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(book),
    });
    return handleResponse(res);
  },

  async updateBook(id: string, book: Partial<IBook>): Promise<{ success: boolean; message: string; book: IBook }> {
    const res = await fetch(`${API_BASE}/books/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(book),
    });
    return handleResponse(res);
  },

  async deleteBook(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/books/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // Students
  async getStudents(params?: { search?: string; department?: string; status?: string; page?: number; limit?: number }): Promise<{
    success: boolean;
    students: IStudent[];
    totalCount: number;
    page: number;
    totalPages: number;
  }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') query.append(k, String(v));
      });
    }
    const res = await fetch(`${API_BASE}/students?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getStudentById(id: string): Promise<{
    success: boolean;
    student: IStudent;
    stats: {
      totalBorrowed: number;
      currentlyIssued: number;
      returnedCount: number;
      overdueCount: number;
      outstandingFines: number;
    };
    currentlyIssuedBooks: ITransaction[];
    transactionHistory: ITransaction[];
  }> {
    const res = await fetch(`${API_BASE}/students/${id}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async createStudent(student: Partial<IStudent>): Promise<{ success: boolean; message: string; student: IStudent }> {
    const res = await fetch(`${API_BASE}/students`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(student),
    });
    return handleResponse(res);
  },

  async updateStudent(id: string, student: Partial<IStudent>): Promise<{ success: boolean; message: string; student: IStudent }> {
    const res = await fetch(`${API_BASE}/students/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(student),
    });
    return handleResponse(res);
  },

  async deleteStudent(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/students/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // Transactions
  async getTransactions(params?: { status?: string; studentId?: string; bookId?: string; search?: string; page?: number; limit?: number }): Promise<{
    success: boolean;
    transactions: ITransaction[];
    totalCount: number;
    page: number;
    totalPages: number;
  }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') query.append(k, String(v));
      });
    }
    const res = await fetch(`${API_BASE}/transactions?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getTransactionById(id: string): Promise<{ success: boolean; transaction: ITransaction }> {
    const res = await fetch(`${API_BASE}/transactions/${id}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async issueBook(payload: {
    studentId: string;
    bookId: string;
    issueDate?: string;
    dueDate?: string;
    borrowingDays?: number;
    notes?: string;
  }): Promise<{ success: boolean; message: string; transaction: ITransaction }> {
    const res = await fetch(`${API_BASE}/transactions/issue`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async returnBook(id: string, payload: {
    returnDate?: string;
    finePaymentStatus?: 'paid' | 'unpaid' | 'waived';
    notes?: string;
    paymentMethod?: string;
  }): Promise<{ success: boolean; message: string; transaction: ITransaction }> {
    const res = await fetch(`${API_BASE}/transactions/${id}/return`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async payFine(id: string, payload: { amount?: number; paymentMethod?: string }): Promise<{ success: boolean; message: string; transaction: ITransaction }> {
    const res = await fetch(`${API_BASE}/transactions/${id}/pay-fine`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  // Categories
  async getCategories(): Promise<{ success: boolean; categories: ICategory[] }> {
    const res = await fetch(`${API_BASE}/categories`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async createCategory(payload: { name: string; description: string }): Promise<{ success: boolean; message: string; category: ICategory }> {
    const res = await fetch(`${API_BASE}/categories`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async updateCategory(id: string, payload: { name: string; description: string }): Promise<{ success: boolean; message: string; category: ICategory }> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async deleteCategory(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // Reports
  async getDashboardStats(): Promise<{
    success: boolean;
    stats: IDashboardStats;
    monthlyChart: { month: string; issued: number; returned: number }[];
    returnStats: { name: string; value: number; color: string }[];
    mostBorrowedBooks: {
      bookId: string;
      count: number;
      title: string;
      author: string;
      coverImage: string;
      category: string;
      availableCopies: number;
    }[];
    recentActivities: IRecentActivity[];
    overdueNotifications: IOverdueNotification[];
  }> {
    const res = await fetch(`${API_BASE}/reports/dashboard`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getMostBorrowedReport(): Promise<{ success: boolean; report: any[] }> {
    const res = await fetch(`${API_BASE}/reports/most-borrowed-books`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getOverdueReport(): Promise<{ success: boolean; totalCount: number; totalFineOwed: number; records: ITransaction[] }> {
    const res = await fetch(`${API_BASE}/reports/overdue-books`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getFineReport(): Promise<{ success: boolean; summary: any; fineHistory: any[]; monthlyFines: any[] }> {
    const res = await fetch(`${API_BASE}/reports/fines`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getStudentBorrowingReport(): Promise<{ success: boolean; report: any[] }> {
    const res = await fetch(`${API_BASE}/reports/student-borrowing`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  // Settings
  async getSettings(): Promise<{ success: boolean; settings: ISettings }> {
    const res = await fetch(`${API_BASE}/settings`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async updateSettings(settings: Partial<ISettings>): Promise<{ success: boolean; message: string; settings: ISettings }> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(settings),
    });
    return handleResponse(res);
  },

  async reseedDatabase(): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/settings/reseed`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getBackup(): Promise<{ success: boolean; backup: any }> {
    const res = await fetch(`${API_BASE}/settings/backup`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async downloadBackupFile(): Promise<void> {
    const res = await fetch(`${API_BASE}/settings/backup/download`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Failed to download backup: ${res.statusText}`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `absontech_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  async restoreBackup(backup: any): Promise<{ success: boolean; message: string; stats: any }> {
    const res = await fetch(`${API_BASE}/settings/restore`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ backup }),
    });
    return handleResponse(res);
  },

  async globalSearch(query: string): Promise<{ success: boolean; results: { books: IBook[]; students: IStudent[]; transactions: ITransaction[] } }> {
    const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },
};
