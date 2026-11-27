const router = require('express').Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const HttpError = require('../utils/HttpError');
const { auth, adminOnly } = require('../middleware/auth');
const { clean, escapeRegex } = require('../utils/helpers');

async function findOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Product not found');
  const p = await Product.findById(id);
  if (!p) throw new HttpError(404, 'Product not found');
  return p;
}

function readProduct(body) {
  const name = clean(body.name, 120);
  const price = Number(body.price);
  const stock = parseInt(body.stock, 10);
  if (!name) throw new HttpError(400, 'Name is required');
  if (!(price >= 0)) throw new HttpError(400, 'Price must be a positive number');
  if (!(stock >= 0)) throw new HttpError(400, 'Stock must be 0 or more');
  return {
    name,
    price,
    stock,
    category: clean(body.category, 50) || 'General',
    image: clean(body.image, 300) || 'images/phone.png',
    description: clean(body.description, 1000),
  };
}

/* ---------- Public ---------- */
router.get('/', async (req, res) => {
  const { search, category, sort, minPrice, maxPrice } = req.query;
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { description: rx }];
  }
  if (category && category !== 'all') filter.category = String(category);
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  const sorts = {
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    name: { name: 1 },
    rating: { ratingAvg: -1, ratingCount: -1 },
  };
  const list = await Product.find(filter).select('-reviews').sort(sorts[sort] || { createdAt: 1 });
  res.json(list);
});

router.get('/:id', async (req, res) => {
  res.json(await findOr404(req.params.id));
});

/* ---------- Reviews (logged-in users) ---------- */
router.post('/:id/reviews', auth, async (req, res) => {
  const product = await findOr404(req.params.id);
  const rating = parseInt(req.body.rating, 10);
  const comment = clean(req.body.comment, 500);
  if (!(rating >= 1 && rating <= 5)) throw new HttpError(400, 'Rating must be between 1 and 5');

  const existing = product.reviews.find((r) => String(r.user) === String(req.user._id));
  if (existing) {
    existing.rating = rating;
    existing.comment = comment;
  } else {
    product.reviews.push({ user: req.user._id, userName: req.user.name, rating, comment });
  }
  product.ratingCount = product.reviews.length;
  product.ratingAvg =
    Math.round((product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length) * 10) / 10;
  await product.save();
  res.status(201).json(product);
});

/* ---------- Admin ---------- */
router.post('/', auth, adminOnly, async (req, res) => {
  const product = await Product.create(readProduct(req.body));
  res.status(201).json(product);
});

router.put('/:id', auth, adminOnly, async (req, res) => {
  const product = await findOr404(req.params.id);
  Object.assign(product, readProduct(req.body));
  await product.save();
  res.json(product);
});

router.delete('/:id', auth, adminOnly, async (req, res) => {
  const product = await findOr404(req.params.id);
  await product.deleteOne();
  res.json({ ok: true });
});

module.exports = router;
