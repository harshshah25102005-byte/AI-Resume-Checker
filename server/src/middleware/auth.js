const jwt = require('jsonwebtoken');
const { httpError } = require('../utils/http');
module.exports = (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) return next(httpError(401, 'Please sign in to continue'));
  try { req.user = { id: jwt.verify(token, process.env.JWT_SECRET).sub }; next(); }
  catch { next(httpError(401, 'Your session expired. Please sign in again.')); }
};
