import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  Mail,
  Phone,
  BookMarked,
  AlertCircle,
  IndianRupee,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { api } from '../services/api';
import { IStudent, ITransaction } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { useToast } from '../context/ToastContext';

interface StudentListProps {
  selectedStudentId?: string;
  onClearSelectedStudent?: () => void;
  refreshTrigger: number;
  onDataChanged: () => void;
}

export const StudentList: React.FC<StudentListProps> = ({
  selectedStudentId,
  onClearSelectedStudent,
  refreshTrigger,
  onDataChanged,
}) => {
  const { success, error } = useToast();

  const [students, setStudents] = useState<IStudent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const [activeStudent, setActiveStudent] = useState<IStudent | null>(null);
  const [profileData, setProfileData] = useState<{
    stats: {
      totalBorrowed: number;
      currentlyIssued: number;
      returnedCount: number;
      overdueCount: number;
      outstandingFines: number;
    };
    currentlyIssuedBooks: ITransaction[];
    transactionHistory: ITransaction[];
  } | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    studentId: '',
    email: '',
    phone: '',
    department: 'Computer Science & Engineering',
    course: 'B.Tech CSE',
    academicYear: '1st Year',
    address: '',
    profileImage: '',
    status: 'active' as 'active' | 'inactive',
  });

  const departments = [
    'Computer Science & Engineering',
    'Information Technology',
    'Data Science & AI',
    'Electronics & Communication',
    'Mechanical Engineering',
    'Business Administration',
    'Mathematics & Computing',
  ];

  const loadStudents = async () => {
    try {
      setIsLoading(true);
      const res = await api.getStudents({
        search: search || undefined,
        department: departmentFilter !== 'all' ? departmentFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      if (res.success) {
        setStudents(res.students);
      }
    } catch (err: any) {
      error(err.message || 'Error loading students');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [search, departmentFilter, statusFilter, refreshTrigger]);

  useEffect(() => {
    if (selectedStudentId) {
      handleViewProfile(selectedStudentId);
      if (onClearSelectedStudent) onClearSelectedStudent();
    }
  }, [selectedStudentId]);

  const handleOpenRegister = () => {
    const nextNum = Math.floor(100 + Math.random() * 900);
    setFormData({
      fullName: '',
      studentId: `STU2024${nextNum}`,
      email: '',
      phone: '+91 ',
      department: 'Computer Science & Engineering',
      course: 'B.Tech CSE',
      academicYear: '1st Year',
      address: '',
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      status: 'active',
    });
    setIsRegisterModalOpen(true);
  };

  const handleOpenEdit = (student: IStudent) => {
    setActiveStudent(student);
    setFormData({
      fullName: student.fullName,
      studentId: student.studentId,
      email: student.email,
      phone: student.phone,
      department: student.department,
      course: student.course,
      academicYear: student.academicYear,
      address: student.address,
      profileImage: student.profileImage,
      status: student.status,
    });
    setIsEditModalOpen(true);
  };

  const handleViewProfile = async (studentId: string) => {
    try {
      const res = await api.getStudentById(studentId);
      if (res.success) {
        setActiveStudent(res.student);
        setProfileData({
          stats: res.stats,
          currentlyIssuedBooks: res.currentlyIssuedBooks,
          transactionHistory: res.transactionHistory,
        });
        setIsProfileModalOpen(true);
      }
    } catch (err: any) {
      error(err.message || 'Error loading student profile');
    }
  };

  const handleOpenDelete = (student: IStudent) => {
    setActiveStudent(student);
    setIsDeleteModalOpen(true);
  };

  const handleSaveRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createStudent(formData);
      if (res.success) {
        success(`Student ${res.student.fullName} registered successfully.`);
        setIsRegisterModalOpen(false);
        loadStudents();
        onDataChanged();
      }
    } catch (err: any) {
      error(err.message || 'Failed to register student');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    try {
      const res = await api.updateStudent(activeStudent._id, formData);
      if (res.success) {
        success('Student profile updated.');
        setIsEditModalOpen(false);
        loadStudents();
        onDataChanged();
      }
    } catch (err: any) {
      error(err.message || 'Failed to update student');
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeStudent) return;
    try {
      const res = await api.deleteStudent(activeStudent._id);
      if (res.success) {
        success('Student account removed.');
        setIsDeleteModalOpen(false);
        loadStudents();
        onDataChanged();
      }
    } catch (err: any) {
      error(err.message || 'Cannot delete student');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Student Management</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Register students, track active book loans, and audit borrowing history
          </p>
        </div>
        <button
          onClick={handleOpenRegister}
          className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-102"
        >
          <UserPlus className="w-4 h-4" /> Register New Student
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by full name, roll number, email, or phone..."
              className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Department Filter */}
          <div>
            <select
              value={departmentFilter}
              onChange={e => setDepartmentFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-700"
            >
              <option value="all">All Departments</option>
              {departments.map(d => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-700"
            >
              <option value="all">All Account Statuses</option>
              <option value="active">Active Members</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Students Data Table */}
      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-sm animate-pulse">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-bounce" />
          <p className="text-sm font-medium text-slate-500">Loading student directory...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No students found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search query or registering a new student.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4">Department & Course</th>
                  <th className="py-3.5 px-4 text-center">Active Loans</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {students.map(student => (
                  <tr key={student._id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={student.profileImage}
                          alt={student.fullName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <button
                            onClick={() => handleViewProfile(student._id)}
                            className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors text-left"
                          >
                            {student.fullName}
                          </button>
                          <p className="text-xs text-slate-400 mt-0.5">Joined {student.registrationDate}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800 text-xs">
                      {student.studentId}
                    </td>
                    <td className="py-3.5 px-4 text-xs space-y-0.5">
                      <p className="flex items-center gap-1.5 text-slate-700">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> {student.email}
                      </p>
                      <p className="flex items-center gap-1.5 text-slate-500">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> {student.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800 text-xs">{student.department}</p>
                      <p className="text-xs text-slate-500">{student.course} • {student.academicYear}</p>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                          (student.activeBooksCount || 0) > 0
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <BookMarked className="w-3 h-3" />
                        {student.activeBooksCount || 0} books
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={student.status} variant="student" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleViewProfile(student._id)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View student profile & history"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(student)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          title="Edit student"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(student)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete student"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Student Registration Modal */}
      <Modal isOpen={isRegisterModalOpen} onClose={() => setIsRegisterModalOpen(false)} title="Register Student" maxWidth="2xl">
        <form onSubmit={handleSaveRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Student Roll Number / ID *</label>
              <input
                type="text"
                required
                value={formData.studentId}
                onChange={e => setFormData({ ...formData, studentId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="aarav.sharma@campus.edu.in"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Department *</label>
              <select
                value={formData.department}
                onChange={e => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {departments.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Course & Degree *</label>
              <input
                type="text"
                required
                value={formData.course}
                onChange={e => setFormData({ ...formData, course: e.target.value })}
                placeholder="e.g. B.Tech Computer Science"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Academic Year</label>
              <select
                value={formData.academicYear}
                onChange={e => setFormData({ ...formData, academicYear: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Account Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="active">Active (Eligible to borrow)</option>
                <option value="inactive">Inactive (Suspended)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Residential Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                placeholder="Hostel / City Address"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Profile Photo URL</label>
              <input
                type="url"
                value={formData.profileImage}
                onChange={e => setFormData({ ...formData, profileImage: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(false)}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20"
            >
              Save Student Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Student Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Student Profile" maxWidth="2xl">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Student ID *</label>
              <input
                type="text"
                required
                value={formData.studentId}
                onChange={e => setFormData({ ...formData, studentId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone *</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
              <select
                value={formData.department}
                onChange={e => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {departments.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Course</label>
              <input
                type="text"
                value={formData.course}
                onChange={e => setFormData({ ...formData, course: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Account Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="active">Active (Can borrow)</option>
                <option value="inactive">Inactive (Blocked)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Photo URL</label>
              <input
                type="url"
                value={formData.profileImage}
                onChange={e => setFormData({ ...formData, profileImage: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20"
            >
              Update Student Info
            </button>
          </div>
        </form>
      </Modal>

      {/* Comprehensive Student Profile Modal */}
      {activeStudent && profileData && (
        <Modal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          title={`Student Card: ${activeStudent.fullName}`}
          subtitle={`ID: ${activeStudent.studentId} • Registered on ${activeStudent.registrationDate}`}
          maxWidth="3xl"
        >
          <div className="space-y-6">
            {/* Top Info Banner */}
            <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <img
                src={activeStudent.profileImage}
                alt={activeStudent.fullName}
                className="w-20 h-20 rounded-2xl object-cover ring-2 ring-blue-500/40 shadow-sm shrink-0"
              />
              <div className="flex-1 text-center sm:text-left space-y-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{activeStudent.fullName}</h3>
                  <StatusBadge status={activeStudent.status} variant="student" />
                </div>
                <p className="text-xs font-semibold text-blue-600">{activeStudent.department} • {activeStudent.course}</p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-500 pt-1">
                  <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {activeStudent.email}</span>
                  <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {activeStudent.phone}</span>
                </div>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
                <p className="text-xs text-slate-400 font-medium">Total Borrowed</p>
                <p className="text-lg font-extrabold text-slate-900 mt-0.5">{profileData.stats.totalBorrowed}</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-blue-200 bg-blue-50/30 text-center">
                <p className="text-xs text-blue-600 font-medium">Currently Issued</p>
                <p className="text-lg font-extrabold text-blue-700 mt-0.5">{profileData.stats.currentlyIssued}</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-emerald-200 bg-emerald-50/30 text-center">
                <p className="text-xs text-emerald-600 font-medium">Returned</p>
                <p className="text-lg font-extrabold text-emerald-700 mt-0.5">{profileData.stats.returnedCount}</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-rose-200 bg-rose-50/30 text-center">
                <p className="text-xs text-rose-600 font-medium">Overdue</p>
                <p className="text-lg font-extrabold text-rose-700 mt-0.5">{profileData.stats.overdueCount}</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-amber-200 bg-amber-50/30 text-center col-span-2 sm:col-span-1">
                <p className="text-xs text-amber-600 font-medium">Owed Fine</p>
                <p className="text-lg font-extrabold text-amber-700 mt-0.5">₹{profileData.stats.outstandingFines}</p>
              </div>
            </div>

            {/* Currently Issued Books Section */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <BookMarked className="w-4 h-4 text-blue-500" /> Active Issued Books ({profileData.currentlyIssuedBooks.length})
              </h4>
              {profileData.currentlyIssuedBooks.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-400">
                  No books currently in possession.
                </div>
              ) : (
                <div className="space-y-2">
                  {profileData.currentlyIssuedBooks.map(t => (
                    <div
                      key={t._id}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        t.overdueDays > 0 ? 'bg-rose-50/40 border-rose-200' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{t.book?.title}</p>
                        <p className="text-slate-500 text-[11px]">Issued: {t.issueDate} • Due: {t.dueDate}</p>
                      </div>
                      <div className="text-right shrink-0">
                        {t.overdueDays > 0 ? (
                          <span className="font-bold text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full text-[11px]">
                            {t.overdueDays} days late (Fine: ₹{t.fineAmount})
                          </span>
                        ) : (
                          <span className="font-semibold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full text-[11px]">
                            Active Loan
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Complete Transaction History */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                All Past Borrowing History ({profileData.transactionHistory.length})
              </h4>
              <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                {profileData.transactionHistory.map(h => (
                  <div key={h._id} className="p-3 flex items-center justify-between hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{h.book?.title}</p>
                      <p className="text-slate-500 text-[11px]">
                        {h.issueDate} to {h.returnDate || 'Pending'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={h.status} variant="transaction" />
                      {h.fineAmount > 0 && (
                        <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-[11px]">
                          ₹{h.fineAmount} ({h.finePaymentStatus})
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Student Record"
        message={`Are you sure you want to permanently delete the profile of "${activeStudent?.fullName}" (${activeStudent?.studentId})? Note: Students with currently active borrowed books cannot be deleted.`}
        confirmLabel="Delete Student"
        variant="danger"
      />
    </div>
  );
};
