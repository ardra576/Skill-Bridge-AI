import express from 'express';
import { generateSkillInsights } from '../services/geminiService.js';
import { DEMO_RECOMMENDATIONS } from '../utils/demoData.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { competencies } = req.body;
    if (!competencies || (!Array.isArray(competencies) && typeof competencies !== 'object')) {
      return res.status(400).json({ success: false, error: 'Invalid competencies data provided' });
    }

    let compList = [];
    let scoreMap = {};
    if (Array.isArray(competencies)) {
      compList = competencies;
      competencies.forEach(c => { scoreMap[c.name || c.id] = Number(c.score) || 0; });
    } else {
      scoreMap = competencies;
      compList = Object.entries(competencies).map(([name, score]) => ({
        id: name.toLowerCase().replace(/\s+/g, '-'), name, score: Number(score) || 0
      }));
    }

    const strong = compList.filter(c => c.score >= 70);
    const moderate = compList.filter(c => c.score >= 50 && c.score < 70);
    const gaps = compList.filter(c => c.score < 50);
    const insights = await generateSkillInsights(scoreMap);

    res.json({ success: true, analysis: { totalSkills: compList.length, strong, moderate, gaps, insights } });
  } catch (err) {
    console.error('[Skill Analysis Error]:', err.message);
    res.status(500).json({ success: false, error: 'Skill analysis failed', details: err.message });
  }
});

function makeDynamicRecommendation(gap) {
  const skill = gap.name || 'General Competency';
  const slug = skill.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return {
    id: `rec-${slug}`,
    title: `${skill} Fundamentals & Applied Practice`,
    description: `Build practical ${skill} capability through structured concepts, worked examples, diagnostic exercises, and real-world application patterns.`,
    skill,
    difficulty: gap.score < 30 ? 'Beginner to Intermediate' : 'Intermediate',
    estimatedTime: '4 hours',
    reason: `Addresses your current ${skill} competency gap (${gap.score}%) with a focused learning pathway.`,
    topics: [`${skill} Fundamentals`, 'Applied Problem Solving', 'Practice & Review'],
    dynamic: true,
    materialSlug: skill.toLowerCase().includes('python') ? 'python-fundamentals-applied-practice' : null
  };
}

router.post('/recommendations', (req, res) => {
  try {
    const { gaps = [] } = req.body;
    const safeGaps = Array.isArray(gaps) ? gaps : [];
    const gapNames = safeGaps.map(g => (typeof g === 'string' ? g : g.name || '').toLowerCase());

    const dynamic = safeGaps
      .filter(g => typeof g === 'object' && g.name)
      .map(makeDynamicRecommendation);

    const merged = [...dynamic, ...DEMO_RECOMMENDATIONS].filter((rec, index, arr) =>
      arr.findIndex(x => x.skill.toLowerCase() === rec.skill.toLowerCase() && x.title === rec.title) === index
    );

    merged.sort((a, b) => {
      const aMatches = gapNames.some(g => a.skill.toLowerCase().includes(g) || g.includes(a.skill.toLowerCase()));
      const bMatches = gapNames.some(g => b.skill.toLowerCase().includes(g) || g.includes(b.skill.toLowerCase()));
      if (aMatches && !bMatches) return -1;
      if (!aMatches && bMatches) return 1;
      return 0;
    });

    res.json({ success: true, recommendations: merged });
  } catch (err) {
    console.error('[Recommendations Error]:', err.message);
    res.status(500).json({ success: false, error: 'Failed to fetch recommendations', details: err.message });
  }
});

export default router;
