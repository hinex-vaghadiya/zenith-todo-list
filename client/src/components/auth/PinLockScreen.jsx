import React, { useState, useEffect } from 'react';
import { Lock, Unlock, ShieldAlert, Zap, Delete } from 'lucide-react';
import { api } from '../../utils/api';

const PinLockScreen = ({ onUnlock }) => {
  const [pin, setPin] = useState('');
  const [isSetup, setIsSetup] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await api.auth.checkStatus();
        setIsSetup(res.setupNeeded);
      } catch (err) {
        console.error("Status check failed", err);
      } finally {
        setLoading(false);
      }
    };
    checkStatus();
  }, []);

  const handleKeyPress = (num) => {
    if (pin.length < 6) {
      setPin(prev => prev + num);
      setError('');
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleSubmit = async () => {
    if (pin.length < 4) {
      setError('PIN must be at least 4 digits');
      return;
    }

    try {
      if (isSetup) {
        const res = await api.auth.setup(pin);
        localStorage.setItem('zenith_token', res.token);
        onUnlock(res.user);
      } else {
        const res = await api.auth.login(pin);
        localStorage.setItem('zenith_token', res.token);
        onUnlock(res.user);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
      setPin('');
    }
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)' }}>
        <Zap size={32} color="var(--cyan)" style={{ animation: 'pulse 1s infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)', padding: '20px' }}>
      <div className="aurora-bg">
        <div className="aurora-orb orb-1"></div>
        <div className="aurora-orb orb-2"></div>
        <div className="aurora-orb orb-3"></div>
      </div>

      <div style={{ background: 'var(--glass-bg)', padding: '40px 30px', borderRadius: '32px', border: '1px solid var(--glass-border)', backdropFilter: 'blur(30px)', width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        
        <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'linear-gradient(135deg, var(--primary), var(--cyan))', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px', boxShadow: '0 10px 30px var(--primary-glow)' }}>
          {isSetup ? <Unlock size={32} color="white" /> : <Lock size={32} color="white" />}
        </div>

        <h1 className="font-outfit" style={{ fontSize: '24px', fontWeight: '800', color: 'white', marginBottom: '8px' }}>
          {isSetup ? 'System Setup' : 'Zenith Access'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '32px', textAlign: 'center' }}>
          {isSetup ? 'Create a master PIN code for your tracker.' : 'Enter your master PIN to unlock your dashboard.'}
        </p>

        <div style={{ display: 'flex', gap: '16px', marginBottom: '40px' }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} style={{ width: '16px', height: '16px', borderRadius: '50%', background: i < pin.length ? 'var(--cyan)' : 'var(--glass-border)', boxShadow: i < pin.length ? '0 0 10px var(--cyan-glow)' : 'none', transition: '0.2s' }} />
          ))}
        </div>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--rose)', fontSize: '14px', marginBottom: '24px', background: 'rgba(244, 63, 94, 0.1)', padding: '10px 16px', borderRadius: '12px', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
            <ShieldAlert size={16} /> {error}
          </div>
        )}

        <div className="pin-pad">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button key={num} className="pin-btn" onClick={() => handleKeyPress(num.toString())}>{num}</button>
          ))}
          <button className="pin-btn" style={{ background: 'transparent', border: 'none', boxShadow: 'none' }} onClick={handleDelete}>
            <Delete size={24} />
          </button>
          <button className="pin-btn" onClick={() => handleKeyPress('0')}>0</button>
          <button className="pin-btn" style={{ background: 'var(--primary)', color: 'white' }} onClick={handleSubmit}>
            OK
          </button>
        </div>

      </div>
    </div>
  );
};

export default PinLockScreen;
