const { z } = require('zod');
const oid = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const int = z.coerce.number().int().min(1);
module.exports = {
  oid,
  idParam: z.object({ id: oid }),
  versionParam: z.object({ id: oid, n: int }),
  registerBody: z.object({
    name: z.string().trim().min(1).max(80),
    email: z.string().trim().toLowerCase().email().max(200),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  }),
  loginBody: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) }),
  uploadBody: z.object({ title: z.string().trim().max(120).optional(), targetRole: z.string().trim().max(120).optional() }),
  applyBody: z.object({ indexes: z.array(z.number().int().min(0).max(20)).max(10).optional() }),
  diffQuery: z.object({ from: int, to: int }),
  versionsQuery: z.object({
    resumeId: oid.optional(),
    source: z.enum(['upload', 'rewrite']).optional(),
    sort: z.enum(['newest', 'oldest', 'score']).default('newest'),
  }),
  historyQuery: z.object({ limit: z.coerce.number().int().min(1).max(200).default(60) }),
};
