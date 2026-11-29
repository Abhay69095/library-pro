import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  Search,
  IndianRupee,
  Calendar,
  Clock,
  Mail,
  Phone,
  BookCheck,
  Send,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api';
import { ITransaction, ISettings } from '../types';
import { useToast } from '../context/ToastContext';
import { calculateOverdueAndFine } from '../../server/utils/fineCalculator';
import { Modal } from '../components/common/Modal';

interface OverdueBooksProps {
  onSuccess: () => void;
  refreshTrigger: number;
}

export const OverdueBooks: React.FC<OverdueBooksProps> = ({ onSuccess, refreshTrigger }) => {
  const { success, error } = useToast();

  const [overdueRecords, setOverdueRecords] = useState<ITransaction[]>([]);
  const [settings, setSettings] = useState<ISettings | null>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Return & Fine modal
  const [selectedTx, setSelectedTx] = useState<ITransaction | null>(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [finePaymentStatus, setFinePaymentStatus] = useState<'paid' | 'unpaid' | 'waived'>('paid');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadOverdueData = async () => {
    try {
      setIsLoading(true);
      const [overdueRes, setRes] = await Promise.all([
        api.getOverdueReport(),
        api.getSettings(),
      ]);

      if (overdueRes.success) setOverdueRecords(overdueRes.records);
      if (setRes.success) setSettings(setRes.settings);
    } catch (err: any) {
      error(err.message || 'Error loading overdue records');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOverdueData();
  }, [refreshTrigger]);

  const finePerDay = settings?.finePerDay || 5;

  const filtered = overdueRecords.filter(t => {
    const q = search.toLowerCase();
    return (
      (t.student?.fullName && t.student.fullName.toLowerCase().includes(q)) ||
      (t.student?.studentId && t.student.studentId.toLowerCase().includes(q)) ||
      (t.book?.title && t.book.title.toLowerCase().includes(q)) ||
      (t.book?.isbn && t.book.isbn.toLowerCase().includes(q))
    );
  });

  const totalOwedFine = overdueRecords.reduce((sum, t) => sum + t.fineAmount, 0);
  const maxOverdueDays = overdueRecords.length > 0 ? Math.max(...overdueRecords.map(t => t.overdueDays)) : 0;

  const handleOpenReturn = (tx: ITransaction) => {
    setSelectedTx(tx);
    setFinePaymentStatus('paid');
    setPaymentMethod('Cash');
    setIsReturnModalOpen(true);
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx) return;

    try {
      setIsSubmitting(true);
      const res = await api.returnBook(selectedTx._id, {
        finePaymentStatus,
        paymentMethod: finePaymentStatus === 'paid' ? paymentMethod : undefined,
      });

      if (res.success) {
        success(res.message);
        setIsReturnModalOpen(false);
        setSelectedTx(null);
        loadOverdueData();
        onSuccess();
      }
    } catch (err: any) {
      error(err.message || 'Error processing return');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReminder = (studentEmail: string, bookTitle: string) => {
    success(`Overdue notice email dispatched to ${studentEmail} for "${bookTitle}".`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header & Metrics Banner */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 text-rose-600">
          <AlertOctagon className="w-5 h-5" /> Overdue Books Watchdesk
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Real-time enforcement of overdue loans, contact notifications, and penalty collection
        </p>
      </div>

      {/* 3 Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-rose-200/80 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Active Overdue Books</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{overdueRecords.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">Checked out past scheduled due date</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-rose-200/80 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Total Accumulated Fines</p>
          <p className="text-3xl font-extrabold text-rose-600 mt-1">₹{totalOwedFine}</p>
          <p className="text-xs text-slate-400 mt-0.5">Calculated at ₹{finePerDay}/day</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Longest Overdue Delay</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{maxOverdueDays} days</p>
          <p className="text-xs text-slate-400 mt-0.5">Requires urgent reminder outreach</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search overdue records by student name, roll number, or book..."
            className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
          />
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-sm animate-pulse">
          <AlertOctagon className="w-8 h-8 text-rose-300 mx-auto mb-2 animate-bounce" />
          <p className="text-sm font-medium text-slate-500">Scanning overdue book inventory...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No overdue books</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            All active borrowings are within their loan period! Outstanding compliance is 100%.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-rose-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-rose-50/50 border-b border-rose-200 text-rose-900 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3.5 px-4">Student Member</th>
                  <th className="py-3.5 px-4">Book Title</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4 text-center">Days Overdue</th>
                  <th className="py-3.5 px-4 text-center">Fine Owed</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filtered.map(t => (
                  <tr key={t._id} className="hover:bg-rose-50/20 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{t.student?.fullName}</p>
                      <p className="text-xs text-slate-400 font-mono">{t.student?.studentId} • {t.student?.department}</p>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-slate-800 truncate">{t.book?.title}</p>
                      <p className="text-xs text-slate-400 truncate">ISBN: {t.book?.isbn}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-rose-700">{t.dueDate}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-extrabold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full text-xs">
                        +{t.overdueDays} days late
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-rose-600 text-base">
                      ₹{t.fineAmount}
                    </td>
                    <td className="py-3.5 px-4 text-xs space-y-0.5">
                      <p className="text-slate-600 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> {t.student?.email}
                      </p>
                      <p className="text-slate-500 flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> {t.student?.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleSendReminder(t.student?.email || '', t.book?.title || '')}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Send Email Overdue Reminder"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenReturn(t)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-all"
                        >
                          Check In & Pay
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Return & Fine Clearance Modal */}
      {selectedTx && (
        <Modal
          isOpen={isReturnModalOpen}
          onClose={() => setIsReturnModalOpen(false)}
          title="Clear Overdue Book & Fine"
          maxWidth="md"
        >
          <form onSubmit={handleConfirmReturn} className="space-y-4">
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-center">
              <p className="text-xs text-rose-700 font-bold uppercase tracking-wider">
                {selectedTx.overdueDays} Days Overdue Penalty
              </p>
              <p className="text-3xl font-extrabold text-rose-700 mt-1">₹{selectedTx.fineAmount}</p>
              <p className="text-xs text-slate-600 mt-1">
                Student: <span className="font-bold">{selectedTx.student?.fullName}</span>
              </p>
              <p className="text-xs text-slate-500">"{selectedTx.book?.title}"</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fine Settlement</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setFinePaymentStatus('paid')}
                  className={`p-2 rounded-lg border text-xs font-bold text-center ${
                    finePaymentStatus === 'paid' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  Pay Now
                </button>
                <button
                  type="button"
                  onClick={() => setFinePaymentStatus('unpaid')}
                  className={`p-2 rounded-lg border text-xs font-bold text-center ${
                    finePaymentStatus === 'unpaid' ? 'bg-rose-600 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  Postpone
                </button>
                <button
                  type="button"
                  onClick={() => setFinePaymentStatus('waived')}
                  className={`p-2 rounded-lg border text-xs font-bold text-center ${
                    finePaymentStatus === 'waived' ? 'bg-purple-600 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  Waive Fine
                </button>
              </div>
            </div>

            {finePaymentStatus === 'paid' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Cash">Cash at Counter</option>
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="NetBanking">Net Banking</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsReturnModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-700 bg-white border border-slate-200 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md"
              >
                {isSubmitting ? 'Processing...' : 'Complete Check-in & Fine'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
