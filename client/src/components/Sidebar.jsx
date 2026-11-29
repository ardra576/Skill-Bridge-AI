import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCheck,
  ClipboardCheck,
  PieChart,
  FolderArchive,
  BrainCircuit,
  Compass,
  TrendingUp,
  Settings,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { storage } from '../utils/storage';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/assessment', label: 'Assessments', icon: ClipboardCheck },
  { path: '/skill-gaps', label: 'Skill Gaps', icon: PieChart },
  { path: '/learning-hub', label: 'Learning Hub', icon: FolderArchive },
  { path: '/quiz-generator', label: 'Quiz Generator', icon: BrainCircuit, highlight: true },
  { path: '/recommendations', label: 'Recommendations', icon: Compass },
  { path: '/progress', label: 'Progress', icon: TrendingUp },
  { path: '/settings', label: 'Settings', icon: Settings },
  { path: '/profile', label: 'My Profile', icon: UserCheck },
];

export default function Sidebar({ isOpen, onClose }) {
  const [profile, setProfile] = useState(storage.getProfile() || {});

  useEffect(() => {
    const refreshProfile = () => setProfile(storage.getProfile() || {});
    window.addEventListener('skillbridge:data-updated', refreshProfile);
    refreshProfile();
    return () => window.removeEventListener('skillbridge:data-updated', refreshProfile);
  }, []);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 40
          }}
          className="sidebar-backdrop"
        />
      )}

      <aside
        className={`app-sidebar ${isOpen ? 'open' : ''}`}
        style={{
          width: 260,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          transition: 'transform 0.3s ease',
          zIndex: 45
        }}
      >
        {/* Sidebar Brand Header */}
        <div style={{ padding: '1.5rem 1.25rem', borderBottom: '1px solid var(--border-subtle)' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'var(--grad-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-glow)'
            }}>
              <Sparkles size={20} color="#FFFFFF" />
            </div>
            <div>
              <div style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.15rem',
                fontWeight: 800,
                color: 'var(--text-main)',
                letterSpacing: '-0.02em'
              }}>
                SkillBridge AI
              </div>
              <div style={{ fontSize: '0.7rem', color: '#A78BFA', fontWeight: 600 }}>
                SKILLBRIDGE AI
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation links */}
        <nav style={{ flex: 1, padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''} ${item.highlight ? 'highlight' : ''}`}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  color: isActive ? 'var(--text-main)' : 'var(--text-secondary)',
                  background: isActive
                    ? 'linear-gradient(90deg, rgba(139, 92, 246, 0.25) 0%, rgba(99, 102, 241, 0.1) 100%)'
                    : 'transparent',
                  borderLeft: isActive ? '3px solid #8B5CF6' : '3px solid transparent',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: '0.9rem',
                  transition: 'all 0.2s ease',
                  textDecoration: 'none'
                })}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Icon size={18} color={item.highlight ? '#A78BFA' : undefined} />
                  <span>{item.label}</span>
                </div>
                {item.highlight && (
                  <span style={{
                    fontSize: '0.65rem',
                    background: 'var(--grad-primary)',
                    color: 'var(--text-main)',
                    padding: '2px 6px',
                    borderRadius: 6,
                    fontWeight: 700
                  }}>
                    AI
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Learner profile summary */}
        <Link
          to="/profile"
          onClick={onClose}
          className="sidebar-profile-summary"
          style={{
            display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '0 0.75rem 1rem',
            padding: '0.8rem', borderRadius: 'var(--radius-md)', textDecoration: 'none',
            color: 'var(--text-main)', border: '1px solid var(--border-subtle)', background: 'var(--bg-card)'
          }}
        >
          <div style={{ width: 42, height: 42, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--grad-primary)', color: '#fff', fontWeight: 800 }}>
            {profile.avatarUrl?.startsWith('data:image') ? (
              <img src={profile.avatarUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : profile.avatarUrl?.startsWith('avatar:') ? (
              <span style={{ fontSize: '1.25rem' }}>{profile.avatarUrl.replace('avatar:', '')}</span>
            ) : (
              <span>{(profile.name || 'U').charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {profile.name || 'Your Profile'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {profile.role || 'Choose your track'}
            </div>
          </div>
        </Link>

      </aside>

      <style>{`
        @media (max-width: 1024px) {
          .app-sidebar {
            position: absolute;
            top: 0;
            left: 0;
            height: auto;
            min-height: 100vh;
            max-height: none;
            transform: translateX(-100%);
          }
          .app-sidebar.open {
            transform: translateX(0);
          }
        }
        .sidebar-link:hover {
          background: rgba(255, 255, 255, 0.05) !important;
          color: #FFFFFF !important;
        }
      `}</style>
    </>
  );
}
