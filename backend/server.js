require('dotenv').config();
require('express-async-errors'); // lets async route handlers throw errors safely
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');

const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');

const PORT = process.env.PORT || 5000;
const app = express();

app.set('trust proxy', 1); // Render runs behind a proxy
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : true,
  })
);
app.use(express.json({ limit: '1mb' }));

// serves the frontend too, so http://localhost:5000 works locally
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
// the frontend asks for /api/categories, so expose it at that path as well
app.get('/api/categories', async (req, res) => res.json((await Product.distinct('category')).sort()));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found' }));

// central error handler
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

async function seed() {
  const email = (process.env.ADMIN_EMAIL || 'admin@shop.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  if (!(await User.findOne({ role: 'admin' }))) {
    await User.create({ name: 'Admin', email, password: await bcrypt.hash(password, 10), role: 'admin' });
    console.log(`Admin created: ${email} / ${password}`);
  }
  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany([
      { name: 'Wireless Headphones', price: 1999, category: 'Audio', image: 'images/headphones.png', stock: 25, description: 'Over-ear Bluetooth headphones with deep bass, noise isolation and 30 hours of battery life.' },
      { name: 'Laptop', price: 55999, category: 'Computers', image: 'images/laptop.png', stock: 10, description: '15.6" laptop with a fast SSD, 16GB RAM and a full-HD display. Great for work and study.' },
      { name: 'Smartphone', price: 15999, category: 'Mobiles', image: 'images/phone.png', stock: 40, description: '6.5" AMOLED smartphone with a 50MP camera and all-day battery.' },
      { name: 'Studio Headphones', price: 4499, category: 'Audio', image: 'images/headphones.png', stock: 12, description: 'Wired studio monitor headphones with a flat, accurate sound.' },
      { name: 'Ultrabook', price: 74999, category: 'Computers', image: 'images/laptop.png', stock: 6, description: 'Thin and light 14" ultrabook with a long-lasting battery.' },
      { name: 'Budget Phone', price: 8999, category: 'Mobiles', image: 'images/phone.png', stock: 30, description: 'Reliable everyday smartphone with a large battery.' },
    ]);
    console.log('Sample products added');
  }
}

connectDB()
  .then(seed)
  .then(() => app.listen(PORT, () => console.log(`Shop running at http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Startup failed:', err.message);
    process.exit(1);
  });
