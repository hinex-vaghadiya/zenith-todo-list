import mongoose from 'mongoose';

const dailyHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true
  },
  completedTasks: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  totalHabitsActive: {
    type: Number,
    default: 0
  }
});

// Compound index to ensure uniqueness of date per user
dailyHistorySchema.index({ user: 1, date: 1 }, { unique: true });

const DailyHistory = mongoose.model('DailyHistory', dailyHistorySchema);
export default DailyHistory;
