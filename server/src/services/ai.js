const { GoogleGenAI } = require('@google/genai');
const { z } = require('zod');
const { httpError } = require('../utils/http');

const MODEL = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';
let client;
const gemini = () => (client ||= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

const str = z.string();
const strs = z.array(z.string());
const score = z.number().min(0).max(100);

const parsedResumeSchema = z.object({
  basics: z.object({ name: str, email: str, phone: str, location: str, links: strs, summary: str }),
  experience: z.array(z.object({ company: str, title: str, location: str, startDate: str, endDate: str, bullets: strs })),
  education: z.array(z.object({ institution: str, degree: str, field: str, startDate: str, endDate: str, details: strs })),
  skills: strs,
  projects: z.array(z.object({ name: str, description: str, technologies: strs, bullets: strs })),
  certifications: z.array(z.object({ name: str, issuer: str, date: str })),
});

const analysisSchema = z.object({
  breakdown: z.object({ keywords: score, formatting: score, impact: score, clarity: score }),
  summary: str,
  issues: z.array(z.object({
    title: str,
    severity: z.enum(['high', 'medium', 'low']),
    category: z.enum(['keywords', 'formatting', 'impact', 'clarity']),
    description: str,
    fix: str,
  })).length(5),
  strengths: z.array(z.object({ title: str, evidence: str })).length(5),
  rewrites: z.array(z.object({ original: str, improved: str, rationale: str })).min(5).max(10),
  keywords: z.object({ present: strs, missing: strs }),
});

function jsonSchema(schema) {
  const s = z.toJSONSchema(schema, { target: 'draft-7' });
  delete s.$schema;
  return s;
}

async function generate(schema, system, prompt) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await gemini().models.generateContent({
        model: MODEL(),
        contents: prompt,
        config: { systemInstruction: system, responseMimeType: 'application/json', responseJsonSchema: jsonSchema(schema), temperature: 0.2 },
      });
      return schema.parse(JSON.parse(res.text)); // Zod validates the structured output
    } catch (e) { lastErr = e; }
  }
  throw httpError(502, `The AI service could not complete this request. Try again in a moment. (${String(lastErr.message).slice(0, 120)})`);
}

const PARSE_SYSTEM = `You convert raw resume text extracted from a PDF into structured JSON.
Use only information present in the text; never invent anything. Use "" or [] when something is absent.
Keep bullets verbatim, one bullet per array item, without bullet symbols. Keep dates as written.`;

const ANALYZE_SYSTEM = `You are a senior recruiter and ATS expert reviewing a resume. Be honest, specific, and calibrated: a typical resume scores 55-75.
Score four dimensions from 0-100:
- keywords: relevant hard/soft skills and role terminology for the target role
- formatting: ATS-parseable structure, standard section headings, consistent dates, sensible length
- impact: quantified results, strong action verbs, outcomes over duties
- clarity: concise, specific, grammatical, free of fluff
Return exactly 5 issues ordered by priority (most important first), each with severity, category, a plain description, and a concrete fix.
Return exactly 5 strengths, each citing concrete evidence from the resume.
Return 5-10 rewrites of the weakest bullet points. "original" MUST be copied character-for-character from the resume text, without any leading bullet symbol. "improved" must be stronger, quantified and ATS-friendly; if the resume gives no number, use a bracketed placeholder like [X%] rather than inventing facts. "rationale" explains the change in one sentence.
keywords.present: up to 15 role-relevant keywords found in the resume. keywords.missing: up to 12 notable keywords for the target role that are missing.`;

async function analyzeResume(text, targetRole) {
  const role = targetRole ? `Target role: ${targetRole}` : 'No target role given: infer the most likely role from the resume.';
  const [parsed, analysis] = await Promise.all([
    generate(parsedResumeSchema, PARSE_SYSTEM, `Resume text:\n"""\n${text}\n"""`),
    generate(analysisSchema, ANALYZE_SYSTEM, `${role}\n\nResume text:\n"""\n${text}\n"""`),
  ]);
  const b = analysis.breakdown;
  analysis.score = Math.round(b.keywords * 0.3 + b.formatting * 0.2 + b.impact * 0.3 + b.clarity * 0.2);
  return { parsed, analysis };
}

module.exports = { analyzeResume };
