const { Resume, Version } = require('../models');

// Atomically claims the next version number, so V1, V2, V3... never collide or skip.
exports.saveVersion = async ({ resume, userId, source, text, fileName = '', parsed, analysis, parentNumber = null, applied = [] }) => {
  const bumped = await Resume.findOneAndUpdate({ _id: resume._id }, { $inc: { versionCount: 1 } }, { new: true });
  return Version.create({
    resume: resume._id, user: userId, number: bumped.versionCount, source, fileName, text,
    parsed, analysis, score: analysis.score, parentNumber, appliedRewrites: applied,
  });
};

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Replaces `original` with `improved`, tolerating whitespace/line-break differences from PDF extraction.
exports.replaceBullet = (text, original, improved) => {
  const pattern = new RegExp(original.trim().split(/\s+/).map(esc).join('\\s+'));
  return pattern.test(text) ? { text: text.replace(pattern, () => improved.trim()), ok: true } : { text, ok: false };
};

exports.summary = (v) => ({ id: v._id, resume: v.resume, number: v.number, source: v.source, score: v.score, fileName: v.fileName, parentNumber: v.parentNumber, applied: (v.appliedRewrites || []).length, createdAt: v.createdAt });
