import { Request, Response } from 'express';
import { db } from '../db/database';

export async function getBooks(req: Request, res: Response) {
  try {
    let books = [...db.getBooks()];

    const { search, category, availability, publicationYear, page = 1, limit = 50 } = req.query;

    if (search) {
      const q = String(search).toLowerCase().trim();
      books = books.filter(b =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.publisher.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    }

    if (category && category !== 'all') {
      books = books.filter(b => b.category.toLowerCase() === String(category).toLowerCase());
    }

    if (availability) {
      if (availability === 'available') {
        books = books.filter(b => b.availableCopies > 0);
      } else if (availability === 'unavailable') {
        books = books.filter(b => b.availableCopies === 0);
      } else if (availability === 'partially') {
        books = books.filter(b => b.availableCopies > 0 && b.availableCopies < b.totalCopies);
      } else if (availability === 'all_issued') {
        books = books.filter(b => b.availableCopies === 0 && b.totalCopies > 0);
      }
    }

    if (publicationYear) {
      books = books.filter(b => b.publicationYear === Number(publicationYear));
    }

    const totalCount = books.length;
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedBooks = books.slice(startIndex, startIndex + limitNum);

    return res.status(200).json({
      success: true,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      books: paginatedBooks,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching books' });
  }
}

export async function getBookById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const book = db.findBookById(id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Also get active transactions for this book
    const activeTransactions = db.getPopulatedTransactions().filter(
      t => (typeof t.book === 'object' ? t.book._id : t.book) === id && t.status === 'issued'
    );

    return res.status(200).json({
      success: true,
      book,
      activeBorrowers: activeTransactions,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error fetching book' });
  }
}

export async function createBook(req: Request, res: Response) {
  try {
    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publicationYear,
      description,
      coverImage,
      totalCopies,
    } = req.body;

    if (!title || !author || !isbn || !category || totalCopies === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields: title, author, isbn, category, total copies.' });
    }

    const total = Number(totalCopies);
    if (isNaN(total) || total < 1) {
      return res.status(400).json({ success: false, message: 'Total copies must be a positive integer.' });
    }

    // Check unique ISBN
    const existing = db.findBookByISBN(isbn);
    if (existing) {
      return res.status(400).json({ success: false, message: `A book with ISBN ${isbn} already exists (${existing.title}).` });
    }

    const newBook = db.createBook({
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim(),
      category: category.trim(),
      publisher: publisher ? publisher.trim() : 'Academic Press',
      publicationYear: publicationYear ? Number(publicationYear) : new Date().getFullYear(),
      description: description ? description.trim() : '',
      coverImage: coverImage && coverImage.trim() !== '' ? coverImage.trim() : 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
      totalCopies: total,
      availableCopies: total,
    });

    return res.status(201).json({ success: true, message: 'Book added successfully', book: newBook });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error creating book' });
  }
}

export async function updateBook(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const book = db.findBookById(id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publicationYear,
      description,
      coverImage,
      totalCopies,
      availableCopies,
    } = req.body;

    // If ISBN is being changed, ensure it's not duplicate
    if (isbn && isbn.trim() !== book.isbn) {
      const existing = db.findBookByISBN(isbn);
      if (existing && existing._id !== id) {
        return res.status(400).json({ success: false, message: `ISBN ${isbn} is already assigned to another book.` });
      }
    }

    const updatedTotal = totalCopies !== undefined ? Number(totalCopies) : book.totalCopies;
    if (updatedTotal < 1) {
      return res.status(400).json({ success: false, message: 'Total copies must be at least 1.' });
    }

    // Calculate currently borrowed copies
    const currentlyIssued = book.totalCopies - book.availableCopies;

    if (updatedTotal < currentlyIssued) {
      return res.status(400).json({
        success: false,
        message: `Cannot reduce total copies below currently issued count (${currentlyIssued} copies are currently borrowed).`,
      });
    }

    let newAvailable = availableCopies !== undefined ? Number(availableCopies) : (updatedTotal - currentlyIssued);
    if (newAvailable > updatedTotal) {
      newAvailable = updatedTotal;
    }
    if (newAvailable < 0) {
      newAvailable = 0;
    }

    const updatedBook = db.updateBook(id, {
      title: title ? title.trim() : book.title,
      author: author ? author.trim() : book.author,
      isbn: isbn ? isbn.trim() : book.isbn,
      category: category ? category.trim() : book.category,
      publisher: publisher ? publisher.trim() : book.publisher,
      publicationYear: publicationYear ? Number(publicationYear) : book.publicationYear,
      description: description !== undefined ? description.trim() : book.description,
      coverImage: coverImage !== undefined ? coverImage.trim() : book.coverImage,
      totalCopies: updatedTotal,
      availableCopies: newAvailable,
    });

    return res.status(200).json({ success: true, message: 'Book updated successfully', book: updatedBook });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error updating book' });
  }
}

export async function deleteBook(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const book = db.findBookById(id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Business rule: Prevent deleting books that have active issue transactions
    const hasActiveIssues = db.getTransactions().some(
      t => (typeof t.book === 'object' ? t.book._id : t.book) === id && t.status === 'issued'
    );

    if (hasActiveIssues) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete this book because it currently has active borrow transactions. Please ensure all copies are returned first.',
      });
    }

    db.deleteBook(id);
    return res.status(200).json({ success: true, message: 'Book deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error deleting book' });
  }
}
