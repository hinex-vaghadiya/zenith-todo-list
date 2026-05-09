import React from 'react';
import { LogOut, Trophy } from 'lucide-react';

const TopHeader = ({ user, onLock }) => {
  const level = user?.level || 1;

  return (
    <header className="mobile-header">
      <div className="flex items-center gap-2">
        <div className="sidebar__logo-box" style={{ width: '32px', height: '32px', borderRadius: '8px' }}>
          <Trophy size={16} color="white" />
        </div>
        <span className="font-outfit text-white font-bold text-lg">Zenith</span>
      </div>

      <div className="flex items-center gap-4">
        <span className="badge" style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--primary-light)' }}>
          LVL {level}
        </span>
        <button className="btn-icon" onClick={onLock} style={{ width: '32px', height: '32px' }}>
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
};

export default TopHeader;
