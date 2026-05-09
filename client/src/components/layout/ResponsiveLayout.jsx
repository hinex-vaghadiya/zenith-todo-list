import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import TopHeader from './TopHeader';

const ResponsiveLayout = ({ 
  children, 
  activeTab, 
  onTabChange, 
  onOpenQuickAdd, 
  user, 
  onLock 
}) => {
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 768);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="layout-container">
      {/* Animated Mesh Background */}
      <div className="aurora-bg">
        <div className="aurora-orb orb-1" />
        <div className="aurora-orb orb-2" />
        <div className="aurora-orb orb-3" />
      </div>

      {isDesktop ? (
        <Sidebar 
          activeTab={activeTab} 
          onTabChange={onTabChange} 
          onOpenQuickAdd={onOpenQuickAdd}
          user={user}
          onLock={onLock}
        />
      ) : (
        <>
          <TopHeader user={user} onLock={onLock} />
          <BottomNav 
            activeTab={activeTab} 
            onTabChange={onTabChange} 
            onOpenQuickAdd={onOpenQuickAdd}
          />
        </>
      )}

      {/* Main Routed Content Area */}
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default ResponsiveLayout;
