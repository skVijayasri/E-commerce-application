// tiny in-memory limiter: max 30 attempts per IP per 15 minutes
const attempts = new Map();

module.exports = function limiter(req, res, next) {
  const now = Date.now();
  const rec = attempts.get(req.ip) || { count: 0, reset: now + 15 * 60 * 1000 };
  if (now > rec.reset) {
    rec.count = 0;
    rec.reset = now + 15 * 60 * 1000;
  }
  rec.count++;
  attempts.set(req.ip, rec);
  if (rec.count > 30) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  next();
};
