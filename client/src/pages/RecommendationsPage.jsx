import React, { useState, useEffect } from 'react';
import { Compass, Sparkles, Clock, ArrowRight, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { storage } from '../utils/storage';
import { api } from '../services/api';
import { showToast } from '../components/Toast';
import StudyMaterialModal from '../components/StudyMaterialModal';

export default function RecommendationsPage() {
  const [competencies, setCompetencies] = useState(storage.getCompetencies());
  const [recommendations, setRecommendations] = useState([]);
  const [activeModule, setActiveModule] = useState(null);
  const [completedModules, setCompletedModules] = useState(storage.getLearningProgress());

  useEffect(() => {
    async function loadRecs() {
      const comps = storage.getCompetencies();
      setCompetencies(comps);
      const gaps = comps.filter(c => c.score < 60);

      const res = await api.getRecommendations(gaps);
      if (res && res.recommendations) {
        setRecommendations(res.recommendations);
      }
    }
    loadRecs();
  }, []);

  const handleStartModule = (rec) => {
    // Every pathway opens a real study resource. Known pathways use the bundled PDF;
    // dynamically created pathways also receive a populated in-app study guide instead
    // of ever opening a blank page or the application itself.
    setActiveModule({ ...rec, materialReady: true });
  };

  const handleCompleteModule = (rec) => {
    const before = storage.getLearningProgress();
    if (before.some(item => item.moduleId === rec.id)) {
      setActiveModule(null);
      return;
    }

    storage.markLearningComplete(rec);
    const list = storage.getCompetencies();
    const match = list.find(c => c.name.toLowerCase().includes(rec.skill.toLowerCase()) || rec.skill.toLowerCase().includes(c.name.toLowerCase()));

    if (match) {
      const updatedScore = Math.min(100, match.score + 12);
      storage.updateCompetency(match.id, updatedScore);
      setCompetencies(storage.getCompetencies());
      showToast(`Module completed. ${match.name} elevated to ${updatedScore}% and added to Progress.`, 'success');
    } else {
      showToast('Learning material completed and added to Progress.', 'success');
    }
    setCompletedModules(storage.getLearningProgress());
    setActiveModule(null);
  };

  const detectedGaps = competencies.filter(c => c.score < 60);

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <div className="badge badge-demo" style={{ marginBottom: '0.5rem' }}>
          <Compass size={14} color="#A78BFA" />
          <span>Intelligent Curriculum Prescription</span>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
          Personalized Learning Recommendations
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          Curated training programs algorithmically linked to your detected skill gaps and career objectives.
        </p>
      </div>

      {/* Target Gaps Alert Bar */}
      <div className="glass-card card-padding" style={{ marginBottom: '2.5rem', background: 'var(--surface-card-stronger)', borderLeft: '4px solid #8B5CF6' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h4 style={{ fontSize: '1.05rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
              Priority Remediation Focus Areas
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Identified from your diagnostic assessments across {competencies.length} competency dimensions.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {detectedGaps.map(g => (
              <span key={g.id} className="badge badge-gap" style={{ fontSize: '0.8rem' }}>
                {g.name}: {g.score}%
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2.5rem'
      }}>
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="glass-card card-padding"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div>
              <TopicImage skill={rec.skill} title={rec.title} />
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', margin: '0.9rem 0 0.55rem' }}>
                <span className="badge badge-demo">{rec.skill}</span>
                <span className="badge badge-moderate">{rec.difficulty}</span>
              </div>

              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                {rec.title}
              </h3>

              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1rem' }}>
                {rec.description}
              </p>

              <div style={{ background: 'rgba(139, 92, 246, 0.08)', padding: '0.7rem', borderRadius: 8, marginBottom: '1.1rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#C4B5FD', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                  Why this pathway
                </div>
                <div style={{ fontSize: '0.78rem', color: '#E9D5FF', lineHeight: 1.4 }}>
                  {rec.reason}
                </div>
              </div>

              {rec.topics && (
                <div style={{ marginBottom: '1.1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem', fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                    <ImageIcon size={12} /> Key topics
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {rec.topics.slice(0, 3).map((t, idx) => (
                      <span key={idx} style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '0.2rem 0.5rem', borderRadius: 6, fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <Clock size={14} />
                <span>{rec.estimatedTime}</span>
              </div>

              <button
                onClick={() => handleStartModule(rec)}
                className="btn-primary"
                style={{ padding: '0.5rem 1.15rem', fontSize: '0.85rem' }}
              >
                <span>Launch Pathway</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {activeModule && (
        <StudyMaterialModal
          module={activeModule}
          completed={completedModules.some(item => item.moduleId === activeModule.id)}
          onClose={() => setActiveModule(null)}
          onComplete={handleCompleteModule}
        />
      )}
    </div>
  );
}


function TopicImage({ skill = '', title = '' }) {
  const key = `${skill} ${title}`.toLowerCase();
  const image = key.includes('sql') || key.includes('database')
    ? 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=1000&q=80'
    : key.includes('python') || key.includes('program')
      ? 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1000&q=80'
      : key.includes('statistic') || key.includes('data')
        ? 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80'
        : key.includes('ai') || key.includes('machine')
          ? 'https://images.unsplash.com/photo-1555255707-c07966088b7b?auto=format&fit=crop&w=1000&q=80'
          : 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=80';

  return (
    <div style={{ position: 'relative', height: 150, borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(255,255,255,.08)' }}>
      <img src={image} alt={`${skill} learning topic`} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onError={e => { e.currentTarget.style.display = 'none'; }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(7,11,20,.05), rgba(7,11,20,.88))' }} />
      <div style={{ position: 'absolute', left: 14, right: 14, bottom: 12, color: '#fff', fontSize: '.82rem', fontWeight: 700 }}>{skill} learning pathway</div>
    </div>
  );
}
