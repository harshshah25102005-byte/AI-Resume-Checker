const router = require('express').Router();
const Diff = require('diff');
const { Resume, Version, Activity } = require('../models');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const { aiLimiter } = require('../middleware/limits');
const { idParam, versionParam, uploadBody, applyBody, diffQuery } = require('../schemas');
const { extractText } = require('../utils/pdf');
const { httpError, wrap } = require('../utils/http');
const { analyzeResume } = require('../services/ai');
const { saveVersion, replaceBullet, summary } = require('../services/versions');

router.use(auth);

const ownResume = async (req) => {
  const r = await Resume.findOne({ _id: req.params.id, user: req.user.id });
  if (!r) throw httpError(404, 'Resume not found');
  return r;
};
const ownVersion = async (req, resume) => {
  const v = await Version.findOne({ resume: resume._id, number: req.params.n }).lean();
  if (!v) throw httpError(404, 'Version not found');
  return v;
};
const stem = (name = 'Resume') => name.replace(/\.pdf$/i, '').slice(0, 120) || 'Resume';

// Create a resume (V1) from an uploaded PDF
router.post('/', aiLimiter, upload, validate({ body: uploadBody }), wrap(async (req, res) => {
  if (!req.file) throw httpError(400, 'Attach a PDF in the "file" field');
  const { text } = await extractText(req.file.buffer);
  const result = await analyzeResume(text, req.body.targetRole);
  const resume = await Resume.create({ user: req.user.id, title: req.body.title || stem(req.file.originalname), targetRole: req.body.targetRole || '' });
  const version = await saveVersion({ resume, userId: req.user.id, source: 'upload', text, fileName: req.file.originalname, ...result });
  await Activity.create({ user: req.user.id, type: 'resume_created', resume: resume._id, title: resume.title, number: 1, meta: { score: version.score } });
  res.status(201).json({ resume, version: summary(version) });
}));

router.get('/', wrap(async (req, res) => {
  const resumes = await Resume.find({ user: req.user.id }).sort({ updatedAt: -1 }).lean();
  const versions = await Version.find({ resume: { $in: resumes.map((r) => r._id) } }).select('resume number score').sort({ number: 1 }).lean();
  res.json({ resumes: resumes.map((r) => {
    const vs = versions.filter((v) => String(v.resume) === String(r._id));
    return { ...r, latestScore: vs.at(-1)?.score ?? null, scores: vs.map((v) => v.score) };
  }) });
}));

router.get('/:id', validate({ params: idParam }), wrap(async (req, res) => {
  const resume = await ownResume(req);
  const versions = await Version.find({ resume: resume._id }).select('-text -parsed -analysis').sort({ number: 1 }).lean();
  const full = await Version.find({ resume: resume._id }).select('number analysis.breakdown').sort({ number: 1 }).lean();
  res.json({ resume, versions: versions.map((v, i) => ({ ...summary(v), breakdown: full[i]?.analysis?.breakdown })) });
}));

router.delete('/:id', validate({ params: idParam }), wrap(async (req, res) => {
  const resume = await ownResume(req);
  await Version.deleteMany({ resume: resume._id });
  await resume.deleteOne();
  await Activity.create({ user: req.user.id, type: 'resume_deleted', title: resume.title });
  res.json({ ok: true });
}));

router.get('/:id/versions/:n', validate({ params: versionParam }), wrap(async (req, res) => {
  const resume = await ownResume(req);
  res.json({ version: await ownVersion(req, resume) });
}));

// Upload a new PDF as the next version of an existing resume
router.post('/:id/versions', aiLimiter, validate({ params: idParam }), upload, validate({ body: uploadBody }), wrap(async (req, res) => {
  const resume = await ownResume(req);
  if (!req.file) throw httpError(400, 'Attach a PDF in the "file" field');
  const { text } = await extractText(req.file.buffer);
  const result = await analyzeResume(text, req.body.targetRole || resume.targetRole);
  const version = await saveVersion({ resume, userId: req.user.id, source: 'upload', text, fileName: req.file.originalname, ...result });
  await Activity.create({ user: req.user.id, type: 'version_uploaded', resume: resume._id, title: resume.title, number: version.number, meta: { score: version.score } });
  res.status(201).json({ version: summary(version) });
}));

// Apply selected (or all) AI rewrites -> brand new version, re-analyzed
router.post('/:id/versions/:n/apply', aiLimiter, validate({ params: versionParam, body: applyBody }), wrap(async (req, res) => {
  const resume = await ownResume(req);
  const base = await ownVersion(req, resume);
  const rewrites = base.analysis.rewrites || [];
  const indexes = (req.body.indexes ?? rewrites.map((_, i) => i)).filter((i) => i < rewrites.length);
  if (!indexes.length) throw httpError(400, 'Select at least one rewrite to apply');
  let text = base.text; const applied = [];
  for (const i of indexes) {
    const out = replaceBullet(text, rewrites[i].original, rewrites[i].improved);
    if (out.ok) { text = out.text; applied.push(String(i)); }
  }
  if (!applied.length) throw httpError(422, 'None of the selected bullets could be located in the resume text');
  const result = await analyzeResume(text, resume.targetRole);
  const version = await saveVersion({ resume, userId: req.user.id, source: 'rewrite', text, fileName: base.fileName, parentNumber: base.number, applied, ...result });
  await Activity.create({ user: req.user.id, type: 'rewrite_applied', resume: resume._id, title: resume.title, number: version.number, meta: { count: applied.length, score: version.score, from: base.number } });
  res.status(201).json({ version: summary(version), applied: applied.length, skipped: indexes.length - applied.length });
}));

// Word-level and line-level diff between any two versions
router.get('/:id/diff', validate({ params: idParam, query: diffQuery }), wrap(async (req, res) => {
  const resume = await ownResume(req);
  const [a, b] = await Promise.all([
    Version.findOne({ resume: resume._id, number: req.query.from }).lean(),
    Version.findOne({ resume: resume._id, number: req.query.to }).lean(),
  ]);
  if (!a || !b) throw httpError(404, 'Version not found');
  const strip = (parts) => parts.map(({ value, added, removed }) => ({ value, added: !!added, removed: !!removed }));
  const words = strip(Diff.diffWords(a.text, b.text));
  const count = (flag) => words.filter((p) => p[flag]).reduce((n, p) => n + p.value.trim().split(/\s+/).filter(Boolean).length, 0);
  res.json({
    from: { number: a.number, score: a.score }, to: { number: b.number, score: b.score },
    words, lines: strip(Diff.diffLines(a.text, b.text)),
    stats: { wordsAdded: count('added'), wordsRemoved: count('removed'), scoreDelta: b.score - a.score },
  });
}));

module.exports = router;
