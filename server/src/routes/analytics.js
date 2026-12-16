const router = require('express').Router();
const { Resume, Version, Activity } = require('../models');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { versionsQuery, historyQuery } = require('../schemas');
const { wrap } = require('../utils/http');
const { summary } = require('../services/versions');

router.use(auth);
const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
const tally = (items, limit = 8) => {
  const m = new Map();
  for (const k of items) { const key = k.trim().toLowerCase(); if (key) m.set(key, (m.get(key) || 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name, count]) => ({ name, count }));
};

router.get('/dashboard', wrap(async (req, res) => {
  const uid = req.user.id;
  const [resumes, versions, activity] = await Promise.all([
    Resume.find({ user: uid }).sort({ updatedAt: -1 }).lean(),
    Version.find({ user: uid }).select('resume number source score createdAt fileName appliedRewrites parentNumber').sort({ createdAt: 1 }).lean(),
    Activity.find({ user: uid }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);
  const title = Object.fromEntries(resumes.map((r) => [String(r._id), r.title]));
  const scores = versions.map((v) => v.score);
  const prev = scores.at(-2);
  const kpis = [
    { key: 'latest', label: 'Latest score', value: scores.at(-1) ?? 0, delta: prev === undefined ? null : scores.at(-1) - prev, spark: scores.slice(-12) },
    { key: 'avg', label: 'Average score', value: avg(scores), spark: scores.map((_, i) => avg(scores.slice(0, i + 1))).slice(-12) },
    { key: 'best', label: 'Best score', value: scores.length ? Math.max(...scores) : 0, spark: scores.map((_, i) => Math.max(...scores.slice(0, i + 1))).slice(-12) },
    { key: 'versions', label: 'Versions saved', value: versions.length, spark: versions.map((_, i) => i + 1).slice(-12) },
  ];
  const latest = resumes[0];
  const mine = latest ? versions.filter((v) => String(v.resume) === String(latest._id)) : [];
  res.json({
    totals: { resumes: resumes.length, versions: versions.length, rewrites: versions.filter((v) => v.source === 'rewrite').length },
    kpis,
    evolution: versions.map((v) => ({ label: `${title[String(v.resume)]} V${v.number}`, score: v.score, date: v.createdAt, resumeId: v.resume })),
    latestResume: latest ? { ...latest, latestScore: mine.at(-1)?.score ?? null } : null,
    versionStack: mine.slice().reverse().slice(0, 8).map(summary),
    resumes: resumes.map((r) => ({ _id: r._id, title: r.title, versionCount: r.versionCount, updatedAt: r.updatedAt })),
    activity,
  });
}));

router.get('/insights', wrap(async (req, res) => {
  const uid = req.user.id;
  const [resumes, versions] = await Promise.all([
    Resume.find({ user: uid }).lean(),
    Version.find({ user: uid }).select('resume number score createdAt analysis.issues analysis.keywords').sort({ createdAt: 1 }).lean(),
  ]);
  const scores = versions.map((v) => v.score);
  const latestPer = resumes.map((r) => versions.filter((v) => String(v.resume) === String(r._id)).at(-1)).filter(Boolean);
  const perResume = resumes.map((r) => {
    const vs = versions.filter((v) => String(v.resume) === String(r._id));
    return { id: r._id, title: r.title, versions: vs.length, first: vs[0]?.score ?? 0, latest: vs.at(-1)?.score ?? 0, best: vs.length ? Math.max(...vs.map((v) => v.score)) : 0 };
  });
  res.json({
    totals: { resumes: resumes.length, versions: versions.length },
    average: avg(scores), best: scores.length ? Math.max(...scores) : 0,
    trend: versions.map((v, i) => ({ n: i + 1, score: v.score, date: v.createdAt })),
    change: scores.length > 1 ? scores.at(-1) - scores[0] : 0,
    topIssues: tally(versions.flatMap((v) => (v.analysis?.issues || []).map((i) => i.title)), 8),
    issueCategories: tally(versions.flatMap((v) => (v.analysis?.issues || []).map((i) => i.category)), 4),
    topMissing: tally(latestPer.flatMap((v) => v.analysis?.keywords?.missing || []), 12),
    topPresent: tally(latestPer.flatMap((v) => v.analysis?.keywords?.present || []), 12),
    perResume,
  });
}));

router.get('/versions', validate({ query: versionsQuery }), wrap(async (req, res) => {
  const { resumeId, source, sort } = req.query;
  const filter = { user: req.user.id, ...(resumeId && { resume: resumeId }), ...(source && { source }) };
  const order = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, score: { score: -1 } }[sort];
  const [versions, resumes] = await Promise.all([
    Version.find(filter).select('resume number source score createdAt fileName appliedRewrites parentNumber').sort(order).limit(500).lean(),
    Resume.find({ user: req.user.id }).select('title').lean(),
  ]);
  const title = Object.fromEntries(resumes.map((r) => [String(r._id), r.title]));
  res.json({ resumes, versions: versions.map((v) => ({ ...summary(v), title: title[String(v.resume)] })) });
}));

router.get('/history', validate({ query: historyQuery }), wrap(async (req, res) => {
  const events = await Activity.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(req.query.limit).lean();
  const alive = new Set((await Resume.find({ user: req.user.id }).select('_id').lean()).map((r) => String(r._id)));
  res.json({ events: events.map((e) => ({ ...e, resumeExists: e.resume ? alive.has(String(e.resume)) : false })) });
}));

module.exports = router;
