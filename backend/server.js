const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');
dotenv.config();

const connectDB = require('./config/db');

const app = express();

// Connect to database (only if MONGODB_URI is set)
if (process.env.MONGODB_URI) {
  connectDB();
}

// Rate limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again later.' }
});

const seedLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Seed endpoint rate limit exceeded.' }
});

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Apply general rate limiter to all API routes
app.use('/api/', apiLimiter);

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/rentals', require('./routes/rentals'));
app.use('/api/admin', require('./routes/admin'));

// Seed route (development only)
if (process.env.NODE_ENV !== 'production') {
  app.get('/api/seed', seedLimiter, async (req, res) => {
    try {
      const Category = require('./models/Category');
      const User = require('./models/User');
      const Product = require('./models/Product');
      const RentalListing = require('./models/RentalListing');

      // Create categories
      const categoryNames = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Vehicles'];
      const categories = [];
      for (const name of categoryNames) {
        const existing = await Category.findOne({ name });
        if (!existing) {
          const cat = await Category.create({ name, description: `${name} category` });
          categories.push(cat);
        } else {
          categories.push(existing);
        }
      }

      // Create admin user
      let admin = await User.findOne({ email: 'admin@loopmart.com' });
      if (!admin) {
        admin = await User.create({
          name: 'Admin User',
          email: 'admin@loopmart.com',
          password: 'admin123',
          role: 'admin'
        });
      }

      // Create seller user
      let seller = await User.findOne({ email: 'seller@loopmart.com' });
      if (!seller) {
        seller = await User.create({
          name: 'Test Seller',
          email: 'seller@loopmart.com',
          password: 'seller123',
          role: 'seller'
        });
      }

      // Create buyer user
      let buyer = await User.findOne({ email: 'buyer@loopmart.com' });
      if (!buyer) {
        buyer = await User.create({
          name: 'Test Buyer',
          email: 'buyer@loopmart.com',
          password: 'buyer123',
          role: 'buyer'
        });
      }

      // Create sample products
      const productData = [
        { title: 'Laptop Pro 15"', description: 'High-performance laptop with 16GB RAM', price: 1299, condition: 'new', stock: 10 },
        { title: 'Wireless Headphones', description: 'Noise-cancelling wireless headphones', price: 199, condition: 'new', stock: 25 },
        { title: 'Running Shoes', description: 'Comfortable running shoes size 10', price: 89, condition: 'used', stock: 3 },
        { title: 'Novel Collection', description: 'Set of 5 bestselling novels', price: 45, condition: 'used', stock: 8 },
      ];
      for (const pd of productData) {
        const existing = await Product.findOne({ title: pd.title });
        if (!existing) {
          await Product.create({
            ...pd,
            category: categories[0]._id,
            seller: seller._id,
            status: 'approved'
          });
        }
      }

      // Create sample rental listings
      const rentalData = [
        { title: 'Mountain Bike', description: 'Trek mountain bike in great condition', pricePerDay: 25, pricePerWeek: 150, securityDeposit: 100, condition: 'good' },
        { title: 'DSLR Camera', description: 'Canon DSLR camera with lenses', pricePerDay: 50, pricePerWeek: 300, pricePerMonth: 1000, securityDeposit: 300, condition: 'excellent' },
        { title: 'Camping Tent', description: '4-person camping tent', pricePerDay: 15, pricePerWeek: 80, securityDeposit: 50, condition: 'good' },
      ];
      for (const rd of rentalData) {
        const existing = await RentalListing.findOne({ title: rd.title });
        if (!existing) {
          await RentalListing.create({
            ...rd,
            category: categories[4]._id,
            owner: seller._id,
            status: 'approved'
          });
        }
      }

      res.json({
        message: 'Seed data created successfully',
        credentials: {
          admin: { email: 'admin@loopmart.com', password: 'admin123' },
          seller: { email: 'seller@loopmart.com', password: 'seller123' },
          buyer: { email: 'buyer@loopmart.com', password: 'buyer123' }
        }
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  });
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Catch-all route for frontend SPA (serve index.html for non-API routes)
const staticLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 1000, standardHeaders: true, legacyHeaders: false });
app.get('*', staticLimiter, (req, res) => {
  if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
  } else {
    res.status(404).json({ message: 'Not found' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`LoopMart server running on port ${PORT}`);
});

module.exports = app;
