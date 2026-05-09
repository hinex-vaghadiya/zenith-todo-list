import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc Check if setup is completed (is there any user configured?)
// @route GET /api/auth/status
router.get('/status', async (req, res) => {
  try {
    const userCount = await User.countDocuments();
    res.json({ setupNeeded: userCount === 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Set up master PIN on first run
// @route POST /api/auth/setup
router.post('/setup', async (req, res) => {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      return res.status(400).json({ error: 'Setup already completed. Please log in.' });
    }
    
    const { pin } = req.body;
    if (!pin || pin.length < 4 || pin.length > 6 || isNaN(Number(pin))) {
      return res.status(400).json({ error: 'PIN must be a 4-to-6 digit number.' });
    }
    
    const salt = await bcrypt.genSalt(10);
    const pinHash = await bcrypt.hash(pin, salt);
    
    const user = await User.create({ pinHash });
    
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'zenith_pwa_ultra_secret_key_987654321', {
      expiresIn: '30d' // Long duration for mobile app shortcut convenience
    });
    
    res.status(201).json({
      token,
      user: {
        level: user.level,
        xp: user.xp,
        totalFocusMinutes: user.totalFocusMinutes
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Verify PIN and Log in
// @route POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin) {
      return res.status(400).json({ error: 'Please enter your PIN.' });
    }
    
    const user = await User.findOne();
    if (!user) {
      return res.status(404).json({ error: 'No configuration found. Please run setup first.' });
    }
    
    const isMatch = await bcrypt.compare(pin, user.pinHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect PIN code.' });
    }
    
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'zenith_pwa_ultra_secret_key_987654321', {
      expiresIn: '30d'
    });
    
    res.json({
      token,
      user: {
        level: user.level,
        xp: user.xp,
        totalFocusMinutes: user.totalFocusMinutes
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Get active user details
// @route GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({
    level: req.user.level,
    xp: req.user.xp,
    totalFocusMinutes: req.user.totalFocusMinutes
  });
});

export default router;
