import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Download,
  Filter,
  Eye,
  IndianRupee,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { api } from '../services/api';
import { ITransaction } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

interface TransactionsListProps {
  selectedTxId?: string;
  onClearSelectedTx?: () => void;
  refreshTrigger: number;
}

export const TransactionsList: React.FC<TransactionsListProps> = ({
  selectedTxId,
  onClearSelectedTx,
  refreshTrigger,
}) => {
  const { success, error } = useToast();

  const [transactions, setTransactions] = useState<ITransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Detail Modal State
  const [activeTx, setActiveTx] = useState<ITransaction | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Pay fine modal state
  const [isPayFineOpen, setIsPayFineOpen] = useState(false);
  const [payFineMethod, setPayFineMethod] = useState('Cash');
  const [isPaying, setIsPaying] = useState(false);

  const loadTransactions = async () => {
    try {
      setIsLoading(true);
      const res = await api.getTransactions({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search || undefined,
      });
      if (res.success) {
        setTransactions(res.transactions);
      }
    } catch (err: any) {
      error(err.message || 'Error fetching transactions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [search, statusFilter, refreshTrigger]);

  useEffect(() => {
    if (selectedTxId) {
      handleOpenDetail(selectedTxId);
      if (onClearSelectedTx) onClearSelectedTx();
    }
  }, [selectedTxId]);

  const handleOpenDetail = async (txId: string) => {
    try {
      const res = await api.getTransactionById(txId);
      if (res.success) {
        setActiveTx(res.transaction);
        setIsDetailModalOpen(true);
      }
    } catch (err: any) {
      error(err.message || 'Error loading transaction record');
    }
  };

  const handleExportCsv = () => {
    window.open('/api/transactions/export/csv', '_blank');
    success('Downloading library transactions CSV export...');
  };

  const handlePayFineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTx) return;

    try {
      setIsPaying(true);
      const res = await api.payFine(activeTx._id, {
        amount: activeTx.fineAmount,
        paymentMethod: payFineMethod,
      });

      if (res.success) {
        success(res.message);
        setIsPayFineOpen(false);
        setIsDetailModalOpen(false);
        loadTransactions();
      }
    } catch (err: any) {
      error(err.message || 'Error processing fine payment');
    } finally {
      setIsPaying(false);
    }
  };

  const filterTabs = [
    { id: 'all', label: 'All Records' },
    { id: 'issued', label: 'Currently Issued' },
    { id: 'returned', label: 'Returned' },
    { id: 'overdue', label: 'Overdue Loans' },
    { id: 'fine_paid', label: 'Fine Paid' },
    { id: 'fine_unpaid', label: 'Fine Unpaid' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" /> Transaction Audit Log
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Full circulation history of book issues, returns, dates, and fine settlements
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-xs transition-all hover:scale-102"
        >
          <Download className="w-4 h-4 text-slate-500" /> Export to CSV
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {filterTabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search transactions by ID, student name, roll number, or book title..."
            className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Transaction Table */}
      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-sm animate-pulse">
          <History className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-bounce" />
          <p className="text-sm font-medium text-slate-500">Loading audit records...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm">
          <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No transactions match your criteria</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try switching filter tabs or clearing your search keywords.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3.5 px-4">Transaction ID</th>
                  <th className="py-3.5 px-4">Student Name</th>
                  <th className="py-3.5 px-4">Book Title</th>
                  <th className="py-3.5 px-4">Issue Date</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4">Return Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Fine Info</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {transactions.map(t => (
                  <tr key={t._id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-slate-500">
                      #{t._id.substring(t._id.length - 8)}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{t.student?.fullName}</p>
                      <p className="text-xs text-slate-400 font-mono">{t.student?.studentId}</p>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-slate-800 truncate">{t.book?.title}</p>
                      <p className="text-xs text-slate-400 truncate">ISBN: {t.book?.isbn}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{t.issueDate}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">{t.dueDate}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {t.returnDate ? (
                        <span className="font-medium text-emerald-700">{t.returnDate}</span>
                      ) : (
                        <span className="text-slate-400 italic">Not Returned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.status} variant="transaction" />
                    </td>
                    <td className="py-3.5 px-4">
                      {t.fineAmount > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">₹{t.fineAmount}</span>
                          <StatusBadge status={t.finePaymentStatus} variant="payment" />
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">No Fine</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenDetail(t._id)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View transaction details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transaction Detail Modal */}
      {activeTx && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title="Transaction Details"
          subtitle={`Audit ID: #${activeTx._id}`}
          maxWidth="lg"
        >
          <div className="space-y-5 text-xs sm:text-sm">
            {/* Student Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Student Info</span>
              <div className="flex items-center gap-3 mt-2">
                <img
                  src={activeTx.student?.profileImage}
                  alt={activeTx.student?.fullName}
                  className="w-10 h-10 rounded-full object-cover border"
                />
                <div>
                  <p className="font-bold text-slate-900">{activeTx.student?.fullName}</p>
                  <p className="text-xs text-slate-500">{activeTx.student?.studentId} • {activeTx.student?.department}</p>
                  <p className="text-xs text-slate-400">{activeTx.student?.email} • {activeTx.student?.phone}</p>
                </div>
              </div>
            </div>

            {/* Book Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Book Details</span>
              <div className="flex items-center gap-3 mt-2">
                <img
                  src={activeTx.book?.coverImage}
                  alt={activeTx.book?.title}
                  className="w-10 h-14 object-cover rounded shadow-xs border"
                />
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 line-clamp-1">{activeTx.book?.title}</p>
                  <p className="text-xs text-slate-500">by {activeTx.book?.author}</p>
                  <p className="text-xs font-mono text-slate-400">ISBN: {activeTx.book?.isbn} • Category: {activeTx.book?.category}</p>
                </div>
              </div>
            </div>

            {/* Dates & Status Grid */}
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
              <div>
                <span className="text-xs text-slate-400">Issue Date:</span>
                <p className="font-bold text-slate-800">{activeTx.issueDate}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Due Date:</span>
                <p className="font-bold text-blue-700">{activeTx.dueDate}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Return Date:</span>
                <p className="font-bold text-slate-800">{activeTx.returnDate || 'Currently with Student'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Transaction Status:</span>
                <div className="mt-0.5">
                  <StatusBadge status={activeTx.status} variant="transaction" />
                </div>
              </div>
            </div>

            {/* Fine & Payment History */}
            {activeTx.fineAmount > 0 && (
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900">Fine Details:</span>
                  <span className="font-extrabold text-amber-900 text-base">₹{activeTx.fineAmount}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-amber-800">
                  <span>Overdue Days: {activeTx.overdueDays} days</span>
                  <StatusBadge status={activeTx.finePaymentStatus} variant="payment" />
                </div>

                {activeTx.finePaymentStatus === 'unpaid' && (
                  <button
                    onClick={() => setIsPayFineOpen(true)}
                    className="w-full mt-2 py-2 px-3 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm"
                  >
                    Record Fine Payment (₹{activeTx.fineAmount})
                  </button>
                )}

                {activeTx.paymentHistory && activeTx.paymentHistory.length > 0 && (
                  <div className="pt-2 border-t border-amber-200/60">
                    <span className="text-[11px] font-bold text-amber-900 block mb-1">Receipt History:</span>
                    {activeTx.paymentHistory.map((p, idx) => (
                      <p key={idx} className="text-[11px] text-amber-800">
                        Paid ₹{p.amount} via {p.paymentMethod} on {new Date(p.paidAt).toLocaleDateString()} (Recorded by: {p.recordedBy})
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTx.notes && (
              <p className="text-xs text-slate-500 italic">Notes: "{activeTx.notes}"</p>
            )}
          </div>
        </Modal>
      )}

      {/* Pay Fine Modal */}
      {activeTx && (
        <Modal
          isOpen={isPayFineOpen}
          onClose={() => setIsPayFineOpen(false)}
          title="Collect Fine Payment"
          maxWidth="sm"
        >
          <form onSubmit={handlePayFineSubmit} className="space-y-4">
            <div className="p-3 bg-amber-50 rounded-xl text-center">
              <p className="text-xs text-amber-800">Outstanding Fine Amount</p>
              <p className="text-2xl font-extrabold text-amber-900 mt-1">₹{activeTx.fineAmount}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
              <select
                value={payFineMethod}
                onChange={e => setPayFineMethod(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="Cash">Cash at Counter</option>
                <option value="UPI">UPI / QR Code</option>
                <option value="Card">Debit / Credit Card</option>
                <option value="NetBanking">Net Banking</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsPayFineOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPaying}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm"
              >
                {isPaying ? 'Recording...' : 'Confirm Receipt'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
