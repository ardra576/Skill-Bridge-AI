/**
 * SkillBridge AI - New learner defaults.
 * A fresh learner starts with no invented assessment results. Competencies,
 * progress and quiz history are populated only after the learner uses the app.
 */

export const INITIAL_PROFILE = {
  name: '',
  email: '',
  role: '',
  experience: 'Student / Beginner',
  qualification: '',
  specialization: '',
  technicalSkills: [],
  softSkills: [],
  certifications: [],
  trainingHistory: [],
  currentJourneyStage: 'PROFILE'
};

export const INITIAL_COMPETENCIES = [];

export const INITIAL_STATS = {
  overallCompetency: 0,
  skillsAssessed: 0,
  learningHours: 0,
  quizzesCompleted: 0
};

export const INITIAL_MATERIALS = [];
export const INITIAL_QUIZ_HISTORY = [];

export const INITIAL_ACHIEVEMENTS = [
  {
    id: 'ach-1',
    title: 'First Assessment',
    description: 'Complete your first competency assessment',
    icon: 'Award',
    unlocked: false,
    unlockedAt: null
  },
  {
    id: 'ach-2',
    title: 'Quiz Master',
    description: 'Score 100% on 3 consecutive topic quizzes',
    icon: 'Zap',
    unlocked: false,
    unlockedAt: null
  },
  {
    id: 'ach-3',
    title: 'Fast Learner',
    description: 'Log over 25 hours of active competency study',
    icon: 'TrendingUp',
    unlocked: false,
    unlockedAt: null
  },
  {
    id: 'ach-4',
    title: 'Skill Improver',
    description: 'Increase a competency by at least 20 percentage points',
    icon: 'Target',
    unlocked: false,
    unlockedAt: null
  }
];
