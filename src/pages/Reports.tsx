import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Printer,
  Users,
  AlertTriangle,
  IndianRupee,
  Award,
  FileSpreadsheet,
  FileText,
  Layers,
  CheckCircle2,
  X,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import {
  generateReportCsv,
  downloadCsvFile,
  exportReportAsPdf,
  ReportType,
  ReportExportData,
} from '../utils/reportExporter';
import { motion, AnimatePresence } from 'motion/react';

export const Reports: React.FC = () => {
  const { success, error } = useToast();
  const { admin } = useAuth();

  const [activeReportTab, setActiveReportTab] = useState<'most_borrowed' | 'monthly' | 'overdue' | 'fines' | 'students'>('most_borrowed');
  const [timeFilter, setTimeFilter] = useState('all');

  const [mostBorrowed, setMostBorrowed] = useState<any[]>([]);
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [overdueList, setOverdueList] = useState<any[]>([]);
  const [fineReport, setFineReport] = useState<any>(null);
  const [studentReport, setStudentReport] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [libraryName, setLibraryName] = useState('AbsonTech Academic Library');

  // Export Modal state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportScope, setExportScope] = useState<'current' | 'all'>('current');
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf'>('pdf');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    async function loadReports() {
      try {
        setIsLoading(true);
        const [borrowRes, dashRes, overdueRes, fineRes, studentRes, settingsRes] = await Promise.all([
          api.getMostBorrowedReport(),
          api.getDashboardStats(),
          api.getOverdueReport(),
          api.getFineReport(),
          api.getStudentBorrowingReport(),
          api.getSettings().catch(() => ({ success: false, settings: null })),
        ]);

        if (borrowRes.success) setMostBorrowed(borrowRes.report);
        if (dashRes.success) setDashboardStats(dashRes);
        if (overdueRes.success) setOverdueList(overdueRes.records);
        if (fineRes.success) setFineReport(fineRes);
        if (studentRes.success) setStudentReport(studentRes.report);
        if (settingsRes.success && settingsRes.settings?.libraryName) {
          setLibraryName(settingsRes.settings.libraryName);
        }
      } catch (err: any) {
        error(err.message || 'Error loading analytics reports');
      } finally {
        setIsLoading(false);
      }
    }
    loadReports();
  }, [timeFilter]);

  const getExportData = (): ReportExportData => ({
    mostBorrowed,
    monthlyChart: dashboardStats?.monthlyChart,
    overdueList,
    fineReport,
    studentReport,
    dashboardStats,
  });

  const getReportLabel = (type: ReportType): string => {
    switch (type) {
      case 'most_borrowed':
        return 'Top 10 Most Borrowed Books Report';
      case 'monthly':
        return 'Monthly Circulation Volume Report';
      case 'overdue':
        return 'Overdue Loans & Penalties Audit';
      case 'fines':
        return 'Fine Collection & Financial Audit Report';
      case 'students':
        return 'Student Borrowing Leaderboard & Readership Health';
      case 'all':
        return 'Comprehensive Library Physical Audit Dossier';
      default:
        return 'Library Report';
    }
  };

  const handleExportCsv = (type: ReportType = activeReportTab) => {
    try {
      const data = getExportData();
      const { filename, content } = generateReportCsv(type, data);
      downloadCsvFile(filename, content);
      success(`Exported "${getReportLabel(type)}" as CSV (${filename})`);
    } catch (err: any) {
      error(err.message || 'Failed to export CSV report');
    }
  };

  const handleExportPdf = (type: ReportType = activeReportTab) => {
    try {
      const data = getExportData();
      exportReportAsPdf(type, data, libraryName, admin?.name || 'Authorized Librarian');
      success(`Generated formal print-ready PDF for "${getReportLabel(type)}"`);
    } catch (err: any) {
      error(err.message || 'Failed to export PDF report');
    }
  };

  const handleRunModalExport = async () => {
    setIsExporting(true);
    try {
      const targetType: ReportType = exportScope === 'all' ? 'all' : activeReportTab;
      if (exportFormat === 'csv') {
        handleExportCsv(targetType);
      } else {
        handleExportPdf(targetType);
      }
      setIsExportModalOpen(false);
    } catch (err: any) {
      error(err.message || 'Error generating export');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto print:p-0">
      {/* Header & Export Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" /> Library Analytics & Formal Reports
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Circulation metrics, financial fine audits, and exportable physical backups for librarians
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick CSV Export */}
          <button
            type="button"
            onClick={() => handleExportCsv(activeReportTab)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-xs transition-all"
            title="Download active view as CSV"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Export CSV
          </button>

          {/* Quick PDF Export */}
          <button
            type="button"
            onClick={() => handleExportPdf(activeReportTab)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-xs transition-all"
            title="Download active view as print-ready PDF"
          >
            <FileText className="w-4 h-4 text-rose-600" /> Export PDF
          </button>

          {/* Master Dossier / Export Center */}
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all"
          >
            <Layers className="w-4 h-4" /> Export Dossier & Options
          </button>

          {/* Browser Print */}
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
            title="Send formatted page to local printer"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      {/* Report Navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-1.5 overflow-x-auto print:hidden">
        {[
          { id: 'most_borrowed', label: '1. Most Borrowed Books', icon: Award },
          { id: 'monthly', label: '2. Monthly Circulation Trends', icon: TrendingUp },
          { id: 'overdue', label: '3. Overdue Loans Report', icon: AlertTriangle },
          { id: 'fines', label: '4. Fine Collection Audit', icon: IndianRupee },
          { id: 'students', label: '5. Student Borrowing Leaderboard', icon: Users },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeReportTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReportTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Report Panels with Motion Transitions */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeReportTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {/* Report 1: Most Borrowed Books */}
          {activeReportTab === 'most_borrowed' && (
        <div className="space-y-6">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Top 10 Most Borrowed Books</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ranking of titles with the highest frequency of student checkouts
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => handleExportCsv('most_borrowed')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPdf('most_borrowed')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-rose-600" /> Export PDF
                </button>
              </div>
            </div>

            <div className="h-72 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mostBorrowed} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                  <XAxis
                    dataKey="title"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="borrowCount" name="Total Borrows" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/60 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Catalog Circulation Records ({mostBorrowed.length} Titles)
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Physical Archival Record #MB-{new Date().getFullYear()}
              </span>
            </div>
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Book Title</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">ISBN</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-center">Available Stock</th>
                  <th className="py-3 px-4 text-center">Total Checkouts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {mostBorrowed.map((b, i) => (
                  <tr key={b.bookId || i} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-400">#{i + 1}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{b.title}</td>
                    <td className="py-3 px-4 text-slate-600">{b.author}</td>
                    <td className="py-3 px-4 font-mono text-xs">{b.isbn}</td>
                    <td className="py-3 px-4">{b.category}</td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-600">
                      {b.availableCopies} of {b.totalCopies}
                    </td>
                    <td className="py-3 px-4 text-center font-extrabold text-blue-600">
                      {b.borrowCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Report 2: Monthly Statistics */}
      {activeReportTab === 'monthly' && (
        <div className="space-y-6">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Monthly Circulation Volume</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Aggregated monthly flow of book issues versus returns across the library
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => handleExportCsv('monthly')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPdf('monthly')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-rose-600" /> Export PDF
                </button>
              </div>
            </div>

            <div className="h-80 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboardStats?.monthlyChart || []}>
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Area
                    type="monotone"
                    dataKey="issued"
                    name="Books Issued"
                    stroke="#3B82F6"
                    fill="#93C5FD"
                    fillOpacity={0.4}
                  />
                  <Area
                    type="monotone"
                    dataKey="returned"
                    name="Books Returned"
                    stroke="#10B981"
                    fill="#A7F3D0"
                    fillOpacity={0.4}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Circulation Month</th>
                  <th className="py-3 px-4 text-center">Books Issued</th>
                  <th className="py-3 px-4 text-center">Books Returned</th>
                  <th className="py-3 px-4 text-center">Net Turnover Flow</th>
                  <th className="py-3 px-4">Operational Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {(dashboardStats?.monthlyChart || []).map((m: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{m.month}</td>
                    <td className="py-3 px-4 text-center font-bold text-blue-600">{m.issued}</td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-600">{m.returned}</td>
                    <td className="py-3 px-4 text-center font-semibold text-slate-800">
                      {m.issued - m.returned >= 0 ? `+${m.issued - m.returned}` : m.issued - m.returned}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                        {m.issued >= m.returned ? 'High Circulation' : 'Balanced Circulation'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Report 3: Overdue Report */}
      {activeReportTab === 'overdue' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Overdue Book Summary</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Total active loans past due:{' '}
                <span className="font-bold text-rose-600">{overdueList.length}</span> • Outstanding penalty
                amount:{' '}
                <span className="font-bold text-rose-600">
                  ₹{overdueList.reduce((s, o) => s + (o.fineAmount || 0), 0)}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => handleExportCsv('overdue')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf('overdue')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-rose-600" /> Export PDF
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Book Title</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-center">Days Overdue</th>
                  <th className="py-3 px-4 text-center">Fine Amount</th>
                  <th className="py-3 px-4">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {overdueList.map(o => (
                  <tr key={o._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{o.student?.fullName}</td>
                    <td className="py-3 px-4 font-mono text-xs">{o.student?.studentId}</td>
                    <td className="py-3 px-4 font-medium">{o.book?.title}</td>
                    <td className="py-3 px-4 text-rose-600 font-semibold">{o.dueDate}</td>
                    <td className="py-3 px-4 text-center font-bold text-rose-600">+{o.overdueDays}d</td>
                    <td className="py-3 px-4 text-center font-bold">₹{o.fineAmount}</td>
                    <td className="py-3 px-4 font-semibold text-rose-700 uppercase text-xs">
                      {o.finePaymentStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Report 4: Fine Collection Audit */}
      {activeReportTab === 'fines' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-900">Fine Revenue Audit Ledger</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Financial summary of overdue penalties assessed, collected, and outstanding
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => handleExportCsv('fines')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf('fines')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-rose-600" /> Export PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase">Total Fines Generated</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                ₹{fineReport?.summary?.totalGenerated || 0}
              </p>
            </div>
            <div className="p-5 bg-white rounded-2xl border border-emerald-200 bg-emerald-50/20 shadow-sm">
              <p className="text-xs font-bold text-emerald-600 uppercase">Total Collected / Paid</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                ₹{fineReport?.summary?.totalCollected || 0}
              </p>
            </div>
            <div className="p-5 bg-white rounded-2xl border border-rose-200 bg-rose-50/20 shadow-sm">
              <p className="text-xs font-bold text-rose-600 uppercase">Outstanding Fine Balance</p>
              <p className="text-2xl font-extrabold text-rose-700 mt-1">
                ₹{fineReport?.summary?.totalOutstanding || 0}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Fine Transaction Records</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Book Title</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Return Date</th>
                    <th className="py-3 px-4 text-center">Fine Amount</th>
                    <th className="py-3 px-4">Settlement Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {fineReport?.fineHistory?.map((f: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {f.studentName} ({f.studentId})
                      </td>
                      <td className="py-3 px-4 text-slate-700">{f.bookTitle}</td>
                      <td className="py-3 px-4">{f.dueDate}</td>
                      <td className="py-3 px-4">{f.returnDate || 'Pending'}</td>
                      <td className="py-3 px-4 text-center font-bold text-slate-900">₹{f.fineAmount}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            f.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {f.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Report 5: Student Borrowing Ranking */}
      {activeReportTab === 'students' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Student Borrowing Ranking & Health</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Readership frequency, lifetime borrows, and outstanding fine standing by student
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => handleExportCsv('students')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf('students')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-rose-600" /> Export PDF
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-center">Lifetime Borrows</th>
                  <th className="py-3 px-4 text-center">Currently Held</th>
                  <th className="py-3 px-4 text-center">Returned</th>
                  <th className="py-3 px-4 text-center">Pending Fines</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {studentReport.map((s, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-400">#{idx + 1}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{s.fullName}</td>
                    <td className="py-3 px-4 font-mono text-xs">{s.studentId}</td>
                    <td className="py-3 px-4 text-slate-600">{s.department}</td>
                    <td className="py-3 px-4 text-center font-bold text-blue-600">{s.totalBorrowed}</td>
                    <td className="py-3 px-4 text-center font-semibold text-slate-800">
                      {s.currentlyIssued}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-emerald-600">
                      {s.totalReturned}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900">
                      ₹{s.outstandingFine}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </motion.div>
      </AnimatePresence>

      {/* Export Options & Dossier Modal */}
      <AnimatePresence>
        {isExportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExportModalOpen(false)}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs -z-10"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-6"
            >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Export Library Formal Reports</h3>
                  <p className="text-xs text-slate-500">Configure file format and archival scope</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scope Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                1. Select Report Scope
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  onClick={() => setExportScope('current')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    exportScope === 'current'
                      ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Active View</span>
                    <input
                      type="radio"
                      name="exportScope"
                      checked={exportScope === 'current'}
                      onChange={() => setExportScope('current')}
                      className="text-blue-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {getReportLabel(activeReportTab)}
                  </p>
                </label>

                <label
                  onClick={() => setExportScope('all')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    exportScope === 'all'
                      ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Master Audit Dossier</span>
                    <input
                      type="radio"
                      name="exportScope"
                      checked={exportScope === 'all'}
                      onChange={() => setExportScope('all')}
                      className="text-blue-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    All 5 modules combined in 1 formal filing document
                  </p>
                </label>
              </div>
            </div>

            {/* Format Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                2. Select Export Format
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  onClick={() => setExportFormat('pdf')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    exportFormat === 'pdf'
                      ? 'border-rose-500 bg-rose-50/30 ring-2 ring-rose-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-rose-600" />
                      <span className="text-xs font-bold text-slate-900">Formal PDF (.pdf)</span>
                    </div>
                    <input
                      type="radio"
                      name="exportFormat"
                      checked={exportFormat === 'pdf'}
                      onChange={() => setExportFormat('pdf')}
                      className="text-rose-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Print-ready formatting with official sign-off block for physical paper binders
                  </p>
                </label>

                <label
                  onClick={() => setExportFormat('csv')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    exportFormat === 'csv'
                      ? 'border-emerald-500 bg-emerald-50/30 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-bold text-slate-900">Spreadsheet (.csv)</span>
                    </div>
                    <input
                      type="radio"
                      name="exportFormat"
                      checked={exportFormat === 'csv'}
                      onChange={() => setExportFormat('csv')}
                      className="text-emerald-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Raw data tables encoded in RFC 4180 CSV for Excel and Google Sheets
                  </p>
                </label>
              </div>
            </div>

            {/* Librarian Info Note */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-[11px] text-slate-600 space-y-0.5">
                <p className="font-bold text-slate-800">Physical Backup Regulatory Standards</p>
                <p>
                  PDF exports include certified header metadata ({libraryName}), timestamp verification, and a dedicated librarian sign-off section for archival audit compliance.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRunModalExport}
                disabled={isExporting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-all disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {isExporting
                  ? 'Generating File...'
                  : `Export as ${exportFormat.toUpperCase()}`}
              </button>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
