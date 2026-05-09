import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';

// Route Imports
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import historyRoutes from './routes/history.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/history', historyRoutes);

// Get directory name in ES module scope
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve Static Frontend Assets in Production
// (Or whenever built client assets exist in the client/dist folder)
const clientBuildPath = path.join(__dirname, './client/dist');
app.use(express.static(clientBuildPath));

// Fallback to React index.html for single-page app routes (excluding APIs)
app.get('*', (req, res) => {
  if (!req.url.startsWith('/api')) {
    res.sendFile(path.resolve(clientBuildPath, 'index.html'), (err) => {
      if (err) {
        // If compilation files do not exist yet, show standard loading placeholder
        res.status(200).send(`
          <div style="font-family: sans-serif; text-align: center; margin-top: 100px; color: #1e1b4b;">
            <h2>Zenith Server is Running!</h2>
            <p>Please compile the client bundle (<code>npm run build</code>) or run the dev proxy (<code>npm run dev</code>) to access the UI.</p>
          </div>
        `);
      }
    });
  }
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`[Server] Zenith Node Server launched successfully on port ${PORT}`);
});
