import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database';
import { AuthRequest, JWT_SECRET } from '../middleware/auth';

export async function login(req: AuthRequest, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide both email and password.' });
    }

    const admin = db.findAdminByEmail(email);
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
    }

    const isMatch = bcrypt.compareSync(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Password incorrect.' });
    }

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...adminWithoutPassword } = admin;

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      admin: adminWithoutPassword,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Server error during login' });
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  const { password: _, ...adminWithoutPassword } = req.user;
  return res.status(200).json({ success: true, admin: adminWithoutPassword });
}

export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { name, email, profileImage } = req.body;

    // Check if new email is taken by another admin
    if (email && email.toLowerCase() !== req.user.email.toLowerCase()) {
      const existing = db.findAdminByEmail(email);
      if (existing && existing._id !== req.user._id) {
        return res.status(400).json({ success: false, message: 'Email is already in use by another account.' });
      }
    }

    const updated = db.updateAdmin(req.user._id, {
      name: name || req.user.name,
      email: email ? email.toLowerCase() : req.user.email,
      profileImage: profileImage !== undefined ? profileImage : req.user.profileImage,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    const { password: _, ...adminWithoutPassword } = updated;
    return res.status(200).json({ success: true, message: 'Profile updated successfully', admin: adminWithoutPassword });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error updating profile' });
  }
}

export async function changePassword(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide both current and new passwords.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
    }

    const isMatch = bcrypt.compareSync(currentPassword, req.user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(newPassword, salt);

    db.updateAdmin(req.user._id, { password: hashedPassword });

    return res.status(200).json({ success: true, message: 'Password changed successfully.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Error changing password' });
  }
}
