const rateLimit = require('express-rate-limit');
const base = (msg) => ({ standardHeaders: true, legacyHeaders: false, handler: (req, res) => res.status(429).json({ error: msg }) });
exports.apiLimiter = rateLimit({ windowMs: 60_000, limit: 300, ...base('Too many requests. Slow down a little.') });
exports.authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, ...base('Too many sign-in attempts. Try again in a few minutes.') });
// Per-user (not per-IP) limit for anything that calls the AI. Must run after auth.
exports.aiLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: Number(process.env.AI_RATE_LIMIT || 12),
  keyGenerator: (req) => `user:${req.user.id}`,
  ...base('You have reached the hourly limit for AI analyses. Try again later.'),
});
