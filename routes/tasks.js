import express from 'express';
import Task from '../models/Task.js';
import User from '../models/User.js';
import DailyHistory from '../models/DailyHistory.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Helper to check and process XP level-up
const addXP = async (user, amount) => {
  user.xp += amount;
  if (user.xp < 0) user.xp = 0;
  
  // Custom gamification level formula: XP needed = level * 200
  // e.g., Level 1 needs 200 XP, Level 2 needs 400 XP (600 XP cumulative), etc.
  let leveledUp = false;
  let xpNeeded = user.level * 200;
  
  while (user.xp >= xpNeeded) {
    user.xp -= xpNeeded;
    user.level += 1;
    xpNeeded = user.level * 200;
    leveledUp = true;
  }
  
  await user.save();
  return leveledUp;
};

// @desc Fetch all tasks for the logged in user
// @route GET /api/tasks
router.get('/', protect, async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id, isArchived: false })
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Create a new task
// @route POST /api/tasks
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, type, priority, category, expectedCompletionDate, subtasks } = req.body;
    
    if (!title || !type) {
      return res.status(400).json({ error: 'Title and Type are required.' });
    }
    
    const task = await Task.create({
      user: req.user._id,
      title,
      description,
      type,
      priority,
      category: category || 'General',
      expectedCompletionDate: type === 'one-time' ? expectedCompletionDate : null,
      subtasks: subtasks || []
    });
    
    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Update task properties (e.g. description, priorities)
