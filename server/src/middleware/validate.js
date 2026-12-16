const { ZodError } = require('zod');
module.exports = (schemas) => (req, res, next) => {
  try {
    for (const k of ['params', 'query', 'body']) if (schemas[k]) req[k] = schemas[k].parse(req[k] || {});
    next();
  } catch (e) {
    if (e instanceof ZodError) {
      const details = e.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return res.status(400).json({ error: details[0] ? `${details[0].field ? details[0].field + ': ' : ''}${details[0].message}` : 'Invalid request', details });
    }
    next(e);
  }
};
