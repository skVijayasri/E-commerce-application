const router = require('express').Router();
const Message = require('../models/Message');
const HttpError = require('../utils/HttpError');
const { auth, adminOnly } = require('../middleware/auth');
const { clean, isEmail } = require('../utils/helpers');

router.post('/', async (req, res) => {
  const name = clean(req.body.name, 80);
  const email = clean(req.body.email, 100);
  const message = clean(req.body.message, 2000);
  if (!name || !isEmail(email) || message.length < 5) {
    throw new HttpError(400, 'Please fill name, a valid email and a message');
  }
  await Message.create({ name, email, message });
  res.status(201).json({ ok: true });
});

router.get('/', auth, adminOnly, async (req, res) => {
  res.json(await Message.find().sort({ createdAt: -1 }));
});

module.exports = router;
