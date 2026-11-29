import React, { useState, useEffect } from 'react';
import {
  BookCheck,
  Search,
  Calendar,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Banknote,
  QrCode,
} from 'lucide-react';
import { api } from '../services/api';
import { ITransaction, ISettings } from '../types';
import { useToast } from '../context/ToastContext';
import { calculateOverdueAndFine } from '../../server/utils/fineCalculator';
import { Modal } from '../components/common/Modal';
import { motion } from 'motion/react';

interface ReturnBookProps {
  onSuccess: () => void;
  refreshTrigger: number;
}

export const ReturnBook: React.FC<ReturnBookProps> = ({ onSuccess, refreshTrigger }) => {
  const { success, error } = useToast();

  const [transactions, setTransactions] = useState<ITransaction[]>([]);
  const [settings, setSettings] = useState<ISettings | null>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Return modal state
  const [selectedTx, setSelectedTx] = useState<ITransaction | null>(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Return form state
  const today = new Date().toISOString().split('T')[0];
  const [returnDate, setReturnDate] = useState(today);
  const [finePaymentStatus, setFinePaymentStatus] = useState<'paid' | 'unpaid' | 'waived'>('paid');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [returnNotes, setReturnNotes] = useState('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [txRes, setRes] = await Promise.all([
        api.getTransactions({ status: 'issued' }),
        api.getSettings(),
      ]);
      if (txRes.success) setTransactions(txRes.transactions);
      if (setRes.success) setSettings(setRes.settings);
    } catch (err: any) {
      error(err.message || 'Error loading active transactions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const filteredTransactions = transactions.filter(t => {
    const q = search.toLowerCase();
    return (
      t._id.toLowerCase().includes(q) ||
      (t.student?.fullName && t.student.fullName.toLowerCase().includes(q)) ||
      (t.student?.studentId && t.student.studentId.toLowerCase().includes(q)) ||
      (t.book?.title && t.book.title.toLowerCase().includes(q)) ||
      (t.book?.isbn && t.book.isbn.toLowerCase().includes(q))
    );
  });

  const handleOpenReturnModal = (tx: ITransaction) => {
    setSelectedTx(tx);
    setReturnDate(today);
    setFinePaymentStatus('paid');
    setPaymentMethod('Cash');
    setReturnNotes('');
    setIsReturnModalOpen(true);
  };

  // Dynamic fine calculation based on user-selected returnDate
  const finePerDay = settings?.finePerDay || 5;
  const currentCalc = selectedTx
    ? calculateOverdueAndFine(selectedTx.dueDate, returnDate, finePerDay)
    : { overdueDays: 0, fineAmount: 0, isOverdue: false };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx) return;

    try {
      setIsSubmitting(true);
      const res = await api.returnBook(selectedTx._id, {
        returnDate,
        finePaymentStatus: currentCalc.fineAmount > 0 ? finePaymentStatus : undefined,
        notes: returnNotes,
        paymentMethod: finePaymentStatus === 'paid' ? paymentMethod : undefined,
      });

      if (res.success) {
        success(res.message);
        setIsReturnModalOpen(false);
        setSelectedTx(null);
        loadData();
        onSuccess();
      }
    } catch (err: any) {
      error(err.message || 'Error processing book return');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <BookCheck className="w-5 h-5 text-blue-600" /> Book Return & Check-in Desk
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Select borrowed items, auto-calculate overdue penalty at ₹{finePerDay}/day, record fine clearance, and replenish stack stock
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search active issues by student name, roll number, or book title..."
            className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Issued Books Table */}
      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-sm animate-pulse">
          <BookCheck className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-bounce" />
          <p className="text-sm font-medium text-slate-500">Loading active borrow records...</p>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No active issued books found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            All books are currently returned, or no records matched your search query.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3.5 px-4">Transaction ID</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Book Title</th>
                  <th className="py-3.5 px-4">Issue Date</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4 text-center">Overdue Days</th>
                  <th className="py-3.5 px-4">Expected Fine</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredTransactions.map(tx => {
                  const calc = calculateOverdueAndFine(tx.dueDate, null, finePerDay);
                  return (
                    <tr key={tx._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-xs text-slate-500">
                        #{tx._id.substring(tx._id.length - 8)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{tx.student?.fullName}</p>
                        <p className="text-xs text-slate-500">{tx.student?.studentId}</p>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-semibold text-slate-800 truncate">{tx.book?.title}</p>
                        <p className="text-xs text-slate-400 truncate">ISBN: {tx.book?.isbn}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{tx.issueDate}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">{tx.dueDate}</td>
                      <td className="py-3.5 px-4 text-center">
                        {calc.overdueDays > 0 ? (
                          <span className="font-bold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full text-xs">
                            {calc.overdueDays} days late
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-medium text-xs">On Schedule</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {calc.fineAmount > 0 ? (
                          <span className="font-bold text-rose-600">₹{calc.fineAmount}</span>
                        ) : (
                          <span className="text-slate-400">₹0</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenReturnModal(tx)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all"
                        >
                          Return Book
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Return Confirmation & Fine Settlement Modal */}
      {selectedTx && (
        <Modal
          isOpen={isReturnModalOpen}
          onClose={() => setIsReturnModalOpen(false)}
          title="Process Book Check-in & Return"
          subtitle={`Transaction ID: #${selectedTx._id}`}
          maxWidth="lg"
        >
          <form onSubmit={handleConfirmReturn} className="space-y-4">
            {/* Borrow Details Card */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Student:</span>
                <span className="font-bold text-slate-800">
                  {selectedTx.student?.fullName} ({selectedTx.student?.studentId})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Book:</span>
                <span className="font-bold text-slate-800 line-clamp-1">{selectedTx.book?.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Issue Date:</span>
                <span className="font-semibold text-slate-700">{selectedTx.issueDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Scheduled Due Date:</span>
                <span className="font-bold text-blue-700">{selectedTx.dueDate}</span>
              </div>
            </div>

            {/* Return Date Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" /> Actual Return Date
              </label>
              <input
                type="date"
                required
                value={returnDate}
                onChange={e => setReturnDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* Automatic Fine Calculation Box */}
            <div
              className={`p-4 rounded-2xl border ${
                currentCalc.fineAmount > 0
                  ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                  : 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider">
                  {currentCalc.fineAmount > 0 ? 'Overdue Penalty Calculated' : 'Returned On Schedule'}
                </span>
                <span className="text-lg font-extrabold">₹{currentCalc.fineAmount}</span>
              </div>
              <p className="text-xs mt-1">
                {currentCalc.overdueDays > 0
                  ? `${currentCalc.overdueDays} calendar day(s) late × ₹${finePerDay}/day`
                  : 'No fine applied. Book checked in on or before the due date.'}
              </p>
            </div>

            {/* Fine Settlement Options (if fine > 0) */}
            {currentCalc.fineAmount > 0 && (
              <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="block text-xs font-bold text-slate-800">Fine Payment Action</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFinePaymentStatus('paid')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      finePaymentStatus === 'paid'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Paid Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinePaymentStatus('unpaid')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      finePaymentStatus === 'unpaid'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Leave Unpaid
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinePaymentStatus('waived')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      finePaymentStatus === 'waived'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Waive Fine
                  </button>
                </div>

                {finePaymentStatus === 'paid' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={e => setPaymentMethod(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      <option value="Cash">Cash at Counter</option>
                      <option value="UPI">UPI / QR Code</option>
                      <option value="Card">Debit / Credit Card</option>
                      <option value="NetBanking">Net Banking</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Return Remarks / Condition</label>
              <input
                type="text"
                value={returnNotes}
                onChange={e => setReturnNotes(e.target.value)}
                placeholder="e.g. Returned in good condition, fine collected in cash."
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsReturnModalOpen(false)}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20"
              >
                {isSubmitting ? 'Confirming Return...' : 'Confirm Return & Restore Stock'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