// @route PUT /api/tasks/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const { title, description, priority, category, expectedCompletionDate, subtasks } = req.body;
    
    let task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found or unauthorized' });
    }
    
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (priority) task.priority = priority;
    if (category) task.category = category;
    if (expectedCompletionDate !== undefined) {
      task.expectedCompletionDate = task.type === 'one-time' ? expectedCompletionDate : null;
    }
    if (subtasks) task.subtasks = subtasks;
    
    await task.save();
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Complete/Incomplete a task, handle XP and delays
// @route PATCH /api/tasks/:id/toggle
router.patch('/:id/toggle', protect, async (req, res) => {
  try {
    const { localDate } = req.body; // YYYY-MM-DD from client timezone
    const today = localDate || new Date().toISOString().split('T')[0];
    
    let task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    let user = await User.findById(req.user._id);
    let xpAwarded = 0;
    let leveledUp = false;
    
    if (task.type === 'daily') {
      const isCompleted = task.lastCompletedDate === today;
      
      if (!isCompleted) {
        // Mark as completed for today
        task.lastCompletedDate = today;
        if (!task.completedDates) task.completedDates = [];
        if (!task.completedDates.includes(today)) {
          task.completedDates.push(today);
        }
        
        // Streak calculation
        const yesterday = new Date(new Date(today).getTime() - 86400000).toISOString().split('T')[0];
        if (task.streak === 0 || task.lastCompletedDate === yesterday) {
          task.streak += 1;
        } else if (task.lastCompletedDate !== today && task.lastCompletedDate !== yesterday) {
          task.streak = 1; // Streak restarted
        }
        
        if (task.streak > task.longestStreak) {
          task.longestStreak = task.streak;
        }
        
        // Log into DailyHistory atomically to prevent race conditions
        const activeHabitsCount = await Task.countDocuments({ user: user._id, type: 'daily', isArchived: false });
        await DailyHistory.findOneAndUpdate(
          { user: user._id, date: today },
          { 
            $addToSet: { completedTasks: task._id },
            $set: { totalHabitsActive: activeHabitsCount }
          },
          { upsert: true, new: true }
        );
        
        xpAwarded = 10; // +10 XP for completing a daily habit
        leveledUp = await addXP(user, xpAwarded);
      } else {
        // Uncomplete daily habit
        task.lastCompletedDate = null;
        if (task.completedDates) {
          task.completedDates = task.completedDates.filter(d => d !== today);
        }
        if (task.streak > 0) task.streak -= 1;
        
        await DailyHistory.findOneAndUpdate(
          { user: user._id, date: today },
          { $pull: { completedTasks: task._id } }
        );
        
        xpAwarded = -10; // Deduct XP if unchecked
        leveledUp = await addXP(user, xpAwarded);
      }
    } else {
      // One-time tasks
      task.completed = !task.completed;
      
      if (task.completed) {
        task.actualCompletionDate = new Date();
        
        // Delays calculation
        if (task.expectedCompletionDate) {
          const expected = new Date(task.expectedCompletionDate);
          const actual = new Date(task.actualCompletionDate);
          
          // Reset hours to compare pure calendar dates
          expected.setHours(0,0,0,0);
          actual.setHours(0,0,0,0);
          
          const diffTime = actual.getTime() - expected.getTime();
          task.delayInDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        } else {
          task.delayInDays = 0;
        }
        
        xpAwarded = 20; // +20 XP for standard completion
        
        // Award bonus if finished early or on time
        if (task.delayInDays !== null && task.delayInDays <= 0) {
          xpAwarded += 10; // +10 XP Early Bird bonus
        }
        
        leveledUp = await addXP(user, xpAwarded);
      } else {
        task.actualCompletionDate = null;
        task.delayInDays = null;
        
        xpAwarded = -20; // Deduct basic XP
        leveledUp = await addXP(user, xpAwarded);
      }
    }
    
    await task.save();
    
    res.json({
      task,
      user: {
        level: user.level,
        xp: user.xp,
        totalFocusMinutes: user.totalFocusMinutes
      },
      xpAwarded,
      leveledUp
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Delete/Archive a task to maintain analytic records
// @route DELETE /api/tasks/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    task.isArchived = true;
    await task.save();
    res.json({ message: 'Task archived successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Add focused Pomodoro minutes to a task
// @route PATCH /api/tasks/:id/focus
router.patch('/:id/focus', protect, async (req, res) => {
  try {
    const { minutes } = req.body;
    if (!minutes || isNaN(minutes)) {
      return res.status(400).json({ error: 'Valid minutes parameter is required.' });
    }
    
    let task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    task.timeSpentMinutes += minutes;
    await task.save();
    
    let user = await User.findById(req.user._id);
    user.totalFocusMinutes += minutes;
    
    // Reward XP for focusing (1 XP per minute)
    const leveledUp = await addXP(user, minutes);
    
    res.json({
      task,
      user: {
        level: user.level,
        xp: user.xp,
        totalFocusMinutes: user.totalFocusMinutes
      },
      xpAwarded: minutes,
      leveledUp
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Skip a daily habit for today
// @route PATCH /api/tasks/:id/skip
router.patch('/:id/skip', protect, async (req, res) => {
  try {
    const { localDate } = req.body;
    const today = localDate || new Date().toISOString().split('T')[0];
    
    let task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Toggle the skip status
    if (!task.skippedDates) task.skippedDates = [];
    if (task.lastSkippedDate === today) {
      task.lastSkippedDate = null;
      task.skippedDates = task.skippedDates.filter(d => d !== today);
    } else {
      task.lastSkippedDate = today;
      if (!task.skippedDates.includes(today)) {
        task.skippedDates.push(today);
      }
      
      // If it was previously completed today, undo the completion and deduct XP
      if (task.lastCompletedDate === today) {
        task.lastCompletedDate = null;
        if (task.completedDates) {
          task.completedDates = task.completedDates.filter(d => d !== today);
        }
        if (task.streak > 0) task.streak -= 1;
        
        await DailyHistory.findOneAndUpdate(
          { user: req.user._id, date: today },
          { $pull: { completedTasks: task._id } }
        );
        
        let user = await User.findById(req.user._id);
        await addXP(user, -10); // Deduct XP if they skipped after checking it
      }
    }
    
    await task.save();
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
