import React, { useState, useEffect, useRef } from 'react';
import { Search, Book, User, History, ArrowRight, Loader2, X } from 'lucide-react';
import { api } from '../../services/api';
import { IBook, IStudent, ITransaction } from '../../types';
import { NavTab } from './Sidebar';
import { motion, AnimatePresence } from 'motion/react';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTab, metaId?: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{
    books: IBook[];
    students: IStudent[];
    transactions: ITransaction[];
  }>({ books: [], students: [], transactions: [] });
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults({ books: [], students: [], transactions: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ books: [], students: [], transactions: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await api.globalSearch(query);
        if (res.success) {
          setResults(res.results);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const totalResults = results.books.length + results.students.length + results.transactions.length;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm -z-10"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform"
          >
        {/* Search Input Bar */}
        <div className="relative flex items-center px-4 border-b border-slate-100 bg-slate-50/50">
          <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search books, authors, ISBNs, students, roll numbers, or transactions..."
            className="w-full py-4 text-sm sm:text-base text-slate-800 placeholder-slate-400 bg-transparent border-0 focus:outline-none focus:ring-0"
          />
          {isLoading && <Loader2 className="w-5 h-5 text-blue-500 animate-spin mr-2 shrink-0" />}
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg mr-2"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-semibold text-slate-400 bg-slate-200/80 rounded border border-slate-300">
            ESC
          </kbd>
        </div>

        {/* Results Panel */}
        <div className="max-h-[60vh] overflow-y-auto p-4 divide-y divide-slate-100">
          {query.trim() === '' ? (
            <div className="py-12 text-center text-slate-400">
              <Search className="w-10 h-10 mx-auto text-slate-300 mb-3 stroke-[1.5]" />
              <p className="text-sm font-medium text-slate-600">Quick Library Search</p>
              <p className="text-xs text-slate-400 mt-1">
                Type a title, author, student name, or transaction ID to jump directly.
              </p>
            </div>
          ) : totalResults === 0 && !isLoading ? (
            <div className="py-12 text-center text-slate-400">
              <p className="text-sm font-medium text-slate-600">No matching records found</p>
              <p className="text-xs text-slate-400 mt-1">Try another keyword or check for typos.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Books */}
              {results.books.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 px-2">
                    <Book className="w-3.5 h-3.5 text-blue-500" /> Books ({results.books.length})
                  </h4>
                  <div className="space-y-1">
                    {results.books.map(b => (
                      <button
                        key={b._id}
                        onClick={() => {
                          onNavigate('books', b._id);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left hover:bg-slate-50 transition-colors group"
                      >
                        <img
                          src={b.coverImage}
                          alt={b.title}
                          className="w-10 h-14 object-cover rounded shadow-sm shrink-0 border border-slate-100"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                            {b.title}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            by {b.author} • ISBN: {b.isbn}
                          </p>
                          <span className="inline-block mt-0.5 text-[11px] font-medium text-emerald-600">
                            {b.availableCopies} of {b.totalCopies} copies available
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Students */}
              {results.students.length > 0 && (
                <div className="pt-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 px-2">
                    <User className="w-3.5 h-3.5 text-purple-500" /> Students ({results.students.length})
                  </h4>
                  <div className="space-y-1">
                    {results.students.map(s => (
                      <button
                        key={s._id}
                        onClick={() => {
                          onNavigate('students', s._id);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left hover:bg-slate-50 transition-colors group"
                      >
                        <img
                          src={s.profileImage}
                          alt={s.fullName}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                            {s.fullName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {s.studentId} • {s.department}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Transactions */}
              {results.transactions.length > 0 && (
                <div className="pt-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 px-2">
                    <History className="w-3.5 h-3.5 text-amber-500" /> Transactions ({results.transactions.length})
                  </h4>
                  <div className="space-y-1">
                    {results.transactions.map(t => (
                      <button
                        key={t._id}
                        onClick={() => {
                          onNavigate('transactions', t._id);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-slate-50 transition-colors group"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {t.book?.title || 'Book'} → {t.student?.fullName || 'Student'}
                          </p>
                          <p className="text-xs text-slate-500">
                            Due: {t.dueDate} • Status: <span className="capitalize">{t.status}</span>
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
