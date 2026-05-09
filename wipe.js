import connectDB from './config/db.js';
import User from './models/User.js';
import Task from './models/Task.js';
import DailyHistory from './models/DailyHistory.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const wipeDB = async () => {
  await connectDB();
  console.log("Wiping collections...");
  await User.deleteMany({});
  await Task.deleteMany({});
  await DailyHistory.deleteMany({});
  console.log("Database successfully reset. The next visitor will be prompted to set a master PIN.");
  process.exit(0);
};

wipeDB();
