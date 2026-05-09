import React from 'react';
import { BarChart3, CalendarDays, Milestone, Timer, Plus, Trophy, LogOut } from 'lucide-react';

const Sidebar = ({ activeTab, onTabChange, onOpenQuickAdd, user, onLock }) => {
  const level = user?.level || 1;
  const xp = user?.xp || 0;
  const xpNeeded = level * 200;
  const xpPercentage = Math.min(Math.round((xp / xpNeeded) * 100), 100);

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="sidebar__header">
        <div className="sidebar__logo-box">
          <Trophy size={20} color="white" />
        </div>
        <span className="sidebar__title">Zenith</span>
      </div>

      {/* Primary Action Button */}
      <div className="sidebar__actions">
        <button className="btn-primary" onClick={onOpenQuickAdd}>
          <Plus size={20} />
          Create Task
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar__nav">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
          { id: 'daily', label: 'Daily Habits', icon: CalendarDays },
          { id: 'journeys', label: 'Journeys', icon: Milestone },
          { id: 'focus', label: 'Focus Chamber', icon: Timer },
        ].map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`sidebar__nav-item ${isActive ? 'sidebar__nav-item--active' : ''}`}
            >
              <item.icon size={20} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* User Stats Card */}
      <div className="sidebar__footer">
        {user && (
          <div className="user-card">
            <div className="user-card__header">
              <span className="user-card__level">Level {level}</span>
              <button 
                className="user-card__btn" 
                onClick={onLock} 
                title="Lock Session"
              >
                <LogOut size={16} />
              </button>
            </div>
            
            <div className="user-card__xp-text">
              <span>Experience</span>
              <span>{xp}/{xpNeeded} XP</span>
            </div>
            <div className="user-card__progress-track">
              <div 
                className="user-card__progress-fill" 
                style={{ width: `${xpPercentage}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
