# Resume Checker

Full-stack AI resume checker. **Backend:** Express, MongoDB (Mongoose), JWT in httpOnly cookies, bcrypt, multer, pdf-parse, Google Gemini with Zod-validated structured output. **Frontend:** React, Vite, React Router, Recharts.

## Run it

Requirements: Node 18+, a MongoDB instance (local or Atlas), and a Gemini API key from https://aistudio.google.com/apikey

```bash
# 1. API
cd server
cp .env.example .env     # fill in MONGODB_URI, JWT_SECRET, GEMINI_API_KEY
npm install
npm run dev              # http://localhost:5000

# 2. Web app (new terminal)
cd client
npm install
npm run dev              # http://localhost:5173  (proxies /api to :5000)
```

## Where each feature lives

| Feature | Location |
|---|---|
| Register/login, httpOnly JWT cookie, bcrypt | `server/src/routes/auth.js` |
| PDF upload (memory, 5MB, PDF only) | `server/src/middleware/upload.js` |
| Text extraction + scanned-PDF detection | `server/src/utils/pdf.js` |
| Gemini parsing, ATS score, issues, strengths, rewrites, keywords | `server/src/services/ai.js` |
| Immutable versions, apply rewrites, diff | `server/src/models/index.js`, `routes/resumes.js`, `services/versions.js` |
| Dashboard, insights, versions list, history feed | `server/src/routes/analytics.js` |
| Per-user AI rate limit, Zod validation | `server/src/middleware/limits.js`, `validate.js`, `schemas.js` |
| UI, light/dark mode | `client/src` |

## Notes

- The overall score is computed on the server from the four AI sub-scores (keywords 30%, impact 30%, formatting 20%, clarity 20%) so the number always matches the breakdown.
- Each upload or "apply rewrites" action makes 2 Gemini calls and counts as one toward `AI_RATE_LIMIT` (default 12 per user per hour).
- Applying rewrites edits the extracted text of a version, saves it as a new version, and re-scores it. Bracketed placeholders such as `[X%]` are left for you to fill in.
- For production: set `NODE_ENV=production` (cookies become `secure`), serve the built client (`npm run build`) behind the same origin as the API, and use a long random `JWT_SECRET`.
