import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  type: {
    type: String,
    enum: ['daily', 'one-time'],
    required: true
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  category: {
    type: String,
    default: 'General',
    trim: true
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  
  // -- Daily Habits Fields --
  streak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  lastCompletedDate: {
    type: String, // YYYY-MM-DD format
    default: null
  },
  lastSkippedDate: {
    type: String, // YYYY-MM-DD format
    default: null
  },
  completedDates: [{
    type: String // Array of YYYY-MM-DD formats for historical tracking
  }],
  skippedDates: [{
    type: String
  }],
  
  // -- Long-Term Tasks Fields (Punctuality Analysis) --
  expectedCompletionDate: {
    type: Date,
    default: null
  },
  actualCompletionDate: {
    type: Date,
    default: null
  },
  delayInDays: {
    type: Number, // Difference in days between actual and expected completion. Positive = delayed, Negative = early
    default: null
  },
  
  // -- Status --
  completed: {
    type: Boolean,
    default: false
  },
  subtasks: [{
    title: { type: String, required: true },
    completed: { type: Boolean, default: false }
  }],
  
  // -- Pomodoro focus time spent --
  timeSpentMinutes: {
    type: Number,
    default: 0
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Task = mongoose.model('Task', taskSchema);
export default Task;
