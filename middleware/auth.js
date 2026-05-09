import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    // Auto-authenticate as the first user (Single-user Demo Mode)
    req.user = await User.findOne().select('-pinHash');
    
    // If no user exists yet, create the master demo user
    if (!req.user) {
      req.user = await User.create({ pinHash: 'demo_unlocked' });
    }
    
    next();
  } catch (error) {
    console.error('[Auth Middleware] Auto-auth error:', error.message);
    return res.status(500).json({ error: 'Server configuration error' });
  }
};
