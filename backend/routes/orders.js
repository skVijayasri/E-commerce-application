const router = require('express').Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const HttpError = require('../utils/HttpError');
const { auth, adminOnly } = require('../middleware/auth');
const { clean } = require('../utils/helpers');

const STATUSES = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

router.post('/', auth, async (req, res) => {
  const { items, shipping } = req.body;
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, 'Cart is empty');

  const s = {
    name: clean(shipping && shipping.name, 80),
    phone: clean(shipping && shipping.phone, 20),
    address: clean(shipping && shipping.address, 300),
    payment: clean(shipping && shipping.payment, 30) || 'Cash on Delivery',
  };
  if (!s.name || !s.address) throw new HttpError(400, 'Name and address are required');
  if (!/^[0-9+\-\s]{7,15}$/.test(s.phone)) throw new HttpError(400, 'Enter a valid phone number');

  // merge duplicate product ids
  const wanted = new Map();
  for (const it of items) {
    const qty = parseInt(it.qty, 10);
    if (!mongoose.isValidObjectId(it.productId)) throw new HttpError(400, 'Invalid product in cart');
    if (!(qty >= 1)) throw new HttpError(400, 'Invalid quantity');
    wanted.set(String(it.productId), (wanted.get(String(it.productId)) || 0) + qty);
  }

  
  const reserved = [];
  const lines = [];
  try {
    for (const [productId, qty] of wanted) {
      const p = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );
      if (!p) {
        const exists = await Product.findById(productId);
        throw new HttpError(
          400,
          exists ? `Only ${exists.stock} left of "${exists.name}"` : 'A product in your cart no longer exists'
        );
      }
      reserved.push({ productId, qty });
      
      lines.push({ productId: p._id, name: p.name, image: p.image, price: p.price, qty });
    }
    const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
    const order = await Order.create({
      userId: req.user._id,
      userName: req.user.name,
      items: lines,
      total,
      shipping: s,
    });
    res.status(201).json(order);
  } catch (err) {
    
    for (const r of reserved) await Product.updateOne({ _id: r.productId }, { $inc: { stock: r.qty } });
    throw err;
  }
});

router.get('/', auth, async (req, res) => {
  const filter = req.user.role === 'admin' && req.query.all === '1' ? {} : { userId: req.user._id };
  res.json(await Order.find(filter).sort({ createdAt: -1 }));
});

router.patch('/:id/status', auth, adminOnly, async (req, res) => {
  if (!STATUSES.includes(req.body.status)) throw new HttpError(400, 'Invalid status');
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Order not found');
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
});

router.post('/:id/cancel', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Order not found');
  
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, status: 'Placed' },
    { status: 'Cancelled' },
    { new: true }
  );
  if (!order) throw new HttpError(400, 'Order not found or can no longer be cancelled');
  for (const l of order.items) await Product.updateOne({ _id: l.productId }, { $inc: { stock: l.qty } });
  res.json(order);
});

module.exports = router;
