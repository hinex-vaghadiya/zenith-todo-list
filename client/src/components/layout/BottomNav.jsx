import React from 'react';
import { BarChart3, CalendarDays, Milestone, Timer, Plus } from 'lucide-react';

const BottomNav = ({ activeTab, onTabChange, onOpenQuickAdd }) => {
  return (
    <nav className="mobile-nav">
      {[
        { id: 'dashboard', label: 'Dash', icon: BarChart3 },
        { id: 'daily', label: 'Daily', icon: CalendarDays },
      ].map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`mobile-nav__btn ${isActive ? 'mobile-nav__btn--active' : ''}`}
          >
            <item.icon className="mobile-nav__btn-icon" />
            <span className="mobile-nav__btn-label">{item.label}</span>
          </button>
        );
      })}

      {/* Center FAB */}
      <div className="flex justify-center" style={{ width: '60px' }}>
        <button onClick={onOpenQuickAdd} className="mobile-nav__fab">
          <Plus size={28} />
        </button>
      </div>

      {[
        { id: 'journeys', label: 'Journeys', icon: Milestone },
        { id: 'focus', label: 'Focus', icon: Timer },
      ].map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`mobile-nav__btn ${isActive ? 'mobile-nav__btn--active' : ''}`}
          >
            <item.icon className="mobile-nav__btn-icon" />
            <span className="mobile-nav__btn-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
