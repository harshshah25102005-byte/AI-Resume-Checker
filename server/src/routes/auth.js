const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/limits');
const { registerBody, loginBody } = require('../schemas');
const { httpError, wrap } = require('../utils/http');

const pub = (u) => ({ id: u._id, name: u.name, email: u.email });
const WEEK = 7 * 24 * 60 * 60 * 1000;
const setCookie = (res, user) =>
  res.cookie('token', jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '7d' }), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: WEEK,
  });

router.post('/register', authLimiter, validate({ body: registerBody }), wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw httpError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  setCookie(res, user);
  res.status(201).json({ user: pub(user) });
}));

router.post('/login', authLimiter, validate({ body: loginBody }), wrap(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) throw httpError(401, 'Email or password is incorrect');
  setCookie(res, user);
  res.json({ user: pub(user) });
}));

router.post('/logout', (req, res) => { res.clearCookie('token'); res.json({ ok: true }); });

router.get('/me', auth, wrap(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw httpError(401, 'Account not found');
  res.json({ user: pub(user) });
}));

module.exports = router;
