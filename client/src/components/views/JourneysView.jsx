import React, { useState } from 'react';
import { Calendar, Check, AlertCircle, Clock, Trash2, ChevronDown, ChevronUp, Archive, Milestone, Filter } from 'lucide-react';
import { sounds } from '../../utils/sounds';

const JourneysView = ({ tasks, onToggleTask, onArchiveTask }) => {
  const journeys = tasks.filter(t => t.type === 'one-time');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterStatus, setFilterStatus] = useState('Pending');
  const [expandedTask, setExpandedTask] = useState(null);

  const handleToggle = (id) => { sounds.playPling(); onToggleTask(id); };
  const handleExpand = (id) => { setExpandedTask(expandedTask === id ? null : id); };

  const getDeadlineMetrics = (expectedDateStr, completed) => {
    if (completed || !expectedDateStr) return null;
    const expected = new Date(expectedDateStr); const today = new Date();
    expected.setHours(0,0,0,0); today.setHours(0,0,0,0);
    const diffDays = Math.round((expected.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { text: `Overdue by ${Math.abs(diffDays)}d`, color: 'var(--rose)' };
    else if (diffDays === 0) return { text: 'Due Today!', color: 'var(--amber)' };
    else return { text: `${diffDays} days left`, color: 'var(--cyan)' };
  };

  const renderCompletionDelay = (task) => {
    if (!task.completed || task.delayInDays === null) return null;
    const delay = task.delayInDays;
    if (delay < 0) return <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.2)', color: 'var(--emerald)' }}>✓ {Math.abs(delay)}d early</span>;
    else if (delay === 0) return <span className="badge" style={{ background: 'rgba(6, 182, 212, 0.2)', color: 'var(--cyan)' }}>✓ On Target</span>;
    else return <span className="badge" style={{ background: 'rgba(244, 63, 94, 0.2)', color: 'var(--rose)' }}>⚠ {delay}d late</span>;
  };

  const filteredJourneys = journeys.filter(task => {
    if (filterPriority !== 'All' && task.priority !== filterPriority) return false;
    const today = new Date(); today.setHours(0,0,0,0);
    const expected = task.expectedCompletionDate ? new Date(task.expectedCompletionDate) : null;
    if (expected) expected.setHours(0,0,0,0);
    const isOverdue = expected && expected < today && !task.completed;
    
    if (filterStatus === 'Pending') return !task.completed && !isOverdue;
    else if (filterStatus === 'Completed') return task.completed;
    else if (filterStatus === 'Overdue') return isOverdue;
    return true;
  });

  return (
    <div className="bento-grid">
      
      {/* 1. Header & Filters */}
      <div className="bento-card col-12" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '24px' }}>
        <div>
          <h2 className="flex items-center gap-2 font-bold text-white font-outfit" style={{ fontSize: '20px', marginBottom: '4px' }}>
            <Milestone size={24} color="var(--cyan)" /> Long-Term Journeys
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Manage deep objectives and monitor deadlines.</p>
        </div>

        <div className="flex" style={{ flexWrap: 'wrap', alignItems: 'center', gap: '16px' }}>
          <div className="flex items-center gap-2" style={{ background: 'rgba(0,0,0,0.2)', padding: '6px', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
            <Filter size={16} color="var(--text-muted)" style={{ margin: '0 8px' }} />
            {['Pending', 'Completed', 'Overdue'].map((status) => (
              <button
                key={status} onClick={() => setFilterStatus(status)}
                style={{
                  padding: '6px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', transition: '0.2s',
                  ...(filterStatus === status ? { background: 'var(--cyan)', color: 'var(--bg-dark)', boxShadow: '0 4px 10px var(--cyan-glow)' } : { color: 'var(--text-secondary)' })
                }}
              >
                {status}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-1" style={{ background: 'rgba(0,0,0,0.2)', padding: '6px', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
            {['All', 'High', 'Medium', 'Low'].map((prio) => (
              <button
                key={prio} onClick={() => setFilterPriority(prio)}
                style={{
                  padding: '6px 12px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', transition: '0.2s',
                  ...(filterPriority === prio ? { background: 'var(--primary)', color: 'white' } : { color: 'var(--text-secondary)' })
                }}
              >
                {prio}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Tasks Grid */}
      <div className="col-12" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '16px' }}>
        {filteredJourneys.length === 0 ? (
          <div className="bento-card flex-col items-center justify-center" style={{ gridColumn: '1 / -1', padding: '64px 0', textAlign: 'center' }}>
            <AlertCircle size={48} color="var(--text-muted)" style={{ marginBottom: '16px' }} />
            <h4 style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>No journeys active</h4>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '8px' }}>Adjust your filters or add a new journey!</p>
          </div>
        ) : (
          filteredJourneys.map((task) => {
            const deadline = getDeadlineMetrics(task.expectedCompletionDate, task.completed);
            const hasSubtasks = task.subtasks && task.subtasks.length > 0;
            const subCount = hasSubtasks ? task.subtasks.filter(s => s.completed).length : 0;
            
            return (
              <div key={task._id} className="bento-card bento-card--interactive" style={{ padding: '20px', borderLeft: `4px solid ${task.completed ? 'var(--emerald)' : 'var(--cyan)'}`, opacity: task.completed ? 0.9 : 1 }}>
                <div className="flex" style={{ alignItems: 'flex-start', gap: '16px' }}>
                  <div className={`squircle-checkbox ${task.completed ? 'squircle-checkbox--checked' : ''}`} onClick={() => handleToggle(task._id)} style={{ marginTop: '4px' }}>
                    {task.completed && <Check size={16} color="white" />}
                  </div>

                  <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => handleExpand(task._id)}>
                    <h4 style={{ fontSize: '16px', fontWeight: 'bold', color: 'white', marginBottom: '8px', textDecoration: task.completed ? 'line-through' : 'none', color: task.completed ? 'var(--text-secondary)' : 'white' }}>{task.title}</h4>
                    <div className="flex" style={{ flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <span className="badge" style={{ background: 'rgba(6, 182, 212, 0.2)', color: 'var(--cyan)' }}>{task.category}</span>
                      <span className="badge" style={{ background: task.priority === 'High' ? 'rgba(244, 63, 94, 0.2)' : task.priority === 'Medium' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)', color: task.priority === 'High' ? 'var(--rose)' : task.priority === 'Medium' ? 'var(--amber)' : 'var(--emerald)' }}>{task.priority}</span>
                      {deadline && <span className="flex items-center gap-1" style={{ fontSize: '11px', fontWeight: 'bold', marginLeft: '4px', color: deadline.color }}><Clock size={12} /> {deadline.text}</span>}
                      {task.completed && renderCompletionDelay(task)}
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <button className="btn-icon" onClick={() => handleExpand(task._id)} style={{ width: '32px', height: '32px' }}>
                      {expandedTask === task._id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    {hasSubtasks && <span className="badge" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--glass-border)', color: 'var(--text-secondary)' }}>{subCount}/{task.subtasks.length}</span>}
                  </div>
                </div>

                {expandedTask === task._id && (
                  <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {task.description && <p style={{ fontSize: '14px', color: 'var(--text-secondary)', background: 'rgba(0,0,0,0.2)', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>{task.description}</p>}
                    
                    {hasSubtasks && (
                      <div className="flex flex-col gap-2">
                        <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Subtasks</span>
                        {task.subtasks.map((sub, idx) => (
                          <div key={idx} className="flex items-center gap-2" style={{ padding: '8px', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'} onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'} onClick={() => {
                            const updated = [...task.subtasks]; updated[idx].completed = !updated[idx].completed;
                            onToggleTask(task._id, null, updated);
                          }}>
                            <div style={{ width: '20px', height: '20px', borderRadius: '4px', border: '1px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s', ...(sub.completed ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: 'white' } : { borderColor: 'var(--text-muted)', background: 'rgba(0,0,0,0.4)' }) }}>
                              {sub.completed && <Check size={12} />}
                            </div>
                            <span style={{ fontSize: '14px', color: sub.completed ? 'var(--text-muted)' : 'var(--text-secondary)', textDecoration: sub.completed ? 'line-through' : 'none' }}>{sub.title}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center" style={{ marginTop: '8px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Est. {new Date(task.createdAt).toLocaleDateString()}</span>
                      <button className="btn-secondary flex items-center gap-2" onClick={() => onArchiveTask(task._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                        <Archive size={14} /> Archive
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};

export default JourneysView;
