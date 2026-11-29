import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  LogOut,
  RefreshCw,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NavTab } from './Sidebar';
import { IOverdueNotification } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { motion, AnimatePresence } from 'motion/react';

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
  notifications: IOverdueNotification[];
  onRefreshData: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenMobileMenu,
  onOpenSearch,
  notifications,
  onRefreshData,
}) => {
  const { admin, logout } = useAuth();
  const { success, error } = useToast();

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);
  const [isReseeding, setIsReseeding] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pageTitles: Record<NavTab, { title: string; subtitle: string }> = {
    dashboard: { title: 'Dashboard Overview', subtitle: 'Real-time library operations, circulation & stock analysis' },
    books: { title: 'Books Catalog', subtitle: 'Manage books inventory, ISBN records, categories & stock availability' },
    students: { title: 'Student Management', subtitle: 'Registered members, student borrowing cards & account statuses' },
    issue: { title: 'Issue Book to Student', subtitle: 'Fast borrowing dispatch, due date calculation & stock reservation' },
    return: { title: 'Return Book & Fine Clearance', subtitle: 'Check in returned items, calculate overdue days & collect fines' },
    transactions: { title: 'Transaction Records', subtitle: 'Audit log of all past & current book issues, returns, and payments' },
    overdue: { title: 'Overdue Books Watch', subtitle: 'Manage active loans exceeding their due date and enforce penalties' },
    reports: { title: 'Reports & Analytics', subtitle: 'Visual circulation charts, most borrowed books, and financial fines' },
    categories: { title: 'Category Management', subtitle: 'Organize library books into subject classifications & shelves' },
    settings: { title: 'System Settings & Profile', subtitle: 'Library lending policies, fine rates, admin credentials & tools' },
  };

  const handleReseed = async () => {
    setIsReseeding(true);
    try {
      const res = await api.reseedDatabase();
      if (res.success) {
        success('Database successfully reset and reseeded with demo data!');
        onRefreshData();
      } else {
        error(res.message || 'Failed to reseed database');
      }
    } catch (err: any) {
      error(err.message || 'Error reseeding database');
    } finally {
      setIsReseeding(false);
      setProfileDropdownOpen(false);
    }
  };

  const current = pageTitles[currentTab] || { title: 'Library Management', subtitle: '' };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 transition-all">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider hidden sm:inline">
              Library Pro
            </span>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
              {current.title}
            </h1>
          </div>
          <p className="text-xs text-slate-500 truncate hidden md:block">
            {current.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Search, Notifications, Admin Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Search Button */}
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm text-slate-500 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-700 rounded-xl border border-slate-200 transition-colors"
          title="Search anything (Ctrl+K)"
        >
          <Search className="w-4 h-4 text-slate-400" />
          <span className="hidden sm:inline">Quick search...</span>
          <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-bold text-slate-400 bg-white rounded border border-slate-300">
            ⌘K
          </kbd>
        </button>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotificationDropdownOpen(prev => !prev)}
            className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>

          <AnimatePresence>
            {notificationDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/80">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-500" />
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Overdue Alerts ({notifications.length})
                    </span>
                  </div>
                  {notifications.length > 0 && (
                    <button
                      onClick={() => {
                        onSelectTab('overdue');
                        setNotificationDropdownOpen(false);
                      }}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      View All
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">
                      No overdue books right now. All returned or within loan period!
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.transactionId}
                        onClick={() => {
                          onSelectTab('overdue');
                          setNotificationDropdownOpen(false);
                        }}
                        className="p-3 hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {n.studentName}
                          </p>
                          <span className="text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full shrink-0">
                            {n.overdueDays}d overdue
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          Book: {n.bookTitle}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
                          <span>Due: {n.dueDate}</span>
                          <span className="font-semibold text-rose-600">Fine: ₹{n.fineAmount}</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Admin Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileDropdownOpen(prev => !prev)}
            className="flex items-center gap-2 p-1 pl-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <img
              src={admin?.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
              alt={admin?.name}
              className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-200"
            />
            <span className="text-xs font-bold text-slate-700 hidden sm:inline truncate max-w-[100px]">
              {admin?.name?.split(' ')[0] || 'Admin'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <AnimatePresence>
            {profileDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 p-1.5 space-y-1"
              >
                <div className="px-3 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{admin?.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{admin?.email}</p>
                  <span className="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                    {admin?.role}
                  </span>
                </div>

                <button
                  onClick={() => {
                    onSelectTab('settings');
                    setProfileDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors text-left cursor-pointer"
                >
                  <User className="w-4 h-4 text-slate-400" /> Admin Profile
                </button>

                <button
                  onClick={() => {
                    onSelectTab('settings');
                    setProfileDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors text-left cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-400" /> Library Settings
                </button>

                <button
                  onClick={handleReseed}
                  disabled={isReseeding}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-amber-700 hover:bg-amber-50 transition-colors text-left cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 text-amber-600 ${isReseeding ? 'animate-spin' : ''}`} />
                  {isReseeding ? 'Resetting Demo...' : 'Reset & Reseed Demo Data'}
                </button>

                <div className="border-t border-slate-100 pt-1">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" /> Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};
