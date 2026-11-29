# SkillBridge AI - Live AI Setup

The project includes a real Gemini-backed `/api/chat` endpoint plus a local tutor fallback.

## Required for live Gemini replies
Set this environment variable on the server that runs `server/server.js`:

`GEMINI_API_KEY=YOUR_GOOGLE_AI_STUDIO_KEY`

Optional:

`GEMINI_MODEL=gemini-3.5-flash-lite`

The server tries current Gemini Flash models automatically if the configured model is unavailable.

## Local development
From the project root:

```bash
npm run install:all
npm run dev
```

The frontend and API should be served by the same application in production so `/api/chat` reaches the Node server.

## Important
Do not put the Gemini API key in `client/src` or commit a real `.env` file to GitHub.
