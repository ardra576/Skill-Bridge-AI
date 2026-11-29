import React, { useState } from 'react';
import { Settings, Trash2, Bell, Moon, Sun, RefreshCw, MessageSquareHeart, Star, CheckCircle2 } from 'lucide-react';
import { storage } from '../utils/storage';
import { showToast } from '../components/Toast';

export default function SettingsPage() {
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [quizReminders, setQuizReminders] = useState(true);
  const [lightTheme, setLightTheme] = useState(document.body.classList.contains('light-theme'));
  const [rating, setRating] = useState(0);
  const [feedbackType, setFeedbackType] = useState('General');
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleToggleTheme = () => {
    if (lightTheme) {
      document.body.classList.remove('light-theme');
      setLightTheme(false);
      showToast('Switched to Dark Deep Navy theme', 'info');
    } else {
      document.body.classList.add('light-theme');
      setLightTheme(true);
      showToast('Switched to Light theme', 'info');
    }
  };

  const handleSubmitFeedback = (e) => {
    e.preventDefault();
    if (!rating || !feedback.trim()) {
      showToast('Please add a rating and some feedback.', 'error');
      return;
    }

    const existing = JSON.parse(localStorage.getItem('skillbridge_feedback') || '[]');
    existing.push({ rating, type: feedbackType, message: feedback.trim(), createdAt: new Date().toISOString() });
    localStorage.setItem('skillbridge_feedback', JSON.stringify(existing));
    setSubmitted(true);
    setFeedback('');
    setRating(0);
    showToast('Thank you! Your SkillBridge feedback was saved.', 'success');
  };

  const handleResetDemoData = () => {
    const confirmReset = window.confirm('Are you sure you want to reset all data? This will restore the default learning baseline.');
    if (!confirmReset) return;
    const ok = storage.resetAllData();
    if (ok) {
      showToast('All demonstration data has been reset to baseline!', 'success');
      setTimeout(() => window.location.reload(), 600);
    } else showToast('Failed to reset demo data', 'error');
  };

  return (
    <div className="page-container" style={{ maxWidth: 850 }}>
      <div style={{ marginBottom: '2rem' }}>
        <div className="badge badge-demo" style={{ marginBottom: '.5rem' }}><Settings size={14} color="#A78BFA" /><span>Platform Settings</span></div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-.02em' }}>Preferences & System Settings</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '.95rem' }}>Configure your appearance, notifications, AI experience, and share feedback with the SkillBridge team.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="glass-card card-padding">
          <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '.5rem', marginBottom: '1.25rem' }}>{lightTheme ? <Sun size={20} color="#F59E0B" /> : <Moon size={20} color="#8B5CF6" />}<span>Appearance & Theme</span></h3>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '.75rem 0' }}>
            <div><div style={{ fontWeight: 600, color: 'var(--text-main)' }}>Display Color Mode</div><div style={{ fontSize: '.82rem', color: 'var(--text-secondary)' }}>{lightTheme ? 'Light Slate Mode active' : 'Default Deep Navy Dark Theme active'}</div></div>
            <button onClick={handleToggleTheme} className="btn-secondary" style={{ padding: '.5rem 1.15rem' }}>{lightTheme ? 'Switch to Dark Mode' : 'Switch to Light Mode'}</button>
          </div>
        </div>

        <div className="glass-card card-padding">
          <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '.5rem', marginBottom: '1.25rem' }}><Bell size={20} color="#3B82F6" /><span>Notification Preferences</span></h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <SettingToggle title="Reassessment Reminders" description="Notify when a competency score is due for bi-weekly verification" value={quizReminders} onChange={setQuizReminders} />
            <SettingToggle title="AI Learning Recommendations Digest" description="Receive periodic recommendations for newly detected skill gaps" value={emailAlerts} onChange={setEmailAlerts} border />
          </div>
        </div>

        <div className="glass-card card-padding" style={{ border: '1px solid rgba(139,92,246,.35)', background: 'linear-gradient(145deg, rgba(139,92,246,.08), rgba(15,23,42,.65))' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '.85rem', marginBottom: '1.25rem' }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(139,92,246,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#C4B5FD' }}><MessageSquareHeart size={21} /></div>
            <div><h3 style={{ fontSize: '1.15rem', margin: 0 }}>Feedback & Suggestions</h3><p style={{ margin: '.35rem 0 0', fontSize: '.84rem', color: 'var(--text-secondary)' }}>Help us improve SkillBridge AI. Tell us what worked, what was confusing, or what you want next.</p></div>
          </div>

          {submitted ? (
            <div style={{ padding: '1.2rem', borderRadius: 12, background: 'rgba(16,185,129,.1)', border: '1px solid rgba(16,185,129,.25)', display: 'flex', alignItems: 'center', gap: '.75rem' }}>
              <CheckCircle2 size={22} color="#34D399" /><div><div style={{ fontWeight: 700 }}>Feedback received</div><div style={{ fontSize: '.82rem', color: 'var(--text-secondary)' }}>Thanks for helping us make the product more user friendly.</div></div>
              <button className="btn-secondary" style={{ marginLeft: 'auto', padding: '.45rem .8rem' }} onClick={() => setSubmitted(false)}>Send More</button>
            </div>
          ) : (
            <form onSubmit={handleSubmitFeedback}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ flex: 1, minWidth: 220 }}><label className="form-label">Feedback type</label><select className="form-input" value={feedbackType} onChange={e => setFeedbackType(e.target.value)}><option>General</option><option>AI Chat / Voice</option><option>Learning Recommendations</option><option>UI / Design</option><option>Bug Report</option><option>Feature Request</option></select></div>
                <div style={{ flex: 1, minWidth: 220 }}><label className="form-label">How would you rate SkillBridge?</label><div style={{ display: 'flex', gap: '.35rem', padding: '.45rem 0' }}>{[1,2,3,4,5].map(n => <button type="button" key={n} aria-label={`${n} stars`} onClick={() => setRating(n)} style={{ border: 0, background: 'transparent', padding: '.2rem', color: n <= rating ? '#FBBF24' : 'var(--text-muted)', cursor: 'pointer' }}><Star size={24} fill={n <= rating ? 'currentColor' : 'none'} /></button>)}</div></div>
              </div>
              <label className="form-label">Your feedback</label>
              <textarea className="form-textarea" rows={5} value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="What should we improve? For example: add more topic images, make the AI voice easier to use, or improve the learning cards…" required />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '.85rem' }}><button type="submit" className="btn-primary"><MessageSquareHeart size={16} />Send Feedback</button></div>
            </form>
          )}
        </div>

        <div className="glass-card card-padding" style={{ border: '1px solid rgba(239,68,68,.3)' }}>
          <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '.5rem', marginBottom: '1rem', color: '#F87171' }}><Trash2 size={20} color="#EF4444" /><span>Learning Data Reset</span></h3>
          <p style={{ fontSize: '.88rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.5 }}>Reset all learner metrics, quiz results, uploaded sample materials, and competency vectors back to the default SkillBridge learning dataset.</p>
          <button onClick={handleResetDemoData} style={{ display: 'inline-flex', alignItems: 'center', gap: '.5rem', padding: '.7rem 1.4rem', borderRadius: 'var(--radius-md)', background: 'rgba(239,68,68,.15)', border: '1px solid rgba(239,68,68,.4)', color: '#F87171', fontWeight: 600, fontSize: '.9rem', cursor: 'pointer' }}><RefreshCw size={16} /><span>Clear Demo Data & Reset Application</span></button>
        </div>
      </div>
    </div>
  );
}

function SettingToggle({ title, description, value, onChange, border = false }) {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderTop: border ? '1px solid var(--border-subtle)' : 0, paddingTop: border ? '1rem' : 0 }}>
    <div><div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{title}</div><div style={{ fontSize: '.82rem', color: 'var(--text-secondary)' }}>{description}</div></div>
    <input type="checkbox" checked={value} onChange={e => { onChange(e.target.checked); showToast(`${title} ${e.target.checked ? 'enabled' : 'disabled'}`, 'info'); }} style={{ width: 18, height: 18, accentColor: '#8B5CF6', cursor: 'pointer' }} />
  </div>;
}
