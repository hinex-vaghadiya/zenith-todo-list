import React from 'react';
import { Flame, Check, AlertCircle, CalendarDays, Archive, ClipboardList, X } from 'lucide-react';
import { sounds } from '../../utils/sounds';

const DailyTasksView = ({ tasks, onToggleTask, onArchiveTask, onSkipTask }) => {
  const habits = tasks.filter(t => t.type === 'daily');
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Calculate completion based on active (unskipped) habits for accurate stats
  const activeHabitsForStats = habits.filter(h => h.lastSkippedDate !== todayStr);
  const completedTodayCount = activeHabitsForStats.filter(h => h.lastCompletedDate === todayStr).length;
  const completionRatio = activeHabitsForStats.length > 0 ? Math.round((completedTodayCount / activeHabitsForStats.length) * 100) : 0;

  const getPast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      days.push({ dateStr: d.toISOString().split('T')[0], dayName: d.toLocaleDateString('en-US', { weekday: 'short' }), dayNum: d.getDate() });
    }
    return days;
  };
  const past7Days = getPast7Days();

  const handleToggle = (id, targetDate) => { sounds.playPling(); onToggleTask(id, targetDate); };

  return (
    <div className="bento-grid">
      
      {/* 1. Progress Stats (Left Col on Desktop) */}
      <div className="bento-card col-12 lg-col-4 items-center justify-center" style={{ textAlign: 'center' }}>
        <h2 className="flex items-center justify-center gap-2 font-bold font-outfit text-white mb-4" style={{ fontSize: '18px' }}>
          <ClipboardList size={20} color="var(--primary-light)" /> Today's Focus
        </h2>
        <div style={{ position: 'relative', width: '128px', height: '128px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '16px 0' }}>
          <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
            <circle cx="64" cy="64" r="56" style={{ stroke: 'var(--glass-border)', strokeWidth: 8, fill: 'transparent' }} />
            <circle cx="64" cy="64" r="56" style={{ stroke: 'var(--primary)', strokeWidth: 8, fill: 'transparent', strokeDasharray: 351.8, strokeDashoffset: 351.8 - (351.8 * completionRatio) / 100, strokeLinecap: 'round', transition: 'stroke-dashoffset 0.5s ease' }} />
          </svg>
          <span className="font-outfit text-white font-bold" style={{ fontSize: '32px' }}>{completionRatio}%</span>
        </div>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{completedTodayCount} of {activeHabitsForStats.length} habits completed</p>
      </div>

      {/* 2. 7-Day Consistency Tracker (Right Col on Desktop) */}
      <div className="bento-card col-12 lg-col-8">
        <h3 className="flex items-center gap-2 font-bold text-white mb-6 text-sm uppercase">
          <CalendarDays size={16} color="var(--cyan)" /> 7-Day Matrix Backfiller
        </h3>
        {habits.length > 0 ? (
          <div className="flex flex-col gap-4">
            {habits.slice(0, 4).map((habit) => (
              <div key={habit._id} className="flex items-center justify-between" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '12px' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-secondary)', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{habit.title}</span>
                <div className="flex gap-2">
                  {past7Days.map((day) => {
                    const isCompleted = habit.completedDates?.includes(day.dateStr) || habit.lastCompletedDate === day.dateStr;
                    const isSkipped = habit.skippedDates?.includes(day.dateStr) || habit.lastSkippedDate === day.dateStr;
                    const isToday = day.dateStr === todayStr;
                    const isPast = day.dateStr < todayStr;
                    
                    const createdDateStr = new Date(habit.createdAt).toISOString().split('T')[0];
                    const isPreCreation = day.dateStr < createdDateStr;
                    const isFailed = isPast && !isCompleted && !isSkipped && !isPreCreation;
                    
                    let cellStyle = { background: 'rgba(0,0,0,0.2)', borderColor: 'var(--glass-border)', color: 'var(--text-muted)' };
                    if (isPreCreation) {
                      cellStyle = { background: 'rgba(255,255,255,0.01)', borderColor: 'transparent', color: 'rgba(255,255,255,0.1)' };
                    } else if (isCompleted) {
                      cellStyle = { background: 'rgba(16, 185, 129, 0.2)', borderColor: 'var(--emerald)', color: 'var(--emerald)', boxShadow: '0 4px 10px var(--emerald-glow)' };
                    } else if (isFailed) {
                      cellStyle = { background: 'rgba(244, 63, 94, 0.1)', borderColor: 'rgba(244, 63, 94, 0.3)', color: 'var(--rose)' };
                    } else if (isSkipped) {
                      cellStyle = { background: 'rgba(255,255,255,0.05)', borderColor: 'var(--text-muted)', color: 'var(--text-muted)', opacity: 0.5 };
                    } else if (isToday) {
                      cellStyle = { background: 'rgba(147, 51, 234, 0.1)', borderColor: 'rgba(147, 51, 234, 0.5)', color: 'var(--primary-light)' };
                    }

                    return (
                      <button
                        key={day.dateStr}
                        onClick={() => !isPast && !isPreCreation && handleToggle(habit._id, day.dateStr)}
                        style={{
                          width: '36px', height: '36px', borderRadius: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transition: '0.2s', border: '1px solid', cursor: (isPast || isPreCreation) ? 'default' : 'pointer',
                          ...cellStyle
                        }}
                      >
                        <span style={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase' }}>{day.dayName}</span>
                        <span style={{ fontSize: '12px', fontWeight: 'bold' }}>{day.dayNum}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', fontStyle: 'italic' }}>Add habits to unlock your tracking matrix.</p>
        )}
      </div>

      {/* 3. The Interactive Checklist */}
      <div className="bento-card col-12">
        <h3 className="flex items-center gap-2 font-bold text-white mb-6 text-sm uppercase">
          <Check size={16} color="var(--primary-light)" /> Active Checklist
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {habits.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px 0', background: 'var(--glass-bg)', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
              <AlertCircle size={40} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <h4 style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>No Daily Habits</h4>
            </div>
          ) : (
            habits.map((habit) => {
              const isCompletedToday = habit.completedDates?.includes(todayStr) || habit.lastCompletedDate === todayStr;
              const isSkippedToday = habit.skippedDates?.includes(todayStr) || habit.lastSkippedDate === todayStr;
              
              let cardStyle = { padding: '16px', flexDirection: 'row', alignItems: 'center', gap: '16px', borderLeft: '4px solid var(--primary)', background: 'var(--glass-bg)' };
              if (isCompletedToday) cardStyle = { ...cardStyle, borderLeft: '4px solid var(--emerald)', background: 'rgba(16, 185, 129, 0.05)' };
              if (isSkippedToday) cardStyle = { ...cardStyle, borderLeft: '4px solid var(--text-muted)', background: 'rgba(255,255,255,0.02)', opacity: 0.6 };

              return (
                <div key={habit._id} className="bento-card bento-card--interactive" style={cardStyle}>
                  
                  <div className={`squircle-checkbox ${isCompletedToday ? 'squircle-checkbox--checked' : ''}`} onClick={() => !isSkippedToday && handleToggle(habit._id, todayStr)} style={{ cursor: isSkippedToday ? 'not-allowed' : 'pointer' }}>
                    {isCompletedToday && <Check size={16} color="white" />}
                    {isSkippedToday && <X size={16} color="var(--text-muted)" />}
                  </div>
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h4 style={{ fontSize: '16px', fontWeight: 'bold', color: 'white', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textDecoration: isCompletedToday || isSkippedToday ? 'line-through' : 'none', opacity: isCompletedToday ? 0.5 : 1 }}>{habit.title}</h4>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="badge" style={{ background: 'rgba(147, 51, 234, 0.2)', color: 'var(--primary-light)' }}>{habit.category}</span>
                      {habit.streak > 0 && (
                        <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.2)', color: 'var(--amber)' }}>
                          <Flame size={12} fill="var(--amber)" /> {habit.streak} Days
                        </span>
                      )}
                      {isSkippedToday && <span className="badge" style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>Skipped</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button className="btn-icon" onClick={() => onSkipTask(habit._id, todayStr)} title={isSkippedToday ? "Unskip" : "Skip Today"} style={{ width: '32px', height: '32px', background: isSkippedToday ? 'var(--glass-bg)' : 'rgba(244, 63, 94, 0.1)', color: isSkippedToday ? 'var(--text-secondary)' : 'var(--rose)' }}>
                      <X size={16} />
                    </button>
                    <button className="btn-icon" onClick={() => onArchiveTask(habit._id)} title="Archive Habit" style={{ width: '32px', height: '32px' }}>
                      <Archive size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

    </div>
  );
};

export default DailyTasksView;
