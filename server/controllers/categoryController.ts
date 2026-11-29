import { Request, Response } from 'express';
import { db } from '../db/database';

export async function getCategories(req: Request, res: Response) {
  try {
    const categories = db.getCategories();
    const books = db.getBooks();

    const withCount = categories.map(cat => {
      const bookCount = books.filter(b => b.category.toLowerCase() === cat.name.toLowerCase()).length;
      return {
        ...cat,
        bookCount,
      };
    });

    return res.status(200).json({ success: true, categories: withCount });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching categories' });
  }
}

export async function createCategory(req: Request, res: Response) {
  try {
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }

    const existing = db.getCategories().find(c => c.name.toLowerCase() === name.trim().toLowerCase());
    if (existing) {
      return res.status(400).json({ success: false, message: `Category "${name}" already exists.` });
    }

    const newCategory = db.createCategory(name.trim(), description ? description.trim() : '');
    return res.status(201).json({ success: true, message: 'Category created successfully', category: { ...newCategory, bookCount: 0 } });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error creating category' });
  }
}

export async function updateCategory(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const cat = db.findCategoryById(id);
    if (!cat) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    if (name && name.trim().toLowerCase() !== cat.name.toLowerCase()) {
      const existing = db.getCategories().find(c => c.name.toLowerCase() === name.trim().toLowerCase());
      if (existing && existing._id !== id) {
        return res.status(400).json({ success: false, message: `Category "${name}" already exists.` });
      }

      // If category name is updated, also update associated books' category string
      const books = db.getBooks();
      books.forEach(b => {
        if (b.category.toLowerCase() === cat.name.toLowerCase()) {
          db.updateBook(b._id, { category: name.trim() });
        }
      });
    }

    const updated = db.updateCategory(id, {
      name: name ? name.trim() : cat.name,
      description: description !== undefined ? description.trim() : cat.description,
    });

    const bookCount = db.getBooks().filter(b => b.category.toLowerCase() === (updated?.name || '').toLowerCase()).length;

    return res.status(200).json({ success: true, message: 'Category updated successfully', category: { ...updated, bookCount } });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error updating category' });
  }
}

export async function deleteCategory(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const cat = db.findCategoryById(id);

    if (!cat) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    // Business rule: Prevent deleting categories that are currently assigned to books
    const assignedBooks = db.getBooks().filter(b => b.category.toLowerCase() === cat.name.toLowerCase());
    if (assignedBooks.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category "${cat.name}" because it is currently assigned to ${assignedBooks.length} book(s). Reassign those books first.`,
      });
    }

    db.deleteCategory(id);
    return res.status(200).json({ success: true, message: 'Category deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error deleting category' });
  }
}
