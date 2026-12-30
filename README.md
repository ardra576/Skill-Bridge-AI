# SkillBridge AI  

**An AI-powered personalized learning platform designed to help learners assess their skills, identify learning gaps, and improve through personalized learning support.**  

## About the Project  

SkillBridge AI is a web-based learning platform that aims to make learning more personalized, interactive, and accessible.  

The platform combines skill assessments, learning material processing, AI-generated quizzes, progress tracking, and an interactive AI learning chatbot powered by Google Gemini.  

It helps learners understand their current knowledge, identify areas where they need improvement, and receive learning support throughout their journey.  

## Features  

### 1. AI Learning Chatbot  
An interactive learning assistant powered by the Google Gemini API. Learners can ask questions about subjects and concepts and receive AI-generated explanations to support their understanding.  

### 2. Skill Assessment  
Allows learners to evaluate their knowledge and understanding through assessments.  

### 3. Skill-Gap Analysis  
Identifies areas of strength and topics that may require additional attention based on assessment performance.  

### 4. Personalized Learning Recommendations  
Provides learning suggestions based on learner performance and identified skill gaps.  

### 5. AI Quiz Generation  
Uses AI to generate quizzes to help learners practice and evaluate their understanding.  

### 6. Learning Material Processing  
Supports uploading learning materials such as PDF and PPTX documents for content processing.  

### 7. Progress Tracking  
Helps learners monitor their assessment results, quiz performance, and learning progress.  

## How It Works  

SkillBridge AI follows a continuous learning cycle:  

**PROFILE → ASSESS → ANALYZE → PERSONALIZE → REASSESS**  

1. **Profile:** Set up learner information and learning interests.  
2. **Assess:** Evaluate current knowledge through assessments.  
3. **Analyze:** Identify strengths and areas that need improvement.  
4. **Personalize:** Explore learning recommendations and interact with the AI learning chatbot.  
5. **Reassess:** Continue practicing and monitor learning progress.  

## Technology Stack  

| Component | Technologies   |
|---|---|  
| Frontend | React 18, Vite, React Router |  
| Backend | Node.js, Express |  
| AI Integration | Google Gemini API |  
| Document Processing | pdf-parse, adm-zip |  
| Other Tools | Multer, CORS, dotenv, Lucide React |  

## Project Structure  

```text  
Skill-Bridge-AI/  
├── client/  
│   └── src/  
│       ├── components/  
│       ├── pages/  
│       ├── services/  
│       ├── utils/  
│       └── data/  
├── server/  
│   ├── routes/  
│   ├── services/  
│   ├── utils/  
│   └── server.js  
├── .env.example  
├── .gitignore  
├── AI_SETUP.md  
├── package.json  
├── run-dev.js  
└── README.md  
```

## Getting Started  

### Prerequisites  

- Node.js 18 or later  
- npm  
- Google Gemini API key for live AI functionality  

### 1. Clone the Repository   

```bash  
git clone https://github.com/ardra576/Skill-Bridge-AI.git  
cd Skill-Bridge-AI  
```  

### 2. Install Dependencies  

```bash  
npm run install:all  
```  

### 3. Configure Environment Variables  

Create the required environment file and configure your Gemini API key.  

Example:  

```env  
PORT=3000  
GEMINI_API_KEY=your_gemini_api_key  
```  

Keep your actual API key private. Never upload it to GitHub.  

### 4. Run the Application  

```bash  
npm run dev  
```  

The documented local development addresses are:  

- Frontend: http://localhost:5173  
- Backend: http://localhost:3000  

## AI Integration  

Google Gemini API powers the AI-related functionality within SkillBridge AI.  

The learning chatbot is designed to support learners by answering subject-related questions and providing explanations of concepts.  

Gemini is also integrated into the platform's AI-based learning features.  

The application includes fallback demo functionality for selected features when live AI services are unavailable.  

## Current Limitations  

- AI-generated questions and explanations may require verification.  
- Learning recommendations depend on available learner and assessment data.  
- Live AI functionality requires a valid Gemini API key and API availability.  
- The project is still under development, and features may change as improvements are made.  

## Future Improvements  

- Expand subject-specific learning support.  
- Improve personalized learning recommendations.  
- Enhance chatbot responses and learning interactions.  
- Improve assessment accuracy and skill-gap analysis.  
- Add more learning resources and practice materials.  
- Improve application testing, reliability, and accessibility.  

## Project Status  

SkillBridge AI is an ongoing project. Further development, testing, and improvements are planned.  

## Author  

**Ardra Sudheesh**  



GitHub: [ardra576](https://github.com/ardra576)  
