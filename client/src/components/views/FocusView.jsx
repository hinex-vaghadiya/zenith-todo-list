import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, Timer } from 'lucide-react';
import { sounds } from '../../utils/sounds';

const FocusView = ({ tasks, onLogFocusTime }) => {
  const pendingTasks = tasks.filter(t => !t.completed);
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState('work');
  const [linkedTaskId, setLinkedTaskId] = useState('');

  const timerRef = useRef(null);
  const totalSeconds = mode === 'work' ? 25 * 60 : mode === 'short_break' ? 5 * 60 : 15 * 60;
  const currentSeconds = minutes * 60 + seconds;
  const progressPercent = ((totalSeconds - currentSeconds) / totalSeconds) * 100;

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        if (seconds > 0) setSeconds(seconds - 1);
        else if (minutes > 0) { setMinutes(minutes - 1); setSeconds(59); }
        else handleTimerComplete();
      }, 1000);
    } else clearInterval(timerRef.current);
    return () => clearInterval(timerRef.current);
  }, [isActive, minutes, seconds]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => { setIsActive(false); setMinutes(mode === 'work' ? 25 : mode === 'short_break' ? 5 : 15); setSeconds(0); };
  const changeMode = (newMode) => { setIsActive(false); setMode(newMode); setMinutes(newMode === 'work' ? 25 : newMode === 'short_break' ? 5 : 15); setSeconds(0); };

  const handleTimerComplete = () => {
    setIsActive(false);
    sounds.playLevelUp();
    if (mode === 'work') onLogFocusTime(linkedTaskId, 25);
    changeMode(mode === 'work' ? 'short_break' : 'work');
  };

  const embedUrl = "https://open.spotify.com/embed/playlist/7jjUY5RlXp35XzZgsFP7zo?utm_source=generator&theme=0";

  return (
    <div className="bento-grid">
      
      {/* 1. Header / Task Linker */}
      <div className="bento-card col-12">
        <h2 className="flex items-center gap-2 font-bold text-white font-outfit" style={{ fontSize: '20px', marginBottom: '16px' }}>
          <Timer size={24} color="var(--primary-light)" /> Focus Chamber
        </h2>
        <label className="form-label">Focus Objective</label>
        <select value={linkedTaskId} onChange={(e) => setLinkedTaskId(e.target.value)} className="form-input">
          <option value="">General Deep Focus session (unlinked)</option>
          {pendingTasks.map((t) => (
            <option key={t._id} value={t._id}>[{t.category}] {t.title}</option>
          ))}
        </select>
      </div>

      {/* 2. Pomodoro Clock */}
      <div className="bento-card col-12 lg-col-6 items-center justify-center" style={{ padding: '40px 20px' }}>
        <div className="flex gap-2" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--glass-border)', padding: '6px', borderRadius: '16px', marginBottom: '32px' }}>
          <button onClick={() => changeMode('work')} style={{ padding: '8px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 'bold', transition: '0.2s', ...(mode === 'work' ? { background: 'var(--primary)', color: 'white', boxShadow: '0 4px 15px var(--primary-glow)' } : { color: 'var(--text-secondary)' }) }}>Focus</button>
          <button onClick={() => changeMode('short_break')} style={{ padding: '8px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 'bold', transition: '0.2s', ...(mode === 'short_break' ? { background: 'var(--cyan)', color: 'white', boxShadow: '0 4px 15px var(--cyan-glow)' } : { color: 'var(--text-secondary)' }) }}>Short Break</button>
          <button onClick={() => changeMode('long_break')} style={{ padding: '8px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 'bold', transition: '0.2s', ...(mode === 'long_break' ? { background: 'var(--cyan)', color: 'white', boxShadow: '0 4px 15px var(--cyan-glow)' } : { color: 'var(--text-secondary)' }) }}>Long Break</button>
        </div>

        <div style={{ position: 'relative', width: '256px', height: '256px', borderRadius: '50%', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', marginBottom: '32px', boxShadow: '0 20px 40px rgba(147, 51, 234, 0.1)' }}>
          <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
            <circle cx="128" cy="128" r="120" style={{ stroke: 'var(--glass-border)', strokeWidth: 6, fill: 'transparent' }} />
            <circle cx="128" cy="128" r="120" style={{ stroke: 'var(--primary)', strokeWidth: 6, fill: 'transparent', strokeDasharray: 753.9, strokeDashoffset: 753.9 - (753.9 * progressPercent) / 100, strokeLinecap: 'round', transition: 'stroke-dashoffset 1s linear' }} />
          </svg>
          <div className="font-outfit text-white" style={{ fontSize: '72px', fontWeight: '800', letterSpacing: '-2px', lineHeight: '1' }}>{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</div>
          <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', marginTop: '8px' }}>{isActive ? 'In Progress' : 'Paused'}</span>
        </div>

        <div className="flex gap-4">
          <button onClick={toggleTimer} style={{ width: '64px', height: '64px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s', ...(isActive ? { background: 'rgba(244, 63, 94, 0.2)', border: '1px solid rgba(244, 63, 94, 0.3)', color: 'var(--rose)' } : { background: 'linear-gradient(135deg, var(--primary), var(--cyan))', color: 'white', boxShadow: '0 10px 20px var(--primary-glow)' }) }}>
            {isActive ? <Pause size={24} /> : <Play size={24} style={{ transform: 'translateX(2px)' }} />}
          </button>
          <button onClick={resetTimer} style={{ width: '64px', height: '64px', borderRadius: '16px', background: 'rgba(0,0,0,0.4)', border: '1px solid var(--glass-border)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s' }}>
            <RotateCcw size={24} />
          </button>
        </div>
      </div>

      {/* 3. Spotify Integration */}
      <div className="bento-card col-12 lg-col-6" style={{ display: 'flex', flexDirection: 'column' }}>
        <h3 className="flex items-center gap-2 font-bold text-white mb-6 text-sm uppercase">
          <Volume2 size={16} color="#1DB954" /> Focus Playlist
        </h3>
        
        <div style={{ flex: 1, minHeight: '450px', background: 'rgba(0,0,0,0.3)', borderRadius: '16px', border: '1px solid var(--glass-border)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <iframe 
            style={{ borderRadius: '16px' }} 
            src={embedUrl} 
            width="100%" 
            height="100%" 
            frameBorder="0" 
            allowFullScreen="" 
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
            loading="lazy"
          ></iframe>
        </div>
      </div>

    </div>
  );
};

export default FocusView;
