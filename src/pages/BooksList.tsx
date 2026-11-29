import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  LayoutGrid,
  List,
  Sparkles,
  BookMarked,
  Info,
} from 'lucide-react';
import { api } from '../services/api';
import { IBook, ICategory, ITransaction } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { useToast } from '../context/ToastContext';
import { motion } from 'motion/react';

interface BooksListProps {
  selectedBookId?: string;
  onClearSelectedBook?: () => void;
  refreshTrigger: number;
  onDataChanged: () => void;
}

export const BooksList: React.FC<BooksListProps> = ({
  selectedBookId,
  onClearSelectedBook,
  refreshTrigger,
  onDataChanged,
}) => {
  const { success, error } = useToast();

  const [books, setBooks] = useState<IBook[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [activeBook, setActiveBook] = useState<IBook | null>(null);
  const [activeBookBorrowers, setActiveBookBorrowers] = useState<ITransaction[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    publisher: '',
    publicationYear: new Date().getFullYear(),
    description: '',
    coverImage: '',
    totalCopies: 5,
    availableCopies: 5,
  });

  const loadBooks = async () => {
    try {
      setIsLoading(true);
      const [booksRes, catsRes] = await Promise.all([
        api.getBooks({
          search: search || undefined,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          availability: availabilityFilter !== 'all' ? availabilityFilter : undefined,
        }),
        api.getCategories(),
      ]);

      if (booksRes.success) {
        setBooks(booksRes.books);
      }
      if (catsRes.success) {
        setCategories(catsRes.categories);
        if (!formData.category && catsRes.categories.length > 0) {
          setFormData(prev => ({ ...prev, category: catsRes.categories[0].name }));
        }
      }
    } catch (err: any) {
      error(err.message || 'Error loading books');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBooks();
  }, [search, selectedCategory, availabilityFilter, refreshTrigger]);

  // Handle deep-linked book from global search
  useEffect(() => {
    if (selectedBookId) {
      handleViewDetails(selectedBookId);
      if (onClearSelectedBook) onClearSelectedBook();
    }
  }, [selectedBookId]);

  const handleOpenAdd = () => {
    setFormData({
      title: '',
      author: '',
      isbn: '',
      category: categories[0]?.name || 'Computer Science',
      publisher: '',
      publicationYear: new Date().getFullYear(),
      description: '',
      coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
      totalCopies: 5,
      availableCopies: 5,
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (book: IBook) => {
    setActiveBook(book);
    setFormData({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      publisher: book.publisher,
      publicationYear: book.publicationYear,
      description: book.description,
      coverImage: book.coverImage,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
    });
    setIsEditModalOpen(true);
  };

  const handleViewDetails = async (bookId: string) => {
    try {
      const res = await api.getBookById(bookId);
      if (res.success) {
        setActiveBook(res.book);
        setActiveBookBorrowers(res.activeBorrowers);
        setIsDetailModalOpen(true);
      }
    } catch (err: any) {
      error(err.message || 'Could not load book details');
    }
  };

  const handleOpenDelete = (book: IBook) => {
    setActiveBook(book);
    setIsDeleteModalOpen(true);
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createBook(formData);
      if (res.success) {
        success('New book registered into library inventory.');
        setIsAddModalOpen(false);
        loadBooks();
        onDataChanged();
      }
    } catch (err: any) {
      error(err.message || 'Failed to add book');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook) return;
    try {
      const res = await api.updateBook(activeBook._id, formData);
      if (res.success) {
        success('Book information updated.');
        setIsEditModalOpen(false);
        loadBooks();
        onDataChanged();
      }
    } catch (err: any) {
      error(err.message || 'Failed to update book');
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeBook) return;
    try {
      const res = await api.deleteBook(activeBook._id);
      if (res.success) {
        success('Book deleted successfully from catalog.');
        setIsDeleteModalOpen(false);
        loadBooks();
        onDataChanged();
      }
    } catch (err: any) {
      error(err.message || 'Cannot delete book');
    }
  };

  const getAvailabilityStatus = (book: IBook) => {
    if (book.availableCopies === 0) return 'unavailable';
    if (book.availableCopies === book.totalCopies) return 'available';
    return 'partially';
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Books Management</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            View, add, edit, and track real-time copy availability for all registered books
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-102"
          >
            <Plus className="w-4 h-4" /> Add New Book
          </button>
        </div>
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
              placeholder="Search by title, author, ISBN, or publisher..."
              className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-700"
            >
              <option value="all">All Categories</option>
              {categories.map(c => (
                <option key={c._id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Availability Status Filter */}
          <div className="flex items-center gap-2">
            <select
              value={availabilityFilter}
              onChange={e => setAvailabilityFilter(e.target.value)}
              className="flex-1 px-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-700"
            >
              <option value="all">All Stock Status</option>
              <option value="available">Fully Available</option>
              <option value="partially">Partially Issued</option>
              <option value="unavailable">Out of Stock</option>
            </select>
            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 shrink-0">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Catalog View */}
      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-sm animate-pulse">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-bounce" />
          <p className="text-sm font-medium text-slate-500">Loading catalog from database...</p>
        </div>
      ) : books.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No books found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search keywords or clear filters to see all inventory.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3.5 px-4">Book Details</th>
                  <th className="py-3.5 px-4">ISBN</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Publisher & Year</th>
                  <th className="py-3.5 px-4 text-center">Stock</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {books.map(book => {
                  const status = getAvailabilityStatus(book);
                  return (
                    <tr key={book._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-11 h-16 object-cover rounded-lg shadow-xs border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 max-w-xs">
                            <button
                              onClick={() => handleViewDetails(book._id)}
                              className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors text-left line-clamp-1"
                            >
                              {book.title}
                            </button>
                            <p className="text-xs text-slate-500 truncate mt-0.5">by {book.author}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{book.isbn}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/60">
                          {book.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {book.publisher} ({book.publicationYear})
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-slate-900">{book.availableCopies}</span>
                        <span className="text-slate-400"> / {book.totalCopies}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={status} variant="availability" />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleViewDetails(book._id)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View details & active issues"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(book)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Edit book"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenDelete(book)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete book"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {books.map((book, idx) => {
            const status = getAvailabilityStatus(book);
            return (
              <motion.div
                key={book._id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.25 }}
                whileHover={{ y: -4, transition: { duration: 0.15 } }}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all p-4 flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-[3/4] rounded-xl overflow-hidden mb-3 bg-slate-100">
                    <img
                      src={book.coverImage}
                      alt={book.title}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />
                    <div className="absolute top-2 right-2">
                      <StatusBadge status={status} variant="availability" />
                    </div>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm line-clamp-1 group-hover:text-blue-600 transition-colors">
                    {book.title}
                  </h3>
                  <p className="text-xs text-slate-500 truncate mt-0.5">by {book.author}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
                    <span>{book.category}</span>
                    <span className="font-semibold text-slate-800">
                      {book.availableCopies} of {book.totalCopies} left
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => handleViewDetails(book._id)}
                    className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                  >
                    Details
                  </button>
                  <button
                    onClick={() => handleOpenEdit(book)}
                    className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleOpenDelete(book)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add Book Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Register New Book" maxWidth="2xl">
        <form onSubmit={handleSaveAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Book Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Clean Code"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Author(s) *</label>
              <input
                type="text"
                required
                value={formData.author}
                onChange={e => setFormData({ ...formData, author: e.target.value })}
                placeholder="e.g. Robert C. Martin"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ISBN Number *</label>
              <input
                type="text"
                required
                value={formData.isbn}
                onChange={e => setFormData({ ...formData, isbn: e.target.value })}
                placeholder="e.g. 978-0132350884"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {categories.map(c => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Publisher</label>
              <input
                type="text"
                value={formData.publisher}
                onChange={e => setFormData({ ...formData, publisher: e.target.value })}
                placeholder="e.g. Prentice Hall"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Publication Year</label>
              <input
                type="number"
                value={formData.publicationYear}
                onChange={e => setFormData({ ...formData, publicationYear: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Total Copies *</label>
              <input
                type="number"
                min="1"
                required
                value={formData.totalCopies}
                onChange={e => setFormData({ ...formData, totalCopies: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Book Cover Image URL</label>
              <input
                type="url"
                value={formData.coverImage}
                onChange={e => setFormData({ ...formData, coverImage: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief synopsis or topic coverage..."
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20"
            >
              Save Book to Catalog
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Book Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Book Details" maxWidth="2xl">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Book Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Author(s) *</label>
              <input
                type="text"
                required
                value={formData.author}
                onChange={e => setFormData({ ...formData, author: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ISBN Number *</label>
              <input
                type="text"
                required
                value={formData.isbn}
                onChange={e => setFormData({ ...formData, isbn: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {categories.map(c => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Publisher</label>
              <input
                type="text"
                value={formData.publisher}
                onChange={e => setFormData({ ...formData, publisher: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Total Copies *</label>
              <input
                type="number"
                min="1"
                required
                value={formData.totalCopies}
                onChange={e => setFormData({ ...formData, totalCopies: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Available Copies *</label>
              <input
                type="number"
                min="0"
                max={formData.totalCopies}
                required
                value={formData.availableCopies}
                onChange={e => setFormData({ ...formData, availableCopies: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Cover Image URL</label>
              <input
                type="url"
                value={formData.coverImage}
                onChange={e => setFormData({ ...formData, coverImage: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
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
              Update Book Details
            </button>
          </div>
        </form>
      </Modal>

      {/* Book Detail Drawer / Modal */}
      {activeBook && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={activeBook.title}
          subtitle={`ISBN: ${activeBook.isbn} • Category: ${activeBook.category}`}
          maxWidth="2xl"
        >
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <img
                src={activeBook.coverImage}
                alt={activeBook.title}
                className="w-32 h-44 object-cover rounded-xl shadow-md border border-slate-200 shrink-0 mx-auto sm:mx-0"
              />
              <div className="space-y-2.5 flex-1 text-xs sm:text-sm">
                <div>
                  <span className="text-slate-400 font-medium">Author(s):</span>
                  <p className="font-bold text-slate-900 text-base">{activeBook.author}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-slate-400">Publisher:</span>
                    <p className="font-semibold text-slate-800">{activeBook.publisher || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Published:</span>
                    <p className="font-semibold text-slate-800">{activeBook.publicationYear}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Total Stock:</span>
                    <p className="font-semibold text-slate-800">{activeBook.totalCopies} copies</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Available:</span>
                    <p className="font-bold text-emerald-600">{activeBook.availableCopies} copies</p>
                  </div>
                </div>
                {activeBook.description && (
                  <div className="pt-2">
                    <span className="text-slate-400">Description:</span>
                    <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{activeBook.description}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Currently Active Borrowers */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                <BookMarked className="w-4 h-4 text-blue-500" /> Active Borrowers of this Title ({activeBookBorrowers.length})
              </h4>
              {activeBookBorrowers.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No copies are currently checked out. All available copies are in the stacks.</p>
              ) : (
                <div className="space-y-2">
                  {activeBookBorrowers.map(b => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-800">{b.student?.fullName}</p>
                        <p className="text-slate-500">{b.student?.studentId} • {b.student?.department}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-500">Due: <span className="font-semibold text-slate-800">{b.dueDate}</span></p>
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          Issued on {b.issueDate}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Book from Catalog"
        message={`Are you sure you want to permanently delete "${activeBook?.title}"? This action cannot be undone. Note that books with currently active borrowings cannot be deleted.`}
        confirmLabel="Delete Book"
        variant="danger"
      />
    </div>
  );
};
