# Detailed Implementation Plan - Zenith PWA (MERN Stack)

## 1. Project Goal & Overview
Zenith is a premium, secure, mobile-first Progressive Web App (PWA) built on the MERN stack (MongoDB, Express, React, Node.js). It is designed to act as a native mobile shortcut, providing an aesthetic, distraction-free environment to track daily habits and long-term journeys. The application features a robust local security layer (PIN Lock) and advanced analytics to help users understand their productivity patterns over time.

## 2. Key Features & Additions

### A. Advanced Long-Term Task Analytics (Punctuality & Delays)
- **Delay Analysis**: When a long-term task is completed, the system compares the `actualCompletionDate` against the `expectedCompletionDate`.
- **Punctuality Score**: Calculates the percentage of tasks completed on or before the expected date.
- **Delay Metrics**: Visualizes the average delay (e.g., "You complete tasks 1.4 days late on average") and graphs this trend over time to identify if procrastination is increasing or decreasing.

### B. Productivity Insights Engine
- An algorithm that analyzes task history to generate human-readable insights:
  - *"You are most productive on Tuesdays."*
  - *"You tend to delay 'Health' tasks 40% more than 'Work' tasks."*
  - *"You have a 12-day streak going for 'Reading'—your longest yet!"*

### C. Time Tracking & Effort Analysis
- The built-in Pomodoro/Focus Timer logs the *actual time spent* on specific tasks. This allows you to compare your initial time estimate with the actual effort required.

### D. Daily Routine "Focus Mode"
- A distraction-free UI mode that presents your daily habits one at a time, preventing overwhelm and encouraging immediate action.

---

## 3. User Review Required

> [!IMPORTANT]
> **1. Security Architecture (PIN Lock):**
> The app relies entirely on a 4-6 digit PIN set on the first launch. This PIN is hashed (Bcrypt) and stored in MongoDB. If the PIN is forgotten, data cannot be accessed easily without database intervention. Is this strict security model acceptable?
>
> **2. Offline Capabilities:**
> As a MERN app, tasks sync to MongoDB. However, as a PWA, we will use a Service Worker to cache the UI. Should we implement full offline-mode (where tasks created offline sync automatically when the internet reconnects), or require an active connection? (I recommend requiring an active connection for V1 to ensure data integrity).

---

## 4. Architecture & Technology Stack

- **Backend**: Node.js, Express.js.
- **Database**: MongoDB (via Mongoose ODM).
- **Security**: `bcryptjs` for PIN hashing, `jsonwebtoken` (JWT) for API authorization.
- **Frontend**: React 18 (Vite), CSS Variables (Glassmorphism, Dark Theme).
- **PWA**: `manifest.json`, Service Worker for asset caching.
- **Libraries**: `chart.js` (Analytics), `lucide-react` (Icons), `canvas-confetti` (Celebrations).

---

## 5. Detailed Database Schema

### A. User Model (`User.js`)
```javascript
{
  pinHash: { type: String, required: true },
  level: { type: Number, default: 1 },
  xp: { type: Number, default: 0 },
  totalFocusMinutes: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
}
```

### B. Task Model (`Task.js`)
Unified model handling both daily habits and one-time tasks.
```javascript
{
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  type: { type: String, enum: ['daily', 'one-time'], required: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  category: { type: String, default: 'General' },
  isArchived: { type: Boolean, default: false },
  
  // -- Daily Habit Fields --
  streak: { type: Number, default: 0 },
  longestStreak: { type: Number, default: 0 },
  
  // -- Long-Term Task Fields (Punctuality Analysis) --
  expectedCompletionDate: { type: Date }, // Target date set by user
  actualCompletionDate: { type: Date },   // Logged when marked complete
  delayInDays: { type: Number },          // Computed delay (negative = early, positive = late)
  
  // -- State --
  completed: { type: Boolean, default: false },
  subtasks: [{ title: String, completed: Boolean }],
  timeSpentMinutes: { type: Number, default: 0 }, // Logged via Focus Timer
  
  createdAt: { type: Date, default: Date.now }
}
```

### C. Daily History Model (`DailyHistory.js`)
Tracks habit completion day-by-day to power the GitHub-style heatmap.
```javascript
{
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  completedTasks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
  totalHabitsActive: { type: Number, default: 0 } // Used to calculate completion %
}
```

---

## 6. REST API Endpoints

### Auth Routes (`/api/auth`)
- `POST /setup` - Initialize the app and set the master PIN (only works if no user exists).
- `POST /login` - Verify PIN and return JWT.
- `GET /me` - Get user stats (Level, XP).

### Task Routes (`/api/tasks`)
- `GET /` - Fetch all active tasks.
- `POST /` - Create a new task.
- `PUT /:id` - Update task details or mark as complete (triggers XP gain and delay calculation).
- `DELETE /:id` - Archive a task.

### Analytics Routes (`/api/analytics`)
- `GET /heatmap` - Returns array of dates and completion percentages.
- `GET /punctuality` - Returns delay metrics, average delays, and completion ratios for long-term tasks.
- `GET /insights` - Returns generated heuristic strings (e.g., "Most productive on Tuesdays").

---

## 7. Frontend Component Structure

```text
client/src/
├── App.jsx                     # Root Router & Auth Context Provider
├── components/
│   ├── auth/
│   │   └── PinLockScreen.jsx   # Fullscreen Numpad for Login/Setup
│   ├── layout/
│   │   ├── BottomNav.jsx       # PWA Mobile Navigation Bar
│   │   └── TopHeader.jsx       # Displays Level, XP Bar, and Settings Gear
│   ├── views/
│   │   ├── DashboardView.jsx   # Analytics charts, Heatmap, Insights, Punctuality Score
│   │   ├── DailyTasksView.jsx  # Swipeable Habit Checklist & Streak indicators
│   │   ├── JourneysView.jsx    # Long-term tasks sorted by deadline / priority
│   │   └── FocusView.jsx       # Pomodoro Timer linking to task timeSpentMinutes
│   └── shared/
│       ├── TaskModal.jsx       # Drawer for creating/editing tasks
│       └── Confetti.jsx        # Celebration triggers
```

---

## 8. Security & Authentication Flow

1. **App Launch**: Frontend checks `localStorage` for a valid JWT token.
2. **If Token Missing/Expired**: App mounts `PinLockScreen.jsx`.
3. **If Database Empty**: `PinLockScreen` displays "Setup Mode". User enters a PIN twice. Backend hashes with Bcrypt, saves to User collection, and returns a JWT.
4. **Normal Login**: User enters PIN. Backend compares hash. If valid, returns JWT.
5. **API Calls**: All calls to `/api/tasks` and `/api/analytics` require the JWT in the `Authorization: Bearer <token>` header.

---

## 9. Verification & Testing Plan

### A. Development Verification
- Concurrently run Express server and Vite dev server (`npm run dev`).
- Verify database connection to MongoDB locally or via Atlas.

### B. Feature Testing
- **Delay Analytics Test**: Create a task with an `expectedCompletionDate` of Yesterday. Mark it complete Today. Verify the API computes a `delayInDays` of `1` and updates the Punctuality Dashboard.
- **PIN Security Test**: Ensure API routes reject requests without a valid JWT token. Test the setup flow on a fresh database.
- **PWA Mobile Test**: Open Chrome DevTools, toggle Device Toolbar to Mobile, and verify the Bottom Nav and Swipe-to-complete touch gestures function smoothly without horizontal scrollbars.
