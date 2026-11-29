import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { Dashboard } from './pages/Dashboard';
import { BooksList } from './pages/BooksList';
import { StudentList } from './pages/StudentList';
import { IssueBook } from './pages/IssueBook';
import { ReturnBook } from './pages/ReturnBook';
import { TransactionsList } from './pages/TransactionsList';
import { OverdueBooks } from './pages/OverdueBooks';
import { Reports } from './pages/Reports';
import { Categories } from './pages/Categories';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { api } from './services/api';
import { IOverdueNotification } from './types';
import { Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function MainApp() {
  const { isAuthenticated, isLoading } = useAuth();

  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Deep-linking meta IDs
  const [selectedBookId, setSelectedBookId] = useState<string | undefined>(undefined);
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>(undefined);
  const [selectedTxId, setSelectedTxId] = useState<string | undefined>(undefined);

  // Real-time refresher
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [notifications, setNotifications] = useState<IOverdueNotification[]>([]);

  const handleDataChanged = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Keyboard shortcut Ctrl+K / Cmd+K for global search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch real-time overdue alerts for navbar notification bell
  useEffect(() => {
    if (!isAuthenticated) return;
    async function loadNotifications() {
      try {
        const res = await api.getDashboardStats();
        if (res.success && res.overdueNotifications) {
          setNotifications(res.overdueNotifications);
        }
      } catch (err) {
        console.error('Failed to load notifications', err);
      }
    }
    loadNotifications();
  }, [isAuthenticated, refreshTrigger]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080E20] flex flex-col items-center justify-center text-white space-y-3">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
          Initializing AbsonTech Library Management System...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const handleGlobalNavigate = (tab: NavTab, metaId?: string) => {
    setCurrentTab(tab);
    if (tab === 'books' && metaId) {
      setSelectedBookId(metaId);
    } else if (tab === 'students' && metaId) {
      setSelectedStudentId(metaId);
    } else if (tab === 'transactions' && metaId) {
      setSelectedTxId(metaId);
    }
  };

  const handleNavigateToBooksWithCategory = (categoryName: string) => {
    setCurrentTab('books');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans">
      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
        overdueCount={notifications.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <Navbar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          notifications={notifications}
          onRefreshData={handleDataChanged}
        />

        <main className="flex-1 pb-16 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 10, scale: 0.995 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.995 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {currentTab === 'dashboard' && (
                <Dashboard onNavigate={setCurrentTab} refreshTrigger={refreshTrigger} />
              )}
              {currentTab === 'books' && (
                <BooksList
                  selectedBookId={selectedBookId}
                  onClearSelectedBook={() => setSelectedBookId(undefined)}
                  refreshTrigger={refreshTrigger}
                  onDataChanged={handleDataChanged}
                />
              )}
              {currentTab === 'students' && (
                <StudentList
                  selectedStudentId={selectedStudentId}
                  onClearSelectedStudent={() => setSelectedStudentId(undefined)}
                  refreshTrigger={refreshTrigger}
                  onDataChanged={handleDataChanged}
                />
              )}
              {currentTab === 'issue' && (
                <IssueBook
                  onSuccess={handleDataChanged}
                  onNavigate={setCurrentTab}
                />
              )}
              {currentTab === 'return' && (
                <ReturnBook
                  onSuccess={handleDataChanged}
                  refreshTrigger={refreshTrigger}
                />
              )}
              {currentTab === 'transactions' && (
                <TransactionsList
                  selectedTxId={selectedTxId}
                  onClearSelectedTx={() => setSelectedTxId(undefined)}
                  refreshTrigger={refreshTrigger}
                />
              )}
              {currentTab === 'overdue' && (
                <OverdueBooks
                  onSuccess={handleDataChanged}
                  refreshTrigger={refreshTrigger}
                />
              )}
              {currentTab === 'reports' && <Reports />}
              {currentTab === 'categories' && (
                <Categories
                  onNavigateToBooks={handleNavigateToBooksWithCategory}
                  refreshTrigger={refreshTrigger}
                />
              )}
              {currentTab === 'settings' && (
                <Settings onRefreshAllData={handleDataChanged} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Quick Search Modal */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleGlobalNavigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <MainApp />
      </ToastProvider>
    </AuthProvider>
  );
}
