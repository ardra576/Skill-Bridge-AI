/**
 * SkillBridge AI - Google Gemini AI Service
 * Handles AI Quiz Generation, Competency Assessments, and Skill Diagnostics
 * Built with strict JSON validation, automatic retry, and seamless Hackathon Demo Mode fallback.
 */

import { cleanAIJsonResponse } from '../utils/jsonCleaner.js';
import { DEMO_QUIZZES, DEMO_RECOMMENDATIONS } from '../utils/demoData.js';

const FAST_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite'
];

export function getGeminiApiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

export function getGeminiModel() {
  return process.env.GEMINI_MODEL || FAST_MODELS[0];
}

/**
 * Check if live Gemini API is configured
 */
export function isGeminiConfigured() {
  const key = getGeminiApiKey();
  return Boolean(
    key &&
    key !== '' &&
    !key.includes('your_gemini_api_key_here')
  );
}

/**
 * Call Gemini REST API with prompt and automated model cascade
 */
async function callGeminiApi(systemInstruction, userPrompt, isJson = true, maxOutputTokens = 12000) {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY is not configured. Demo Mode is active.');
  }

  const key = getGeminiApiKey();
  const modelsToTry = [getGeminiModel(), ...FAST_MODELS.filter(m => m !== getGeminiModel())];

  const generationConfig = {
    temperature: isJson ? 0.72 : 0.6,
    topP: isJson ? 0.95 : 0.85,
    topK: 40,
    maxOutputTokens
  };

  if (isJson) {
    generationConfig.responseMimeType = 'application/json';
  }

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: `${systemInstruction}\n\n${userPrompt}` }
        ]
      }
    ],
    generationConfig
  };

  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const result = await response.json();
        const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) return rawText;
      } else {
        const errorText = await response.text();
        console.warn(`[SkillBridge AI] Model ${model} returned ${response.status}, attempting fallback model...`);
        lastError = `Gemini API Error (${response.status}): ${errorText.substring(0, 120)}`;
      }
    } catch (err) {
      lastError = err.message;
    }
  }

  throw new Error(lastError || 'Gemini API returned an empty response across all available models.');
}

/**
 * Generate AI Quiz from material text or specific topic
 */
