import connectDB from './config/db.js';
import Task from './models/Task.js';
import DailyHistory from './models/DailyHistory.js';
import dotenv from 'dotenv';
dotenv.config();

const run = async () => {
  await connectDB();
  const histories = await DailyHistory.find();
  let count = 0;
  for (const h of histories) {
    for (const taskId of h.completedTasks) {
      await Task.updateOne(
        { _id: taskId },
        { $addToSet: { completedDates: h.date } }
      );
      count++;
    }
  }
  console.log(`Migration complete. Updated ${count} historical references.`);
  process.exit(0);
};

run();
