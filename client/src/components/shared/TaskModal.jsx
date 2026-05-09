import React, { useState, useEffect } from 'react';
import { Mic, X, Plus, Trash2, Calendar, CheckSquare, Sparkles } from 'lucide-react';

const TaskModal = ({ isOpen, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('one-time');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('General');
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('');
  const [description, setDescription] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(''); setType('one-time'); setPriority('Medium'); setCategory('General');
      setDescription(''); setSubtasks([]); setNewSubtask(''); setVoiceFeedback('');
      const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
      setExpectedCompletionDate(tomorrow.toISOString().split('T')[0]);
    }
  }, [isOpen]);

  const handleAddSubtask = () => { if (newSubtask.trim()) { setSubtasks([...subtasks, { title: newSubtask.trim(), completed: false }]); setNewSubtask(''); } };
  const handleDeleteSubtask = (idx) => setSubtasks(subtasks.filter((_, i) => i !== idx));

  const startSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert('Speech recognition not supported.'); return; }
    const recognition = new SpeechRecognition();
    recognition.onstart = () => { setIsListening(true); setVoiceFeedback('Listening... Speak your task details.'); };
    recognition.onerror = () => { setVoiceFeedback('Voice capture error.'); setIsListening(false); };
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setVoiceFeedback(`Captured: "${transcript}"`);
      parseVoiceCommand(transcript);
    };
    recognition.start();
  };

  const parseVoiceCommand = (text) => {
    let parsedText = text.toLowerCase();
    let taskType = 'one-time';
    if (parsedText.includes('daily') || parsedText.includes('habit')) { taskType = 'daily'; parsedText = parsedText.replace(/daily|habit|routine/g, ''); }
    setType(taskType);

    let taskPriority = 'Medium';
    if (parsedText.includes('high')) { taskPriority = 'High'; parsedText = parsedText.replace(/high priority|high/g, ''); }
    else if (parsedText.includes('low')) { taskPriority = 'Low'; parsedText = parsedText.replace(/low priority|low/g, ''); }
    setPriority(taskPriority);

    let taskCategory = 'General';
    const categories = ['work', 'study', 'health', 'fitness', 'learning', 'personal', 'finance'];
    for (const cat of categories) {
      if (parsedText.includes(cat)) { taskCategory = cat.charAt(0).toUpperCase() + cat.slice(1); parsedText = parsedText.replace(new RegExp(cat, 'g'), ''); break; }
    }
    setCategory(taskCategory);

    if (taskType === 'one-time') {
      const today = new Date();
      if (parsedText.includes('tomorrow')) { today.setDate(today.getDate() + 1); setExpectedCompletionDate(today.toISOString().split('T')[0]); parsedText = parsedText.replace('tomorrow', ''); }
    }

    let cleanedTitle = parsedText.replace(/priority/g, '').replace(/\s+/g, ' ').trim();
    if (cleanedTitle) setTitle(cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ title: title.trim(), description: description.trim(), type, priority, category, expectedCompletionDate: type === 'one-time' ? expectedCompletionDate : null, subtasks });
    onClose();
  };

  return (
    <div className={`modal-backdrop ${isOpen ? 'modal-backdrop--active' : ''}`} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        
        <div className="flex justify-between items-center mb-6">
          <h2 className="flex items-center gap-2 font-bold text-white font-outfit" style={{ fontSize: '20px' }}>
            <Sparkles size={24} color="var(--primary-light)" /> Create New Task
          </h2>
          <button className="btn-icon" onClick={onClose} style={{ width: '40px', height: '40px' }}>
            <X size={20} />
          </button>
        </div>

        {/* Voice Dictation */}
        <div style={{ marginBottom: '24px', padding: '16px', borderRadius: '16px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="flex justify-between items-center w-full gap-4">
            <div style={{ flex: 1 }}>
              <h4 style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>A.I. Voice Parsing</h4>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Say: "Do reports tomorrow high priority work"</p>
            </div>
            <button type="button" onClick={startSpeechRecognition} style={{ width: '56px', height: '56px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s', ...(isListening ? { background: 'var(--rose)', color: 'white', boxShadow: '0 4px 15px var(--rose-glow)' } : { background: 'rgba(147, 51, 234, 0.2)', color: 'var(--primary-light)', border: '1px solid rgba(147, 51, 234, 0.3)' }) }}>
              <Mic size={24} />
            </button>
          </div>
          {voiceFeedback && <div style={{ fontSize: '12px', color: 'var(--primary-light)', background: 'rgba(147, 51, 234, 0.1)', padding: '8px 12px', borderRadius: '12px', width: '100%', marginTop: '12px', fontWeight: '600', textAlign: 'center' }}>{voiceFeedback}</div>}
        </div>

        <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
          <div>
            <label className="form-label">Task Title</label>
            <input type="text" required placeholder="What needs to be accomplished?" value={title} onChange={(e) => setTitle(e.target.value)} className="form-input" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label className="form-label">Task Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="form-input"><option value="one-time">One-Time Journey</option><option value="daily">Daily Habit</option></select>
            </div>
            <div>
              <label className="form-label">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="form-input"><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option></select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label className="form-label">Category</label>
              <input type="text" placeholder="e.g. Work, Health" value={category} onChange={(e) => setCategory(e.target.value)} className="form-input" />
            </div>
            {type === 'one-time' && (
              <div>
                <label className="form-label">Expected Date</label>
                <input type="date" value={expectedCompletionDate} onChange={(e) => setExpectedCompletionDate(e.target.value)} className="form-input" />
              </div>
            )}
          </div>

          <div>
            <label className="form-label">Description</label>
            <textarea placeholder="Add contextual details..." value={description} onChange={(e) => setDescription(e.target.value)} className="form-input" style={{ height: '80px', resize: 'none' }} />
          </div>

          {type === 'one-time' && (
            <div style={{ padding: '16px', borderRadius: '16px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label className="form-label">Nested Checklist</label>
              <div className="flex gap-2">
                <input type="text" placeholder="e.g. Draft reports" value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} className="form-input" style={{ padding: '10px 16px', fontSize: '14px' }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSubtask(); } }} />
                <button type="button" onClick={handleAddSubtask} style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(147, 51, 234, 0.2)', color: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={20} /></button>
              </div>
              {subtasks.length > 0 && (
                <div className="flex flex-col gap-2 mt-2" style={{ maxHeight: '128px', overflowY: 'auto' }}>
                  {subtasks.map((sub, idx) => (
                    <div key={idx} className="flex justify-between items-center" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--glass-border)', padding: '8px 12px', borderRadius: '12px' }}>
                      <span className="flex items-center gap-2" style={{ fontSize: '14px', color: 'var(--text-secondary)' }}><CheckSquare size={16} color="var(--primary-light)" /> {sub.title}</span>
                      <button type="button" onClick={() => handleDeleteSubtask(idx)} style={{ color: 'rgba(244, 63, 94, 0.6)', padding: '4px' }}><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <button type="submit" className="btn-primary" style={{ marginTop: '16px', fontSize: '16px', padding: '16px' }}>Save Task & Begin</button>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
