const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const limiter = require('../middleware/rateLimit');
const { auth, sign } = require('../middleware/auth');
const { clean, isEmail } = require('../utils/helpers');

router.post('/register', limiter, async (req, res) => {
  const name = clean(req.body.name, 60);
  const email = clean(req.body.email, 100).toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2) throw new HttpError(400, 'Name must be at least 2 characters');
  if (!isEmail(email)) throw new HttpError(400, 'Enter a valid email');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  if (await User.findOne({ email })) throw new HttpError(409, 'Email already registered');

  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user });
});

router.post('/login', limiter, async (req, res) => {
  const email = clean(req.body.email, 100).toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, 'Invalid email or password');
  }
  res.json({ token: sign(user), user });
});

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

router.put('/profile', auth, async (req, res) => {
  const name = clean(req.body.name, 60);
  if (name.length < 2) throw new HttpError(400, 'Name must be at least 2 characters');
  req.user.name = name;
  await req.user.save();
  res.json({ user: req.user });
});

router.put('/password', auth, async (req, res) => {
  const current = String(req.body.currentPassword || '');
  const next = String(req.body.newPassword || '');
  if (!(await bcrypt.compare(current, req.user.password))) {
    throw new HttpError(400, 'Current password is incorrect');
  }
  if (next.length < 6) throw new HttpError(400, 'New password must be at least 6 characters');
  req.user.password = await bcrypt.hash(next, 10);
  await req.user.save();
  res.json({ ok: true });
});

module.exports = router;
