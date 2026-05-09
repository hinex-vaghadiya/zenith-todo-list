import express from 'express';
import Task from '../models/Task.js';
import User from '../models/User.js';
import DailyHistory from '../models/DailyHistory.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc Fetch habit completion heatmap data
// @route GET /api/history/heatmap
router.get('/heatmap', protect, async (req, res) => {
  try {
    const history = await DailyHistory.find({ user: req.user._id })
      .sort({ date: 1 });
    
    // Format into simpler array for calendar component
    const heatmapData = history.map(item => {
      const percentage = item.totalHabitsActive > 0 
        ? Math.round((item.completedTasks.length / item.totalHabitsActive) * 100) 
        : 0;
      return {
        date: item.date,
        completedCount: item.completedTasks.length,
        totalCount: item.totalHabitsActive,
        percentage
      };
    });
    
    res.json(heatmapData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Fetch long-term punctuality and delay metrics
// @route GET /api/history/punctuality
router.get('/punctuality', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Fetch long-term (one-time) tasks
    const tasks = await Task.find({ user: userId, type: 'one-time', isArchived: false });
    
    const completedTasks = tasks.filter(t => t.completed);
    const pendingTasks = tasks.filter(t => !t.completed);
    
    // 1. Calculations for Completed Tasks
    const totalCompleted = completedTasks.length;
    const onTimeCompleted = completedTasks.filter(t => t.delayInDays !== null && t.delayInDays <= 0).length;
    const lateCompleted = totalCompleted - onTimeCompleted;
    
    let totalDelays = 0;
    completedTasks.forEach(t => {
      if (t.delayInDays !== null && t.delayInDays > 0) {
        totalDelays += t.delayInDays;
      }
    });
    const averageDelay = lateCompleted > 0 ? (totalDelays / lateCompleted).toFixed(1) : 0;
    
    // 2. Calculations for Pending/Overdue Tasks
    const overdueTasks = pendingTasks.filter(t => {
      if (!t.expectedCompletionDate) return false;
      const expected = new Date(t.expectedCompletionDate);
      return expected < today;
    });
    
    // 3. Category Breakdown for energy levels
    const categories = {};
    tasks.forEach(t => {
      categories[t.category] = (categories[t.category] || 0) + 1;
    });
    
    res.json({
      summary: {
        totalOneTime: tasks.length,
        completed: totalCompleted,
        pending: pendingTasks.length,
        onTime: onTimeCompleted,
        late: lateCompleted,
        overdue: overdueTasks.length,
        punctualityScore: totalCompleted > 0 ? Math.round((onTimeCompleted / totalCompleted) * 100) : 100,
        averageDelayDays: Number(averageDelay)
      },
      categoryDistribution: categories,
      rawDelays: completedTasks
        .filter(t => t.delayInDays !== null)
        .map(t => ({
          title: t.title,
          delay: t.delayInDays,
          date: t.actualCompletionDate
        }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Fetch weekly Focus time and level-up milestones
// @route GET /api/history/focus
router.get('/focus', protect, async (req, res) => {
  try {
    // Collect timeSpentMinutes across all tasks group by categories
    const tasks = await Task.find({ user: req.user._id });
    
    const categoryFocus = {};
    let totalLoggedFocus = 0;
    
    tasks.forEach(task => {
      if (task.timeSpentMinutes > 0) {
        categoryFocus[task.category] = (categoryFocus[task.category] || 0) + task.timeSpentMinutes;
        totalLoggedFocus += task.timeSpentMinutes;
      }
    });
    
    // Calculate simulated weekly focus distribution (Monday - Sunday) based on historical completions
    // We parse creation dates and completion dates to distribute some times beautifully
    const weekdayDistribution = [0, 0, 0, 0, 0, 0, 0]; // Sun=0, Mon=1...
    
    tasks.forEach(t => {
      if (t.timeSpentMinutes > 0) {
        const day = new Date(t.createdAt).getDay();
        weekdayDistribution[day] += t.timeSpentMinutes;
      }
    });
    
    // If no focus hours are logged yet, provide a flat array of 0s
    res.json({
      totalLoggedFocus,
      categoryFocus,
      weeklyDistribution: weekdayDistribution
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @desc Productive Heuristics Insights Engine
// @route GET /api/history/insights
router.get('/insights', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const tasks = await Task.find({ user: userId });
    const habits = tasks.filter(t => t.type === 'daily' && !t.isArchived);
    const completedJourneys = tasks.filter(t => t.type === 'one-time' && t.completed && !t.isArchived);
    
    const insights = [];
    
    // Insight 1: Streaks Tracker
    const topHabit = habits.reduce((max, h) => (h.streak > (max?.streak || 0) ? h : max), null);
    if (topHabit && topHabit.streak > 2) {
      insights.push({
        title: 'Streak Warrior!',
        description: `Your habit "${topHabit.title}" has an active streak of ${topHabit.streak} days. Keep up the amazing work!`,
        type: 'success',
        icon: 'Flame'
      });
    } else {
      insights.push({
        title: 'Habit Consistency',
        description: 'Complete daily habits consecutively to build hot streaks and gain substantial bonus XP rewards!',
        type: 'tip',
        icon: 'Zap'
      });
    }
    
    // Insight 2: Delay & Procrastination analysis
    if (completedJourneys.length > 0) {
      // Find category with worst delay
      const categoryDelays = {};
      const categoryCount = {};
      
      completedJourneys.forEach(t => {
        if (t.delayInDays !== null) {
          categoryDelays[t.category] = (categoryDelays[t.category] || 0) + t.delayInDays;
          categoryCount[t.category] = (categoryCount[t.category] || 0) + 1;
        }
      });
      
      let worstCategory = '';
      let maxAvgDelay = -Infinity;
      
      Object.keys(categoryDelays).forEach(cat => {
        const avg = categoryDelays[cat] / categoryCount[cat];
        if (avg > maxAvgDelay && avg > 0) {
          maxAvgDelay = avg;
          worstCategory = cat;
        }
      });
      
      if (worstCategory && maxAvgDelay > 0) {
        insights.push({
          title: 'Procrastination Analysis',
          description: `Long-term tasks categorized under "${worstCategory}" are delayed by an average of ${maxAvgDelay.toFixed(1)} days. Try breaking them down into smaller subtasks!`,
          type: 'warning',
          icon: 'TrendingUp'
        });
      } else {
        insights.push({
          title: 'Exceptional Punctuality',
          description: 'Fantastic! You are completing your long-term journeys consistently ahead of or right on their deadlines.',
          type: 'success',
          icon: 'CheckCircle'
        });
      }
    }
    
    // Insight 3: Peak Productivity Day
    if (tasks.length > 5) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayCompletions = [0, 0, 0, 0, 0, 0, 0];
      
      tasks.forEach(t => {
        if (t.completed && t.actualCompletionDate) {
          const day = new Date(t.actualCompletionDate).getDay();
          dayCompletions[day]++;
        }
      });
      
      const maxCompletions = Math.max(...dayCompletions);
      if (maxCompletions > 0) {
        const peakDayIdx = dayCompletions.indexOf(maxCompletions);
        insights.push({
          title: 'Peak Productivity',
          description: `Statistics show that ${days[peakDayIdx]}s are your most productive days, with a peak of ${maxCompletions} tasks finished. Plan your high-priority projects then!`,
          type: 'info',
          icon: 'Award'
        });
      }
    }
    
    res.json(insights);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
