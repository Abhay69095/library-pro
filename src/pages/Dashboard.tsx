import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  BookMarked,
  AlertOctagon,
  CheckCircle,
  IndianRupee,
  TrendingUp,
  ArrowUpRight,
  BookPlus,
  BookCheck,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../services/api';
import { IDashboardStats, IRecentActivity, IOverdueNotification } from '../types';
import { NavTab } from '../components/layout/Sidebar';
import { motion } from 'motion/react';

interface DashboardProps {
  onNavigate: (tab: NavTab) => void;
  refreshTrigger: number;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, refreshTrigger }) => {
  const [stats, setStats] = useState<IDashboardStats | null>(null);
  const [monthlyChart, setMonthlyChart] = useState<{ month: string; issued: number; returned: number }[]>([]);
  const [returnStats, setReturnStats] = useState<{ name: string; value: number; color: string }[]>([]);
  const [mostBorrowed, setMostBorrowed] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<IRecentActivity[]>([]);
  const [overdueAlerts, setOverdueAlerts] = useState<IOverdueNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setIsLoading(true);
        const res = await api.getDashboardStats();
        if (res.success && isMounted) {
          setStats(res.stats);
          setMonthlyChart(res.monthlyChart);
          setReturnStats(res.returnStats);
          setMostBorrowed(res.mostBorrowedBooks);
          setRecentActivities(res.recentActivities);
          setOverdueAlerts(res.overdueNotifications);
        }
      } catch (err) {
        console.error('Error loading dashboard stats', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [refreshTrigger]);

  if (isLoading && !stats) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 bg-white rounded-2xl p-5 shadow-sm border border-slate-100 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-white rounded-2xl shadow-sm border border-slate-100 animate-pulse" />
          <div className="h-80 bg-white rounded-2xl shadow-sm border border-slate-100 animate-pulse" />
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Book Copies',
      value: stats?.totalBooks ?? 0,
      sublabel: `${stats?.uniqueTitles ?? 0} unique titles`,
      icon: BookOpen,
      color: 'text-blue-600 bg-blue-50 border-blue-200/60',
      actionTab: 'books' as NavTab,
    },
    {
      label: 'Total Students',
      value: stats?.totalStudents ?? 0,
      sublabel: 'Active campus members',
      icon: Users,
      color: 'text-purple-600 bg-purple-50 border-purple-200/60',
      actionTab: 'students' as NavTab,
    },
    {
      label: 'Issued Books',
      value: stats?.issuedBooks ?? 0,
      sublabel: 'Currently borrowed',
      icon: BookMarked,
      color: 'text-sky-600 bg-sky-50 border-sky-200/60',
      actionTab: 'transactions' as NavTab,
    },
    {
      label: 'Overdue Books',
      value: stats?.overdueBooks ?? 0,
      sublabel: 'Past due date',
      icon: AlertOctagon,
      color: 'text-rose-600 bg-rose-50 border-rose-200/60',
      highlight: (stats?.overdueBooks ?? 0) > 0,
      actionTab: 'overdue' as NavTab,
    },
    {
      label: 'Available Stock',
      value: stats?.availableBooks ?? 0,
      sublabel: 'Ready for loan',
      icon: CheckCircle,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200/60',
      actionTab: 'books' as NavTab,
    },
    {
      label: 'Fines Collected',
      value: `₹${stats?.totalFinesCollected ?? 0}`,
      sublabel: `₹${stats?.totalOutstandingFines ?? 0} outstanding`,
      icon: IndianRupee,
      color: 'text-amber-600 bg-amber-50 border-amber-200/60',
      actionTab: 'reports' as NavTab,
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Quick Action Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-[#0B132B] via-[#1C2541] to-[#3A506B] text-white shadow-xl shadow-slate-900/10 relative overflow-hidden"
      >
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <motion.span
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
              className="p-1 rounded-lg bg-blue-500/20 text-blue-300 inline-block"
            >
              <Sparkles className="w-4 h-4" />
            </motion.span>
            <h2 className="text-lg font-bold">AbsonTech Central Circulation Desk</h2>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live System
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Automated stock management, student lending eligibility, and ₹5/day overdue penalty tracking.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 relative z-10">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onNavigate('issue')}
            className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/30 transition-colors cursor-pointer"
          >
            <BookPlus className="w-4 h-4" /> Issue Book
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onNavigate('return')}
            className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors cursor-pointer"
          >
            <BookCheck className="w-4 h-4" /> Return Book
          </motion.button>
        </div>
      </motion.div>

      {/* 6 Statistics Cards with Staggered Motion */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05, duration: 0.3 }}
              whileHover={{ y: -4, transition: { duration: 0.15 } }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate(card.actionTab)}
              className={`group relative p-5 bg-white rounded-2xl border transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md ${
                card.highlight ? 'border-rose-300 ring-2 ring-rose-500/10' : 'border-slate-100 hover:border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-xl border transition-transform duration-200 group-hover:scale-110 ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 tracking-tight">{card.value}</p>
              <h3 className="text-xs font-semibold text-slate-700 mt-1">{card.label}</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">{card.sublabel}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Issues & Returns */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.35 }}
          className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-2xl border border-slate-100 shadow-sm"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" /> Monthly Circulation Trends
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparison of books issued vs books returned over the last 6 months
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="issued" name="Issued" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="returned" name="Returned" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Return Statistics Pie */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.35 }}
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col"
        >
          <h3 className="text-base font-bold text-slate-900 mb-1">Book Return Statistics</h3>
          <p className="text-xs text-slate-500 mb-4">Current distribution of library inventory in circulation</p>
          <div className="flex-1 h-56 min-h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={returnStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {returnStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Row 3: Most Borrowed Books + Recent Activities + Overdue Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Most Borrowed Books */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.35 }}
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-100 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Most Borrowed Books</h3>
            <button
              onClick={() => onNavigate('books')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              View Catalog
            </button>
          </div>
          <div className="space-y-3">
            {mostBorrowed.map((b, i) => (
              <motion.div
                key={b.bookId}
                whileHover={{ x: 3 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <span className="w-5 text-center text-xs font-bold text-slate-400">#{i + 1}</span>
                <img
                  src={b.coverImage}
                  alt={b.title}
                  className="w-10 h-14 object-cover rounded shadow-sm border border-slate-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{b.title}</p>
                  <p className="text-[11px] text-slate-500 truncate">{b.author}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      {b.count} borrows
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {b.availableCopies} available
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Recent Activities */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.35 }}
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-100 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" /> Recent Activities
            </h3>
            <button
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              All Records
            </button>
          </div>
          <div className="space-y-3.5">
            {recentActivities.map(act => (
              <motion.div
                key={act.id}
                whileHover={{ x: 2 }}
                transition={{ duration: 0.15 }}
                className="flex items-start gap-3"
              >
                <div
                  className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${
                    act.type === 'issue'
                      ? 'bg-blue-500 ring-4 ring-blue-50'
                      : act.type === 'return'
                      ? 'bg-emerald-500 ring-4 ring-emerald-50'
                      : 'bg-purple-500 ring-4 ring-purple-50'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{act.title}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{act.description}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{act.date}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Overdue Notifications Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.35 }}
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 text-rose-600">
              <AlertOctagon className="w-4 h-4" /> Overdue Urgent Alerts
            </h3>
            <button
              onClick={() => onNavigate('overdue')}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              Action ({overdueAlerts.length})
            </button>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto">
            {overdueAlerts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-8 text-center text-slate-400">
                <CheckCircle className="w-10 h-10 text-emerald-400 mb-2" />
                <p className="text-xs font-semibold text-slate-700">All books returned or on schedule</p>
                <p className="text-[11px] text-slate-400">Zero active overdue loans</p>
              </div>
            ) : (
              overdueAlerts.map(alert => (
                <motion.div
                  key={alert.transactionId}
                  whileHover={{ scale: 1.01 }}
                  transition={{ duration: 0.15 }}
                  className="p-3 rounded-xl border border-rose-100 bg-rose-50/40 hover:bg-rose-50/80 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900 truncate">{alert.studentName}</p>
                    <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                      {alert.overdueDays}d late
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate mt-0.5 font-medium">"{alert.bookTitle}"</p>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-rose-100/60 text-[11px]">
                    <span className="text-slate-500">Due: {alert.dueDate}</span>
                    <span className="font-bold text-rose-600">Fine: ₹{alert.fineAmount}</span>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
