import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db, IAdmin } from '../db/database';

export const JWT_SECRET = process.env.JWT_SECRET || 'absontech_super_secret_jwt_key_2026';

export interface AuthRequest extends Request {
  user?: IAdmin;
}

export function authenticateJWT(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; role: string };
    const admin = db.findAdminById(decoded.id);

    if (!admin) {
      return res.status(401).json({ success: false, message: 'User belonging to this token no longer exists.' });
    }

    req.user = admin;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
}