export async function generateQuiz({ materialText, topic, difficulty = 'Medium', questionCount = 5 }) {
  const targetTopic = topic || 'Subject Mastery';
  const requestedQuestions = Math.min(50, Math.max(1, parseInt(questionCount, 10) || 5));
  const generationNonce = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  // Keep the request unlimited from the UI perspective. We generate in small parallel
  // batches because one huge model response is slower and more likely to hit token limits.
  if (!isGeminiConfigured()) {
    console.log('[SkillBridge AI] Demo Mode active: Serving curated demo quiz for topic:', targetTopic);
    return getFallbackQuiz(targetTopic, requestedQuestions);
  }

  const material = materialText ? materialText.substring(0, 12000) : `Topic: ${targetTopic}`;
  const batchSize = requestedQuestions <= 20 ? requestedQuestions : 20;
  const concurrency = 5;
  const batchCount = Math.ceil(requestedQuestions / batchSize);
  const batches = Array.from({ length: batchCount }, (_, i) => {
    const count = Math.min(batchSize, requestedQuestions - i * batchSize);
    return { index: i, count };
  });

  const systemInstruction = `You are an expert educational assessment generator.
Using ONLY the supplied learning material, create multiple-choice questions.

Return ONLY valid JSON. No Markdown, code fences, or text outside JSON.
Schema:
{
  "title": "string",
  "topic": "string",
  "questions": [{
    "id": 1,
    "question": "string",
    "options": ["string", "string", "string", "string"],
    "correctAnswer": 0,
    "explanation": "string"
  }]
}
Rules:
- Exactly four options.
- correctAnswer is a zero-based integer 0-3.
- Questions must be answerable using only the supplied material.
- Avoid duplicates and vary the concepts, scenarios, and difficulty.
- Include a concise explanation.
- Target difficulty: ${difficulty}.`;

  async function generateBatch(batch) {
    const userPrompt = `Learning Material / Topic Focus:\n${material}\n\nGeneration session: ${generationNonce}.\nGenerate exactly ${batch.count} UNIQUE multiple-choice questions for batch ${batch.index + 1} of ${batchCount}. Create fresh questions for this session. Do not copy common textbook examples, prior generated questions, or repeat questions from other batches. Vary concepts, wording, scenarios, and correct-option positions.`;
    const raw = await callGeminiApi(systemInstruction, userPrompt, true, Math.max(2200, batch.count * 260));
    const parsed = cleanAIJsonResponse(raw, 'quiz');
    return Array.isArray(parsed.questions) ? parsed.questions.slice(0, batch.count) : [];
  }

  try {
    const allQuestions = [];
    // Run several small generations concurrently. This is substantially faster than
    // asking the model for one giant response, while still supporting large requests.
    for (let i = 0; i < batches.length; i += concurrency) {
      const wave = batches.slice(i, i + concurrency);
      const results = await Promise.all(wave.map(generateBatch));
      results.forEach(qs => allQuestions.push(...qs));
    }

    if (allQuestions.length < requestedQuestions) {
      throw new Error(`AI returned ${allQuestions.length} of ${requestedQuestions} requested questions.`);
    }

    // Remove accidental duplicates before returning the quiz.
    const seen = new Set();
    const uniqueQuestions = allQuestions.filter(q => {
      const key = String(q.question || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (uniqueQuestions.length < requestedQuestions) {
      throw new Error(`AI returned only ${uniqueQuestions.length} unique questions of ${requestedQuestions} requested questions.`);
    }

    const questions = uniqueQuestions.slice(0, requestedQuestions).map((q, index) => ({
      ...q,
      id: index + 1
    }));

    return {
      title: `${targetTopic} AI Quiz`,
      topic: targetTopic,
      questions,
      isDemo: false
    };
  } catch (err) {
    console.warn('[SkillBridge AI] Batched quiz generation failed:', err.message);
    // For reliability, preserve the existing curated fallback for small demo requests.
    // Large requests still return as many curated items as are available rather than
    // pretending duplicated questions are newly generated AI content.
    return getFallbackQuiz(targetTopic, requestedQuestions);
  }
}

/**
 * Generate Competency Assessment Questions
 */
export async function generateCompetencyAssessment({ competency, difficulty = 'Medium', questionCount = 5 }) {
  const requestedQuestions = Math.min(10, Math.max(1, parseInt(questionCount, 10) || 5));
  const generationNonce = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  if (!isGeminiConfigured()) {
    console.log('[SkillBridge AI] Demo Mode active: Serving competency assessment for:', competency);
    return getFallbackAssessment(competency, requestedQuestions);
  }

  const batchSize = requestedQuestions <= 20 ? requestedQuestions : 20;
  const concurrency = 5;
  const batchCount = Math.ceil(requestedQuestions / batchSize);
  const batches = Array.from({ length: batchCount }, (_, i) => ({
    index: i,
    count: Math.min(batchSize, requestedQuestions - i * batchSize)
  }));

  const systemInstruction = `You are a certified software and technology competency assessor.
Generate rigorous assessment questions ONLY about software, programming, computer science, IT, cloud, data, cybersecurity, DevOps, AI/ML, databases, software engineering, or related technical topics.
The requested topic must be interpreted as a software/technical topic: "${competency}".

Return ONLY valid JSON. No Markdown, code fences, or text outside JSON.
Schema:
{
  "title": "Assessment - ${competency}",
  "competency": "${competency}",
  "questions": [{
    "id": 1,
    "question": "string",
    "options": ["string", "string", "string", "string"],
    "correctAnswer": 0,
    "explanation": "string"
  }]
}
Rules:
- Exactly four options.
- correctAnswer is a zero-based integer 0-3.
- Test conceptual clarity, real-world application, and problem solving.
- Stay strictly within the requested software/technical topic.
- Avoid duplicates and vary scenarios.
- Include a concise explanation.
- Difficulty: ${difficulty}.`;

  async function generateBatch(batch) {
    const userPrompt = `Evaluate the software/technical topic: ${competency}. Do not generate non-software/general aptitude questions. Generation session: ${generationNonce}. Generate exactly ${batch.count} UNIQUE scenario-based questions for batch ${batch.index + 1} of ${batchCount}. Create fresh questions for this session. Do not reuse common examples or repeat questions from other batches. Vary scenarios, concepts, wording, and correct-option positions.`;
    const raw = await callGeminiApi(systemInstruction, userPrompt, true, Math.max(2200, batch.count * 260));
    const parsed = cleanAIJsonResponse(raw, 'assessment');
    return Array.isArray(parsed.questions) ? parsed.questions.slice(0, batch.count) : [];
  }

  try {
    const allQuestions = [];
    for (let i = 0; i < batches.length; i += concurrency) {
      const wave = batches.slice(i, i + concurrency);
      const results = await Promise.all(wave.map(generateBatch));
      results.forEach(qs => allQuestions.push(...qs));
    }

    if (allQuestions.length < requestedQuestions) {
      throw new Error(`AI returned ${allQuestions.length} of ${requestedQuestions} requested questions.`);
    }

    const seen = new Set();
    const uniqueQuestions = allQuestions.filter(q => {
      const key = String(q.question || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (uniqueQuestions.length < requestedQuestions) {
      throw new Error(`AI returned only ${uniqueQuestions.length} unique assessment questions of ${requestedQuestions} requested.`);
    }

    return {
      title: `Assessment - ${competency}`,
      competency,
      questions: uniqueQuestions.slice(0, requestedQuestions).map((q, index) => ({ ...q, id: index + 1 })),
      isDemo: false
    };
  } catch (err) {
    console.warn('[SkillBridge AI] Batched assessment generation failed:', err.message);
    return getFallbackAssessment(competency, requestedQuestions);
  }
}

/**
 * Generate AI Diagnostic Insights for Skill Gap Analysis
 */
export async function generateSkillInsights(competencyScores) {
  if (!competencyScores || Object.keys(competencyScores).length === 0) {
    return {
      overview: 'The learner has not taken any quizzes yet, so we are unable to show personalized AI diagnostic insights at this time. Complete a quiz to generate evidence-based strengths and skill-gap analysis.',
      strongSummary: 'No quiz evidence is available yet.',
      gapSummary: 'No skill gaps can be determined until quiz results are recorded.',
      actionableAdvice: []
    };
  }

  const scoreList = Object.entries(competencyScores)
    .map(([skill, score]) => `${skill}: ${score}%`)
    .join(', ');

  const strong = Object.entries(competencyScores).filter(([, s]) => s >= 70).map(([k]) => k);
  const gaps = Object.entries(competencyScores).filter(([, s]) => s < 60).map(([k]) => k);

  if (!isGeminiConfigured()) {
    return {
      overview: `Based on your evaluation across ${Object.keys(competencyScores).length} competencies, your overall profile demonstrates clear specialization strengths alongside targeted growth opportunities.`,
      strongSummary: strong.length > 0
        ? `Your strongest areas are ${strong.join(' and ')}, demonstrating solid foundational mastery and reliable execution.`
        : 'Foundational capabilities established; ready for accelerated skill sprints.',
      gapSummary: gaps.length > 0
        ? `Your most critical competency gaps are in ${gaps.join(' and ')}. Strengthening these will balance your profile and unlock advanced learning paths.`
        : 'No critical competency gaps below 60%. Focus on advanced mastery and cross-functional leadership.',
      actionableAdvice: [
        `Dedicate 3–4 focused hours per week to ${gaps[0] || 'foundational core skills'}.`,
        'Upload domain-specific lecture notes or documentation into Learning Hub to generate targeted practice quizzes.',
        'Complete reassessments bi-weekly to verify retention and track before-vs-current competency velocity.'
      ]
    };
  }

  const prompt = `You are an AI competency analyst for SkillBridge AI.
Analyze the following learner scores: ${scoreList}.
Provide actionable diagnostic feedback in JSON:
{
  "overview": "2 sentence executive summary of learner status",
  "strongSummary": "Specific highlights of strong competencies",
  "gapSummary": "Analysis of skill gaps and risks",
  "actionableAdvice": ["Action step 1", "Action step 2", "Action step 3"]
}`;

  try {
    const raw = await callGeminiApi('Return pure JSON without markdown fences.', prompt);
    return cleanAIJsonResponse(raw, 'analysis');
  } catch (err) {
    console.warn('[SkillBridge AI] AI insight generation failed, using dynamic local synthesis:', err.message);
    return {
      overview: `Evaluated across ${Object.keys(competencyScores).length} key competency dimensions.`,
      strongSummary: strong.length > 0 ? `Proficient in ${strong.join(', ')}.` : 'Steady core foundation.',
      gapSummary: gaps.length > 0 ? `Targeted gap in ${gaps.join(', ')}.` : 'Balanced skill distribution.',
      actionableAdvice: [
        'Complete personalized learning recommendations.',
        'Take focused micro-quizzes on weaker topics.',
        'Track improvement velocity with reassessments.'
      ]
    };
  }
}

/**
 * Fallback Quiz Selector
 */
function getFallbackQuiz(topic, count = 5) {
  const normalized = (topic || '').toLowerCase();
  let selected = DEMO_QUIZZES.python;

  if (normalized.includes('data') || normalized.includes('sql') || normalized.includes('stat')) {
    selected = DEMO_QUIZZES['data-analysis'];
  } else if (normalized.includes('comm') || normalized.includes('speak') || normalized.includes('writing')) {
    selected = DEMO_QUIZZES.communication;
  } else if (normalized.includes('problem') || normalized.includes('algo') || normalized.includes('logic')) {
    selected = DEMO_QUIZZES['problem-solving'];
  } else if (normalized.includes('lead') || normalized.includes('manage') || normalized.includes('strategy')) {
    selected = DEMO_QUIZZES.leadership;
  }

  const questions = selected.questions.slice(0, count);
  return {
    title: selected.title,
    topic: selected.topic,
    questions,
    isDemo: true
  };
}

/**
 * Fallback Assessment Selector
 */
function getFallbackAssessment(competency, count = 5) {
  const norm = (competency || '').toLowerCase();
  let selected = DEMO_QUIZZES.python;

  if (norm.includes('data')) selected = DEMO_QUIZZES['data-analysis'];
  else if (norm.includes('comm')) selected = DEMO_QUIZZES.communication;
  else if (norm.includes('problem')) selected = DEMO_QUIZZES['problem-solving'];
  else if (norm.includes('lead')) selected = DEMO_QUIZZES.leadership;

  return {
    title: `Competency Assessment: ${competency || selected.topic}`,
    competency: competency || selected.topic,
    questions: selected.questions.slice(0, count),
    isDemo: true
  };
}
function getLocalChatReply(query) {
  const q = query.toLowerCase();
  if (q.includes('skill gap') || q.includes('competency')) {
    return 'SkillBridge updates a competency when you complete an assessment or quiz. The score is stored in your browser and the same competency data is used by Skill Gaps, Dashboard, Recommendations, and Progress. If you assess a new subject, it is added as a new competency rather than replacing an existing skill.';
  }
  if (q.includes('python')) {
    return 'For Python, focus on data structures, functions and exceptions, modules and testing, then move into async I/O, concurrency, profiling, and performance. Use the Python Fundamentals & Applied Practice pathway for structured study and practice.';
  }
  if (q.includes('sql')) {
    return 'For SQL, learn query semantics and joins first, then aggregation and window functions, followed by execution plans, indexing, data quality, and optimization. Practice by checking row grain and join cardinality before trusting aggregates.';
  }
  if (q.includes('assessment') || q.includes('quiz')) {
    return 'Choose any topic in the assessment or quiz screen, generate the questions, submit your answers, and SkillBridge records the percentage as a competency signal. Repeating an assessment lets you track improvement over time.';
  }
  if (q.includes('career')) {
    return 'A strong career plan combines technical depth, problem solving, communication, and evidence of applied work. Pick one target role, identify its most important competencies, close the largest gaps first, and build projects that demonstrate those skills.';
  }
  return `I can help you learn and practice this topic. Start by breaking it into: core concepts, worked examples, common mistakes, and applied practice. Your question was: "${query}". If you want, ask me a specific question and I will explain it step by step.`;
}

/**
 * SkillBridge AI General-Purpose Educational & Career Assistant
 */
export async function chat(message, history = []) {
  const query = (message || '').trim();
  if (!query) {
    return { reply: "Hello! I am your SkillBridge AI Assistant. Ask me any question in mathematics, programming, science, engineering, or career guidance." };
  }

  if (!isGeminiConfigured()) {
    return {
      reply: getLocalChatReply(query),
      demoMode: true
    };
  }

  const systemInstruction = "You are SkillBridge AI Assistant, a helpful general-purpose educational and career assistant. Answer the user's actual question directly, accurately, and clearly. You can help with mathematics, equations, programming, science, engineering, technology, education, careers, reasoning, and general knowledge. For equations and mathematical problems, solve them step by step and verify the result. Stay relevant to the user's question. Do not unnecessarily redirect the user to quizzes, assessments, or SkillBridge features. Maintain conversation context for follow-up questions. For any harmful, illegal, or dangerous requests, refuse briefly and safely without providing instructions that could cause harm. For normal educational and technical questions, answer thoroughly and clearly.";

  // Build multi-turn conversation contents for session context memory
  const contents = [];
  if (Array.isArray(history) && history.length > 0) {
    const recentHistory = history.slice(-10);
    for (const h of recentHistory) {
      if (h && h.role === 'user' && typeof h.text === 'string' && h.text.trim()) {
        contents.push({
          role: 'user',
          parts: [{ text: h.text.trim() }]
        });
      } else if (h && (h.role === 'assistant' || h.role === 'model') && typeof h.text === 'string' && h.text.trim() && !h.isError) {
        contents.push({
          role: 'model',
          parts: [{ text: h.text.trim() }]
        });
      }
    }
  }

  // Append current user message
  contents.push({
    role: 'user',
    parts: [{ text: query }]
  });

  const key = getGeminiApiKey();
  const modelsToTry = [getGeminiModel(), ...FAST_MODELS.filter(m => m !== getGeminiModel())];

  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    contents,
    generationConfig: {
      temperature: 0.4,
      topP: 0.85,
      topK: 40,
      maxOutputTokens: 4096
    }
  };

  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const result = await response.json();
        const candidate = result.candidates?.[0];
        const rawText = candidate?.content?.parts?.map(p => p.text || '').join('').trim();

        if (rawText) {
          return { reply: rawText };
        }

        if (candidate?.finishReason === 'SAFETY') {
          return { reply: "I cannot fulfill this request as it involves sensitive or unsafe content. Please feel free to ask any educational, mathematical, programming, or career question." };
        }
      } else {
        const errorText = await response.text();
        console.warn(`[SkillBridge AI] Chat with model ${model} returned ${response.status}, attempting fallback model...`);
        lastError = `Gemini status ${response.status}: ${errorText.substring(0, 120)}`;
      }
    } catch (err) {
      lastError = err.message;
    }
  }

  console.warn('[SkillBridge AI] Live Gemini unavailable; using SkillBridge offline tutor fallback:', lastError);
  return {
    reply: getOfflineTutorReply(message),
    error: lastError,
    fallback: true
  };
}

function getOfflineTutorReply(message = '') {
  const q = String(message).toLowerCase();
  if (q.includes('python')) return 'For Python, build in this order: syntax and data types → functions → collections → exceptions → modules → object-oriented programming → testing → async/concurrency. Use the Python learning pathway in SkillBridge AI and mark each completed module as read to update your progress.';
  if (q.includes('sql') || q.includes('database')) return 'For SQL, focus on SELECT/WHERE first, then JOINs, GROUP BY and aggregates, subqueries, window functions, indexes, and query execution plans. Practice by writing queries against realistic datasets rather than memorizing syntax.';
  if (q.includes('skill gap') || q.includes('competency')) return 'Skill gaps are recalculated from your assessment and quiz results. Complete an assessment, review the updated scores, then open Recommendations to see learning pathways targeted at the weakest competencies.';
  if (q.includes('quiz') || q.includes('assessment')) return 'Quizzes and assessments are used to measure competency. After submission, SkillBridge AI applies the result to the matching competency, updates the skill-gap view, and feeds that progress into recommendations.';
  if (q.includes('career') || q.includes('track')) return 'Your career track is the role or direction saved in your learner profile. Open My Profile to review or change it; your recommendations can then be aligned to that target.';
  return `I can help with learning, assessments, skill gaps, career tracks, quizzes, and study planning. For your question about “${message}”, start by opening the relevant SkillBridge section and I can guide you through the next step. Live Gemini is currently unavailable, so I’m using the built-in learning tutor instead.`;
}
