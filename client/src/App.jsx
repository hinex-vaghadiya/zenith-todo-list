import React, { useState, useEffect } from 'react';
import { api } from './utils/api';
import { sounds } from './utils/sounds';

// Layout Components
import ResponsiveLayout from './components/layout/ResponsiveLayout';
import PinLockScreen from './components/auth/PinLockScreen';

// View Tabs Components
import DashboardView from './components/views/DashboardView';
import DailyTasksView from './components/views/DailyTasksView';
import JourneysView from './components/views/JourneysView';
import FocusView from './components/views/FocusView';

// Shared Drawers
import TaskModal from './components/shared/TaskModal';

const App = () => {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('daily');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [levelUpToast, setLevelUpToast] = useState({ active: false, level: 1 });

  const [isLocked, setIsLocked] = useState(true);

  useEffect(() => {
    const validateToken = async () => {
      const token = localStorage.getItem('zenith_token') || sessionStorage.getItem('zenith_token');
      if (token) {
        try {
          const userProfile = await api.auth.getMe();
          setUser(userProfile);
          setIsLocked(false);
          fetchActiveTasks();
        } catch (err) {
          console.warn('[PWA Auth] Stale local session, lock screen mounted.');
          localStorage.removeItem('zenith_token');
          sessionStorage.removeItem('zenith_token');
          setIsLocked(true);
        }
      } else {
        setIsLocked(true);
      }
    };
    validateToken();
  }, []);

  const fetchActiveTasks = async () => {
    try {
      const activeTasks = await api.tasks.getAll();
      setTasks(activeTasks);
    } catch (err) {
      console.error('[API Fetch Tasks Error]:', err.message);
    }
  };

  const handleUnlock = (verifiedUser) => {
    setUser(verifiedUser);
    setIsLocked(false);
    fetchActiveTasks();
  };

  const handleLock = () => {
    localStorage.removeItem('zenith_token');
    sessionStorage.removeItem('zenith_token');
    setUser(null);
    setTasks([]);
    setIsLocked(true);
  };

  const handleSaveTask = async (taskData) => {
    try {
      const newTask = await api.tasks.create(taskData);
      setTasks([newTask, ...tasks]);
    } catch (err) {
      alert(`Save error: ${err.message}`);
    }
  };

  const handleToggleTask = async (id, targetDate = null, updatedSubtasks = null) => {
    try {
      if (updatedSubtasks) {
        const updatedTask = await api.tasks.update(id, { subtasks: updatedSubtasks });
        setTasks(tasks.map(t => t._id === id ? updatedTask : t));
      } else {
        const todayStr = targetDate || new Date().toISOString().split('T')[0];
        const res = await api.tasks.toggle(id, todayStr);
        setUser(res.user);
        setTasks(tasks.map(t => t._id === id ? res.task : t));

        if (res.leveledUp) {
          triggerLevelUpCelebration(res.user.level);
        }
      }
    } catch (err) {
      alert(`Toggle failed: ${err.message}`);
    }
  };

  const handleSkipTask = async (id, targetDate = null) => {
    try {
      const todayStr = targetDate || new Date().toISOString().split('T')[0];
      const res = await api.tasks.skip(id, todayStr);
      // It returns the task without user/leveledUp wrapping if we check tasks.js, wait! 
      // Actually it just returns the task. We need to update state.
      setTasks(tasks.map(t => t._id === id ? res : t));
    } catch (err) {
      alert(`Skip failed: ${err.message}`);
    }
  };

  const handleLogFocusTime = async (taskId, minutes) => {
    try {
      let res;
      if (taskId) {
        res = await api.tasks.focus(taskId, minutes);
        setTasks(tasks.map(t => t._id === taskId ? res.task : t));
      } else {
        res = await api.tasks.focus(tasks[0]?._id, minutes);
      }
      
      setUser(res.user);
      if (res.leveledUp) {
        triggerLevelUpCelebration(res.user.level);
      }
    } catch (err) {
      console.error('[Log Focus Error]:', err);
    }
  };

  const handleArchiveTask = async (id) => {
    try {
      await api.tasks.archive(id);
      setTasks(tasks.filter(t => t._id !== id));
    } catch (err) {
      alert(`Archive failed: ${err.message}`);
    }
  };

  const triggerLevelUpCelebration = (newLevel) => {
    sounds.playLevelUp();
    import('canvas-confetti').then((confetti) => {
      confetti.default({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    });
    setLevelUpToast({ active: true, level: newLevel });
    setTimeout(() => { setLevelUpToast({ active: false, level: newLevel }); }, 4000);
  };



  if (isLocked) {
    return <PinLockScreen onUnlock={handleUnlock} />;
  }

  return (
    <>
      <ResponsiveLayout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenQuickAdd={() => setIsQuickAddOpen(true)}
        user={user}
        onLock={handleLock}
      >
        {activeTab === 'dashboard' && <DashboardView user={user} tasks={tasks} />}
        {activeTab === 'daily' && (
          <DailyTasksView tasks={tasks} onToggleTask={handleToggleTask} onArchiveTask={handleArchiveTask} onSkipTask={handleSkipTask} />
        )}
        {activeTab === 'journeys' && (
          <JourneysView tasks={tasks} onToggleTask={handleToggleTask} onArchiveTask={handleArchiveTask} />
        )}
        {activeTab === 'focus' && (
          <FocusView tasks={tasks} onLogFocusTime={handleLogFocusTime} />
        )}
      </ResponsiveLayout>

      {/* Sliding Quick Add Task Drawer */}
      <TaskModal 
        isOpen={isQuickAddOpen} 
        onClose={() => setIsQuickAddOpen(false)} 
        onSave={handleSaveTask} 
      />

      {/* Majestic Level Up Overlay Toast */}
      <div 
        style={{
          position: 'fixed', top: '50%', left: '50%', transform: `translate(-50%, -50%) scale(${levelUpToast.active ? 1 : 0.5})`,
          background: 'var(--glass-bg)', backdropFilter: 'blur(30px)', border: '1px solid rgba(255,255,255,0.15)',
          padding: '40px 60px', borderRadius: '32px', boxShadow: '0 0 80px var(--primary-glow)',
          zIndex: 2000, textAlign: 'center', opacity: levelUpToast.active ? 1 : 0, visibility: levelUpToast.active ? 'visible' : 'hidden',
          transition: 'all 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 'bold', letterSpacing: '2px', color: 'var(--cyan)', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Epic Milestone Crossed!</span>
        <h2 className="font-outfit" style={{ fontSize: '32px', fontWeight: '800', color: 'white', letterSpacing: '-1px' }}>Leveled Up to {levelUpToast.level}!</h2>
        <p style={{ fontSize: '12px', color: 'var(--primary-light)', marginTop: '8px' }}>You earned premium attribute points. Keep grinding!</p>
      </div>
    </>
  );
};

export default App;
