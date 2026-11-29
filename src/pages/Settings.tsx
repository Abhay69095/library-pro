import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  User,
  Lock,
  Building,
  RefreshCw,
  Save,
  CheckCircle2,
  Shield,
  IndianRupee,
  Clock,
  BookOpen,
  Database,
  Download,
  Upload,
  FileJson,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ISettings } from '../types';
import { useToast } from '../context/ToastContext';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { motion, AnimatePresence } from 'motion/react';

interface SettingsProps {
  onRefreshAllData: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onRefreshAllData }) => {
  const { admin, updateAdminProfile } = useAuth();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'library' | 'database' | 'backup'>('backup');

  // Profile Form
  const [profileName, setProfileName] = useState(admin?.name || '');
  const [profileEmail, setProfileEmail] = useState(admin?.email || '');
  const [profileImage, setProfileImage] = useState(admin?.profileImage || '');

  // Password Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Library Policy Settings
  const [settings, setSettings] = useState<ISettings | null>(null);
  const [finePerDay, setFinePerDay] = useState(5);
  const [borrowingDays, setBorrowingDays] = useState(14);
  const [maxBorrowLimit, setMaxBorrowLimit] = useState(3);
  const [libraryName, setLibraryName] = useState('AbsonTech Central Academic Library');
  const [contactEmail, setContactEmail] = useState('admin@library.com');
  const [contactPhone, setContactPhone] = useState('+91 98765 00112');

  const [isReseedingOpen, setIsReseedingOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Backup & Restore State
  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);
  const [parsedBackup, setParsedBackup] = useState<any | null>(null);
  const [restoreStats, setRestoreStats] = useState<{
    fileName: string;
    fileSize: string;
    exportedAt: string;
    booksCount: number;
    studentsCount: number;
    transactionsCount: number;
    categoriesCount: number;
  } | null>(null);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [dbSummary, setDbSummary] = useState<{
    booksCount: number;
    totalCopies: number;
    studentsCount: number;
    transactionsCount: number;
    categoriesCount: number;
  }>({
    booksCount: 0,
    totalCopies: 0,
    studentsCount: 0,
    transactionsCount: 0,
    categoriesCount: 0,
  });

  useEffect(() => {
    async function loadSettings() {
      try {
        const [res, backupInfo] = await Promise.all([
          api.getSettings(),
          api.getBackup().catch(() => ({ success: false, backup: null })),
        ]);
        if (res.success && res.settings) {
          setSettings(res.settings);
          setFinePerDay(res.settings.finePerDay);
          setBorrowingDays(res.settings.borrowingPeriodDays);
          setMaxBorrowLimit(res.settings.maxBorrowLimit);
          setLibraryName(res.settings.libraryName);
          setContactEmail(res.settings.contactEmail);
          setContactPhone(res.settings.contactPhone);
        }
        if (backupInfo?.success && backupInfo.backup?.stats) {
          setDbSummary({
            booksCount: backupInfo.backup.stats.totalBooks,
            totalCopies: backupInfo.backup.stats.totalCopies,
            studentsCount: backupInfo.backup.stats.totalStudents,
            transactionsCount: backupInfo.backup.stats.totalTransactions,
            categoriesCount: backupInfo.backup.stats.totalCategories,
          });
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadSettings();
  }, []);

  const handleDownloadBackup = async () => {
    try {
      setIsDownloadingBackup(true);
      await api.downloadBackupFile();
      success('Database snapshot exported and downloaded successfully.');
    } catch (err: any) {
      error(err.message || 'Error exporting backup file');
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      error('Invalid file format. Please select a .json backup file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const data = json.data && typeof json.data === 'object' ? json.data : json;

        if (!Array.isArray(data.books) || !Array.isArray(data.students)) {
          error('Malformed backup: JSON must contain "books" and "students" collections.');
          setParsedBackup(null);
          setRestoreStats(null);
          return;
        }

        setParsedBackup(json);
        setRestoreStats({
          fileName: file.name,
          fileSize: `${(file.size / 1024).toFixed(1)} KB`,
          exportedAt: json.exportedAt || json.timestamp || new Date().toISOString(),
          booksCount: data.books.length,
          studentsCount: data.students.length,
          transactionsCount: Array.isArray(data.transactions) ? data.transactions.length : 0,
          categoriesCount: Array.isArray(data.categories) ? data.categories.length : 0,
        });

        success(`Loaded backup file "${file.name}". Ready to restore.`);
      } catch (err) {
        error('Failed to parse file: Please ensure this is a valid JSON document.');
        setParsedBackup(null);
        setRestoreStats(null);
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = async () => {
    if (!parsedBackup) return;
    try {
      setIsRestoring(true);
      const res = await api.restoreBackup(parsedBackup);
      if (res.success) {
        success(res.message);
        setIsRestoreModalOpen(false);
        setParsedBackup(null);
        setRestoreStats(null);
        // Refresh local summary
        const backupInfo = await api.getBackup();
        if (backupInfo.success && backupInfo.backup?.stats) {
          setDbSummary({
            booksCount: backupInfo.backup.stats.totalBooks,
            totalCopies: backupInfo.backup.stats.totalCopies,
            studentsCount: backupInfo.backup.stats.totalStudents,
            transactionsCount: backupInfo.backup.stats.totalTransactions,
            categoriesCount: backupInfo.backup.stats.totalCategories,
          });
        }
        onRefreshAllData();
      }
    } catch (err: any) {
      error(err.message || 'Error restoring database');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await updateAdminProfile({
        name: profileName,
        email: profileEmail,
        profileImage,
      });
      success('Admin profile updated successfully.');
    } catch (err: any) {
      error(err.message || 'Error updating profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      error('New password and confirmation do not match.');
      return;
    }
    try {
      setIsSaving(true);
      const res = await api.changePassword({ currentPassword, newPassword });
      if (res.success) {
        success(res.message);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      error(err.message || 'Error changing password');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveLibraryPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const res = await api.updateSettings({
        finePerDay,
        borrowingPeriodDays: borrowingDays,
        maxBorrowLimit,
        libraryName,
        contactEmail,
        contactPhone,
      });
      if (res.success) {
        success('Library settings & lending policies saved.');
        onRefreshAllData();
      }
    } catch (err: any) {
      error(err.message || 'Error saving settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmReseed = async () => {
    try {
      setIsSaving(true);
      const res = await api.reseedDatabase();
      if (res.success) {
        success('Database successfully reset and reseeded with realistic demo records!');
        setIsReseedingOpen(false);
        onRefreshAllData();
      }
    } catch (err: any) {
      error(err.message || 'Error reseeding database');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-blue-600" /> System Settings & Configuration
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Admin security credentials, fine rates, maximum checkout allowances, and demo data tools
        </p>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('library')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'library'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building className="w-4 h-4" /> Library Policies & Fines
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'profile'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" /> Admin Profile
        </button>
        <button
          onClick={() => setActiveTab('password')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'password'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Lock className="w-4 h-4" /> Security & Password
        </button>
        <button
          onClick={() => setActiveTab('database')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'database'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <RefreshCw className="w-4 h-4" /> Database Maintenance
        </button>
        <button
          onClick={() => setActiveTab('backup')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'backup'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Database className="w-4 h-4" /> Backup & Restore
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {/* Tab 1: Library Policies & Fine Rules */}
          {activeTab === 'library' && (
        <form onSubmit={handleSaveLibraryPolicy} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Lending Policy & Overdue Penalty Rates</h3>
              <p className="text-xs text-slate-500 mt-0.5">Control circulation rules, borrowing limits, and overdue fine amounts</p>
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-all"
            >
              <Save className="w-4 h-4" /> Save Policies
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/20 space-y-2">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-blue-600" /> Overdue Fine Rate (₹ / Day)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                required
                value={finePerDay}
                onChange={e => setFinePerDay(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20"
              />
              <p className="text-[11px] text-slate-500">Default requirement: ₹5 per calendar day past scheduled due date.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-600" /> Default Borrowing Duration
              </label>
              <input
                type="number"
                min="1"
                max="90"
                required
                value={borrowingDays}
                onChange={e => setBorrowingDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20"
              />
              <p className="text-[11px] text-slate-500">Standard lending period: 14 days before marked as overdue.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-blue-600" /> Max Books per Student
              </label>
              <input
                type="number"
                min="1"
                max="10"
                required
                value={maxBorrowLimit}
                onChange={e => setMaxBorrowLimit(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20"
              />
              <p className="text-[11px] text-slate-500">Maximum simultaneous active borrows allowed per student member.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Library / Institution Name</label>
              <input
                type="text"
                value={libraryName}
                onChange={e => setLibraryName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Circulation Desk Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={e => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Helpdesk Phone</label>
              <input
                type="text"
                value={contactPhone}
                onChange={e => setContactPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Admin Profile */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 max-w-xl">
          <h3 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Administrator Profile Information
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Admin Name</label>
            <input
              type="text"
              required
              value={profileName}
              onChange={e => setProfileName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={profileEmail}
              onChange={e => setProfileEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Profile Photo URL</label>
            <input
              type="url"
              value={profileImage}
              onChange={e => setProfileImage(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs"
            >
              Update Profile
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Security & Password */}
      {activeTab === 'password' && (
        <form onSubmit={handleSavePassword} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 max-w-xl">
          <h3 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Change Administrator Password
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Current Password *</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              placeholder="Enter current password (default: admin123)"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">New Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs"
            >
              Update Password
            </button>
          </div>
        </form>
      )}

      {/* Tab 4: Database Maintenance */}
      {activeTab === 'database' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">Database Tools & Demo Data Seeder</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Reset the full stack database with 20 sample books, 10 Indian students, transactions, and categories
            </p>
          </div>

          <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex items-start gap-3">
            <RefreshCw className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <p className="font-bold">Reset and Reseed Demo Database</p>
              <p>
                Clicking the button below will restore the original demo dataset: 20 popular programming & academic books, 10 Indian student records, active loans, returned transactions, and 2 overdue records with penalty fines.
              </p>
            </div>
          </div>

          <div>
            <button
              onClick={() => setIsReseedingOpen(true)}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-md transition-all flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Reset & Reseed Demo Data
            </button>
          </div>
        </div>
      )}

      {/* Tab 5: Database Backup & Restore */}
      {activeTab === 'backup' && (
        <div className="space-y-6">
          {/* Card 1: Snapshot & Download */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-600" />
                  Database Snapshot & Off-Site Export
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generate an instant full database snapshot and download it as an RFC 8259 JSON file
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadBackup}
                disabled={isDownloadingBackup}
                className="flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl shadow-xs transition-all shrink-0"
              >
                {isDownloadingBackup ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Generating Snapshot...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Download Database Snapshot (.json)
                  </>
                )}
              </button>
            </div>

            {/* Current Database Summary Badges */}
            <div>
              <p className="text-xs font-bold text-slate-600 mb-3 uppercase tracking-wider">
                Current Live System Footprint
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs text-slate-500 font-medium">Catalog Titles</p>
                  <p className="text-2xl font-black text-slate-900 mt-1">{dbSummary.booksCount}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{dbSummary.totalCopies} physical copies</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs text-slate-500 font-medium">Registered Students</p>
                  <p className="text-2xl font-black text-slate-900 mt-1">{dbSummary.studentsCount}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Active borrower profiles</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs text-slate-500 font-medium">Circulation Records</p>
                  <p className="text-2xl font-black text-slate-900 mt-1">{dbSummary.transactionsCount}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Issues, returns & fines</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs text-slate-500 font-medium">Categories</p>
                  <p className="text-2xl font-black text-slate-900 mt-1">{dbSummary.categoriesCount}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Classified subjects</p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 flex items-start gap-3">
              <FileJson className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-900 space-y-1">
                <p className="font-bold">Automated Snapshot Contents</p>
                <p className="text-blue-800">
                  The downloaded snapshot contains books, inventory counters, student profiles, issue/return transactions, fine records, and library policy configuration. It can be archived or used with the Restore utility below.
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Restore from Backup */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600" />
                Restore Database from Backup File
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload a JSON snapshot to inspect its records and restore the library database
              </p>
            </div>

            {/* File Upload Drop Area */}
            <div>
              <input
                type="file"
                id="backup-file-input"
                accept=".json,application/json"
                onChange={handleFileSelected}
                className="hidden"
              />
              <label
                htmlFor="backup-file-input"
                className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-2xl cursor-pointer bg-slate-50/60 hover:bg-blue-50/20 transition-all text-center group"
              >
                <div className="p-3 bg-white group-hover:bg-blue-100 rounded-full shadow-xs mb-3 transition-colors">
                  <Upload className="w-6 h-6 text-slate-600 group-hover:text-blue-600 transition-colors" />
                </div>
                <p className="text-sm font-bold text-slate-800">
                  Click to select or drag and drop a backup file (.json)
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Supported: AbsonTech LMS exported snapshots or compatible JSON schemas
                </p>
              </label>
            </div>

            {/* Restore Preview Card (if file parsed) */}
            {restoreStats && (
              <div className="p-5 rounded-2xl border border-indigo-200 bg-indigo-50/30 space-y-5 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-indigo-100">
                  <div>
                    <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                      Snapshot Inspection Preview
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                      <FileJson className="w-4 h-4 text-indigo-600" />
                      {restoreStats.fileName} ({restoreStats.fileSize})
                    </h4>
                  </div>
                  <div className="text-xs text-slate-500">
                    Exported:{' '}
                    <span className="font-semibold text-slate-700">
                      {new Date(restoreStats.exportedAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 bg-white rounded-xl border border-indigo-100 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-500">Books</p>
                    <p className="text-xl font-black text-indigo-900">{restoreStats.booksCount}</p>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-indigo-100 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-500">Students</p>
                    <p className="text-xl font-black text-indigo-900">{restoreStats.studentsCount}</p>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-indigo-100 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-500">Transactions</p>
                    <p className="text-xl font-black text-indigo-900">{restoreStats.transactionsCount}</p>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-indigo-100 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-500">Categories</p>
                    <p className="text-xl font-black text-indigo-900">{restoreStats.categoriesCount}</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 space-y-1">
                    <p className="font-bold">Notice Regarding Database Replacement</p>
                    <p>
                      Executing restore will replace all current catalog records, students, and circulation entries with the items in this backup. Admin accounts and security configurations will be safely retained.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsRestoreModalOpen(true)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-red-600 hover:bg-red-700 shadow-xs transition-all"
                  >
                    <Upload className="w-4 h-4" />
                    Restore Database from Snapshot
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParsedBackup(null);
                      setRestoreStats(null);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
        </motion.div>
      </AnimatePresence>

      {/* Reseed Confirmation */}
      <ConfirmModal
        isOpen={isReseedingOpen}
        onClose={() => setIsReseedingOpen(false)}
        onConfirm={handleConfirmReseed}
        title="Reset and Reseed Database"
        message="This will overwrite current edits and reload the official 20 books, 10 students, and sample transactions. Are you sure you wish to continue?"
        confirmLabel="Yes, Reseed Now"
        variant="warning"
        isLoading={isSaving}
      />

      {/* Restore Confirmation Modal */}
      <ConfirmModal
        isOpen={isRestoreModalOpen}
        onClose={() => setIsRestoreModalOpen(false)}
        onConfirm={handleConfirmRestore}
        title="Restore Database from Backup"
        message={`Are you sure you want to restore this database snapshot? All current library catalog books, student accounts, and circulation records will be replaced with the ${restoreStats?.booksCount || 0} books and ${restoreStats?.studentsCount || 0} students from file "${restoreStats?.fileName || 'backup.json'}".`}
        confirmLabel="Yes, Restore Database"
        variant="danger"
        isLoading={isRestoring}
      />
    </div>
  );
};
