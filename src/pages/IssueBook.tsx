import React, { useState, useEffect } from 'react';
import {
  BookPlus,
  Search,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Clock,
  User,
  Book,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../services/api';
import { IBook, IStudent, ISettings } from '../types';
import { useToast } from '../context/ToastContext';
import { calculateDueDate } from '../../server/utils/fineCalculator';
import { NavTab } from '../components/layout/Sidebar';
import { motion, AnimatePresence } from 'motion/react';

interface IssueBookProps {
  onSuccess: () => void;
  onNavigate: (tab: NavTab) => void;
}

export const IssueBook: React.FC<IssueBookProps> = ({ onSuccess, onNavigate }) => {
  const { success, error } = useToast();

  const [students, setStudents] = useState<IStudent[]>([]);
  const [books, setBooks] = useState<IBook[]>([]);
  const [settings, setSettings] = useState<ISettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search & Selection State
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<IStudent | null>(null);

  const [bookSearch, setBookSearch] = useState('');
  const [selectedBook, setSelectedBook] = useState<IBook | null>(null);

  // Form Details
  const today = new Date().toISOString().split('T')[0];
  const [issueDate, setIssueDate] = useState(today);
  const [borrowingDays, setBorrowingDays] = useState(14);
  const [notes, setNotes] = useState('');

  // Computed Due Date
  const dueDate = calculateDueDate(issueDate, borrowingDays);

  useEffect(() => {
    async function initData() {
      try {
        setIsLoading(true);
        const [studRes, booksRes, setRes] = await Promise.all([
          api.getStudents(),
          api.getBooks({ availability: 'available' }),
          api.getSettings(),
        ]);
        if (studRes.success) setStudents(studRes.students);
        if (booksRes.success) setBooks(booksRes.books);
        if (setRes.success) {
          setSettings(setRes.settings);
          setBorrowingDays(setRes.settings.borrowingPeriodDays || 14);
        }
      } catch (err: any) {
        error(err.message || 'Error loading issue form data');
      } finally {
        setIsLoading(false);
      }
    }
    initData();
  }, []);

  // Filter students based on search
  const filteredStudents = students.filter(
    s =>
      s.fullName.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.studentId.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.email.toLowerCase().includes(studentSearch.toLowerCase())
  );

  // Filter books based on search
  const filteredBooks = books.filter(
    b =>
      b.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
      b.author.toLowerCase().includes(bookSearch.toLowerCase()) ||
      b.isbn.toLowerCase().includes(bookSearch.toLowerCase()) ||
      b.category.toLowerCase().includes(bookSearch.toLowerCase())
  );

  const maxLimit = settings?.maxBorrowLimit || 3;
  const isStudentEligible =
    selectedStudent &&
    selectedStudent.status === 'active' &&
    (selectedStudent.activeBooksCount || 0) < maxLimit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      error('Please select a student to issue the book to.');
      return;
    }
    if (!selectedBook) {
      error('Please select an available book.');
      return;
    }
    if (!isStudentEligible) {
      error(`Student cannot borrow books (Status: ${selectedStudent.status}, Active loans: ${selectedStudent.activeBooksCount || 0}/${maxLimit}).`);
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.issueBook({
        studentId: selectedStudent._id,
        bookId: selectedBook._id,
        issueDate,
        dueDate,
        borrowingDays,
        notes,
      });

      if (res.success) {
        success(res.message);
        onSuccess();
        // Reset selections
        setSelectedBook(null);
        setSelectedStudent(null);
        setNotes('');
        // Refresh available books list
        const refreshedBooks = await api.getBooks({ availability: 'available' });
        if (refreshedBooks.success) setBooks(refreshedBooks.books);
      }
    } catch (err: any) {
      error(err.message || 'Failed to issue book');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <BookPlus className="w-5 h-5 text-blue-600" /> Book Issue Desk
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Verify student eligibility, select stack copies, set return due date, and dispatch book
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Step 1: Select Student */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">
                  1
                </span>
                Select Student Member
              </h3>
              {selectedStudent && (
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Change Student
                </button>
              )}
            </div>

            {selectedStudent ? (
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedStudent.profileImage}
                    alt={selectedStudent.fullName}
                    className="w-12 h-12 rounded-full object-cover border border-blue-300"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{selectedStudent.fullName}</p>
                    <p className="text-xs font-mono font-semibold text-blue-600">{selectedStudent.studentId}</p>
                    <p className="text-xs text-slate-500">{selectedStudent.department}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-600">Borrowing Capacity:</span>
                  <span className={`font-bold ${isStudentEligible ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {selectedStudent.activeBooksCount || 0} of {maxLimit} books borrowed
                  </span>
                </div>

                {!isStudentEligible && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>
                      {selectedStudent.status === 'inactive'
                        ? 'This student account is currently suspended/inactive.'
                        : 'Student has reached maximum allowed simultaneous borrows.'}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                    placeholder="Search student by name, roll no, or email..."
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                  {filteredStudents.length === 0 ? (
                    <p className="text-xs text-slate-400 p-4 text-center">No students found.</p>
                  ) : (
                    filteredStudents.map(student => (
                      <button
                        type="button"
                        key={student._id}
                        onClick={() => setSelectedStudent(student)}
                        className="w-full flex items-center justify-between p-2.5 text-left hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={student.profileImage}
                            alt={student.fullName}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">{student.fullName}</p>
                            <p className="text-[11px] text-slate-400 truncate font-mono">{student.studentId} • {student.department}</p>
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-500 font-semibold shrink-0 ml-2">
                          {student.activeBooksCount || 0}/{maxLimit} held
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Select Book */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">
                  2
                </span>
                Select Available Book
              </h3>
              {selectedBook && (
                <button
                  type="button"
                  onClick={() => setSelectedBook(null)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Change Book
                </button>
              )}
            </div>

            {selectedBook ? (
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedBook.coverImage}
                    alt={selectedBook.title}
                    className="w-12 h-16 object-cover rounded-lg shadow-xs border border-blue-300"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 line-clamp-1">{selectedBook.title}</p>
                    <p className="text-xs text-slate-500">by {selectedBook.author}</p>
                    <p className="text-[11px] font-mono text-blue-600">ISBN: {selectedBook.isbn}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-600">Inventory Available:</span>
                  <span className="font-bold text-emerald-700">
                    {selectedBook.availableCopies} copies ready in stacks
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={e => setBookSearch(e.target.value)}
                    placeholder="Search book title, author, or ISBN..."
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                  {filteredBooks.length === 0 ? (
                    <p className="text-xs text-slate-400 p-4 text-center">No available books found.</p>
                  ) : (
                    filteredBooks.map(book => (
                      <button
                        type="button"
                        key={book._id}
                        onClick={() => setSelectedBook(book)}
                        className="w-full flex items-center justify-between p-2.5 text-left hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-8 h-11 object-cover rounded shadow-xs shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">{book.title}</p>
                            <p className="text-[11px] text-slate-500 truncate">{book.author} • {book.category}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0 ml-2">
                          {book.availableCopies} avail
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Lending Parameters & Confirmation */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">
              3
            </span>
            Lending Schedule & Terms
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-500" /> Issue Date
              </label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={e => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-500" /> Borrowing Duration (Days)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                required
                value={borrowingDays}
                onChange={e => setBorrowingDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Scheduled Due Date
              </label>
              <input
                type="date"
                readOnly
                value={dueDate}
                className="w-full px-3 py-2 text-sm bg-emerald-50/50 border border-emerald-200 rounded-xl text-emerald-800 font-bold focus:outline-none cursor-not-allowed"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Issue Remarks / Circulation Notes</label>
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional notes: e.g. Special semester exam borrow..."
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Late return fine: ₹{settings?.finePerDay || 5} per day calculated starting the day following due date.
            </p>
            <button
              type="submit"
              disabled={isSubmitting || !selectedStudent || !selectedBook || !isStudentEligible}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shadow-md transition-all ${
                !selectedStudent || !selectedBook || !isStudentEligible
                  ? 'bg-slate-300 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 hover:scale-102 shadow-blue-500/30'
              }`}
            >
              {isSubmitting ? 'Processing Issue...' : 'Confirm & Issue Book'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
