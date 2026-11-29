/**
 * SkillBridge AI - Persistent learner state
 * Assessment results, quiz results and completed learning modules are stored
 * in localStorage so the dashboard, Skill Gap and Progress pages stay in sync.
 */

import {
  INITIAL_PROFILE,
  INITIAL_COMPETENCIES,
  INITIAL_STATS,
  INITIAL_MATERIALS,
  INITIAL_QUIZ_HISTORY,
  INITIAL_ACHIEVEMENTS
} from '../data/initialState.js';

const KEYS = {
  PROFILE: 'sb_profile',
  COMPETENCIES: 'sb_competencies',
  STATS: 'sb_stats',
  MATERIALS: 'sb_materials',
  QUIZ_HISTORY: 'sb_quiz_history',
  ACHIEVEMENTS: 'sb_achievements',
  LEARNING_PROGRESS: 'sb_learning_progress',
  LEARNING_SECONDS: 'sb_learning_seconds'
};

function safeGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const value = typeof structuredClone === 'function' ? structuredClone(fallback) : fallback;
      localStorage.setItem(key, JSON.stringify(value));
      return value;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.warn(`Error accessing localStorage key "${key}":`, e);
    return fallback;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent('skillbridge:data-updated', { detail: { key } }));
  } catch (e) {
    console.error(`Error saving to localStorage key "${key}":`, e);
  }
}

const normalize = (value = '') => String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const storage = {
  getProfile() { return safeGet(KEYS.PROFILE, INITIAL_PROFILE); },
  saveProfile(profile) { safeSet(KEYS.PROFILE, profile); return profile; },

  getCompetencies() { return safeGet(KEYS.COMPETENCIES, INITIAL_COMPETENCIES); },

  /**
   * Update an existing competency OR create a new competency when the learner
   * assesses a skill that was not part of the original competency set.
   */
  updateCompetency(skillIdOrName, newScore, category = 'Assessed Skills') {
    const list = this.getCompetencies();
    const target = normalize(skillIdOrName);
    const existingIndex = list.findIndex(c => {
      const id = normalize(c.id);
      const name = normalize(c.name);
      return id === target || name === target || name.includes(target) || target.includes(name);
    });

    let updated;
    if (existingIndex >= 0) {
      updated = list.map((c, index) => index === existingIndex ? {
        ...c,
        beforeScore: c.beforeScore ?? c.score,
        score: Math.min(100, Math.max(0, Math.round(Number(newScore) || 0))),
        lastAssessedAt: new Date().toISOString()
      } : c);
    } else {
      const name = String(skillIdOrName).trim();
      updated = [
        ...list,
        {
          id: target || `skill-${Date.now()}`,
          name: name || 'Untitled Skill',
          score: Math.min(100, Math.max(0, Math.round(Number(newScore) || 0))),
          beforeScore: null,
          category,
          assessed: true,
          lastAssessedAt: new Date().toISOString()
        }
      ];
    }

    safeSet(KEYS.COMPETENCIES, updated);

    const stats = this.getStats();
    stats.skillsAssessed = updated.length;
    stats.overallCompetency = updated.length
      ? Math.round(updated.reduce((sum, item) => sum + Number(item.score || 0), 0) / updated.length)
      : 0;
    safeSet(KEYS.STATS, stats);

    return updated;
  },

  getStats() { return safeGet(KEYS.STATS, INITIAL_STATS); },
  updateStats(partialStats) {
    const current = this.getStats();
    const updated = { ...current, ...partialStats };
    safeSet(KEYS.STATS, updated);
    return updated;
  },

  getMaterials() { return safeGet(KEYS.MATERIALS, INITIAL_MATERIALS); },
  addMaterial(material) {
    const updated = [material, ...this.getMaterials()];
    safeSet(KEYS.MATERIALS, updated);
    return updated;
  },

  getQuizHistory() { return safeGet(KEYS.QUIZ_HISTORY, INITIAL_QUIZ_HISTORY); },
  addQuizResult(result) {
    const history = this.getQuizHistory();
    const entry = {
      id: `q-hist-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      ...result
    };
    safeSet(KEYS.QUIZ_HISTORY, [entry, ...history]);

    const stats = this.getStats();
    stats.quizzesCompleted = (stats.quizzesCompleted || 0) + 1;
    safeSet(KEYS.STATS, stats);
    return [entry, ...history];
  },

  /** A quiz score is also a competency signal, so feed it into the same index. */
  recordQuizCompetency(topic, percentage) {
    return this.updateCompetency(topic, percentage, 'Quiz / Assessment');
  },

  getAchievements() { return safeGet(KEYS.ACHIEVEMENTS, INITIAL_ACHIEVEMENTS); },
  getLearningProgress() { return safeGet(KEYS.LEARNING_PROGRESS, []); },

  /**
   * Real study-session tracking. This stores elapsed active browser time in seconds
   * instead of awarding a fixed number of hours for completing a quiz/module.
   */
  getLearningSeconds() {
    const raw = localStorage.getItem(KEYS.LEARNING_SECONDS);
    if (raw !== null) return Math.max(0, Number(raw) || 0);
    // Existing versions credited estimated hours. We cannot reconstruct real time
    // from those values, so start honest tracking from zero for the first migration.
    safeSet(KEYS.LEARNING_SECONDS, 0);
    const stats = this.getStats();
    if (stats.learningHours) {
      stats.learningHours = 0;
      safeSet(KEYS.STATS, stats);
    }
    return 0;
  },
  recordLearningSeconds(seconds) {
    const added = Math.max(0, Math.floor(Number(seconds) || 0));
    if (!added) return this.getLearningSeconds();
    const total = this.getLearningSeconds() + added;
    safeSet(KEYS.LEARNING_SECONDS, total);
    const stats = this.getStats();
    stats.learningHours = Number((total / 3600).toFixed(4));
    safeSet(KEYS.STATS, stats);
    return total;
  },

  markLearningComplete(module) {
    const list = this.getLearningProgress();
    if (list.some(item => item.moduleId === module.id)) return list;

    const entry = {
      id: `learning-${Date.now()}`,
      moduleId: module.id,
      title: module.title,
      skill: module.skill,
      estimatedTime: module.estimatedTime,
      completedAt: new Date().toISOString().split('T')[0]
    };
    const updated = [entry, ...list];
    safeSet(KEYS.LEARNING_PROGRESS, updated);

    // Do not award estimated module duration. Actual time is recorded by the
    // study session timer while the learner has the material open and visible.
    return updated;
  },

  resetAllData() {
    try {
      localStorage.setItem(KEYS.PROFILE, JSON.stringify(INITIAL_PROFILE));
      localStorage.setItem(KEYS.COMPETENCIES, JSON.stringify(INITIAL_COMPETENCIES));
      localStorage.setItem(KEYS.STATS, JSON.stringify(INITIAL_STATS));
      localStorage.setItem(KEYS.MATERIALS, JSON.stringify(INITIAL_MATERIALS));
      localStorage.setItem(KEYS.QUIZ_HISTORY, JSON.stringify(INITIAL_QUIZ_HISTORY));
      localStorage.setItem(KEYS.ACHIEVEMENTS, JSON.stringify(INITIAL_ACHIEVEMENTS));
      localStorage.setItem(KEYS.LEARNING_PROGRESS, JSON.stringify([]));
      localStorage.setItem(KEYS.LEARNING_SECONDS, JSON.stringify(0));
      window.dispatchEvent(new Event('skillbridge:data-updated'));
      return true;
    } catch (e) {
      console.error('Failed to reset localStorage data:', e);
      return false;
    }
  }
};
