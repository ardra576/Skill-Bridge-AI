import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, X } from 'lucide-react';
import { storage } from '../utils/storage';

const SLUGS = {
  'SQL Fundamentals & Advanced Querying': 'sql-fundamentals-advanced-querying',
  'Statistical Thinking & Exploratory Data Analysis': 'statistical-thinking-exploratory-data-analysis',
  'Executive Communication & Stakeholder Persuasion': 'executive-communication-stakeholder-persuasion',
  'Scalable Distributed Systems & Concurrency in Python': 'scalable-distributed-systems-concurrency-python',
  'Python Fundamentals & Applied Practice': 'python-fundamentals-applied-practice',
  'Strategic Problem Deconstruction & Root Cause Analysis': 'strategic-problem-deconstruction-root-cause-analysis'
};

function formatElapsed(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  if (minutes) return `${minutes}m ${String(secs).padStart(2, '0')}s`;
  return `${secs}s`;
}

export default function StudyMaterialModal({ module, completed = false, onClose, onComplete }) {
  const [sessionSeconds, setSessionSeconds] = useState(() => storage.getLearningSeconds());

  useEffect(() => {
    const refreshTime = () => setSessionSeconds(storage.getLearningSeconds());
    refreshTime();
    window.addEventListener('skillbridge:data-updated', refreshTime);
    return () => window.removeEventListener('skillbridge:data-updated', refreshTime);
  }, []);

  if (!module) return null;
  const slug = SLUGS[module.title] || module.id;
  const hasBundledPdf = Boolean(SLUGS[module.title]);
  const pdfUrl = hasBundledPdf ? `/materials/${slug}.pdf` : null;

  const fallbackSections = [
    { title: `${module.skill || 'Core'} foundations`, body: `Build a clear foundation in ${module.skill || 'this subject'} by defining the core concepts, terminology, common workflows, and the problems this skill is designed to solve.` },
    { title: 'Applied practice', body: `Work through practical examples related to ${module.skill || 'the subject'}. Start with a simple case, state your assumptions, apply the method, inspect the result, and explain why the result is reasonable.` },
    { title: 'Key topics', body: (module.topics || []).join(' • ') || 'Core concepts • Applied reasoning • Review and validation' },
    { title: 'Study checklist', body: 'Explain each concept without notes; solve one new problem; identify one common mistake; and write down one real-world use case before marking this material as read.' }
  ];

  return (
    <div className="study-modal-backdrop" role="dialog" aria-modal="true" aria-label={`${module.title} study material`}>
      <div className="study-modal">
        <div className="study-modal-header">
          <div>
            <div className="badge badge-demo" style={{ marginBottom: '.45rem' }}>
              <BookOpen size={14} />
              <span>Study Material</span>
            </div>
            <h2>{module.title}</h2>
            <div className="study-meta">
              <span><Clock size={14} /> {module.estimatedTime}</span>
              <span>{module.difficulty}</span>
              <span className="study-live-time"><Clock size={14} /> {formatElapsed(sessionSeconds)} app time</span>
              {completed && <span className="study-complete"><CheckCircle2 size={14} /> Read & added to progress</span>}
            </div>
          </div>
          <button className="study-close" onClick={onClose} aria-label="Close study material"><X size={22} /></button>
        </div>

        <div className="study-pdf-wrap">
          {hasBundledPdf ? <iframe src={pdfUrl} title={`${module.title} PDF`} className="study-pdf" /> : null}
          <div className={hasBundledPdf ? 'study-material-fallback' : 'study-material-fallback study-material-fallback-visible'}>
            <h3>Study material</h3>
            {fallbackSections.map((section, index) => (
              <section key={index}>
                <h4>{section.title}</h4>
                <p>{section.body}</p>
              </section>
            ))}
          </div>
        </div>

        <div className="study-modal-footer">
          <div className="study-footer-note">
            <strong>Active SkillBridge time is tracked automatically.</strong>
            <span>Time is counted while the application is visible, and pauses when you leave or hide the browser tab. Marking material as read does not add estimated hours.</span>
          </div>
          <div className="study-actions">
            <button onClick={onClose} className="btn-secondary">Close</button>
            <button onClick={() => onComplete(module)} className="btn-primary" disabled={completed}>
              <CheckCircle2 size={17} />
              <span>{completed ? 'Already in Progress' : 'Mark as Read & Add to Progress'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
