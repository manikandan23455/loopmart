const express = require('express');
const router = express.Router();
const RentalListing = require('../models/RentalListing');
const RentalBooking = require('../models/RentalBooking');
const { protect } = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const upload = require('../middleware/upload');

// GET /api/rentals/bookings/my-bookings - must be before /:id
router.get('/bookings/my-bookings', protect, async (req, res) => {
  try {
    const bookings = await RentalBooking.find({ renter: req.user._id })
      .populate('rentalListing', 'title images pricePerDay')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/rentals
router.get('/', async (req, res) => {
  try {
    const { category, minPrice, maxPrice, q } = req.query;
    let query = { status: 'approved', isAvailable: true };
    if (category) query.category = category;
    if (q) query.title = { $regex: q, $options: 'i' };
    if (minPrice || maxPrice) {
      query.pricePerDay = {};
      if (minPrice) query.pricePerDay.$gte = Number(minPrice);
      if (maxPrice) query.pricePerDay.$lte = Number(maxPrice);
    }
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;
    const total = await RentalListing.countDocuments(query);
    const rentals = await RentalListing.find(query)
      .populate('category', 'name')
      .populate('owner', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    res.json({ rentals, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/rentals/:id
router.get('/:id', async (req, res) => {
  try {
    const rental = await RentalListing.findById(req.params.id)
      .populate('category', 'name')
      .populate('owner', 'name email phone');
    if (!rental) return res.status(404).json({ message: 'Rental listing not found' });
    res.json(rental);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/rentals
router.post('/', protect, roleCheck('seller', 'admin'), upload.array('images', 5), async (req, res) => {
  try {
    const { title, description, pricePerDay, pricePerWeek, pricePerMonth, category, securityDeposit, condition } = req.body;
    const images = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];
    const rental = await RentalListing.create({
      title, description, pricePerDay, pricePerWeek, pricePerMonth,
      category, owner: req.user._id, images, securityDeposit, condition
    });
    res.status(201).json(rental);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/rentals/:id
router.put('/:id', protect, upload.array('images', 5), async (req, res) => {
  try {
    const rental = await RentalListing.findById(req.params.id);
    if (!rental) return res.status(404).json({ message: 'Rental not found' });
    if (rental.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const updates = { ...req.body };
    if (req.files && req.files.length > 0) {
      updates.images = req.files.map(f => `/uploads/${f.filename}`);
    }
    if (req.user.role !== 'admin') delete updates.status;
    const updated = await RentalListing.findByIdAndUpdate(req.params.id, updates, { new: true });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/rentals/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const rental = await RentalListing.findById(req.params.id);
    if (!rental) return res.status(404).json({ message: 'Rental not found' });
    if (rental.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await RentalListing.findByIdAndDelete(req.params.id);
    res.json({ message: 'Rental listing deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/rentals/:id/book
router.post('/:id/book', protect, async (req, res) => {
  try {
    const { startDate, endDate, durationType, notes } = req.body;
    const rental = await RentalListing.findById(req.params.id);
    if (!rental || !rental.isAvailable || rental.status !== 'approved') {
      return res.status(400).json({ message: 'Rental not available' });
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffMs = end - start;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays < 1) return res.status(400).json({ message: 'Invalid dates' });
    let totalPrice;
    if (durationType === 'monthly' && rental.pricePerMonth) {
      const months = Math.ceil(diffDays / 30);
      totalPrice = months * rental.pricePerMonth;
    } else if (durationType === 'weekly' && rental.pricePerWeek) {
      const weeks = Math.ceil(diffDays / 7);
      totalPrice = weeks * rental.pricePerWeek;
    } else {
      totalPrice = diffDays * rental.pricePerDay;
    }
    const booking = await RentalBooking.create({
      rentalListing: rental._id,
      renter: req.user._id,
      startDate: start,
      endDate: end,
      duration: diffDays,
      durationType: durationType || 'daily',
      totalPrice,
      securityDeposit: rental.securityDeposit,
      notes
    });
    rental.bookedDates.push({ startDate: start, endDate: end });
    await rental.save();
    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/rentals/bookings/:bookingId/return
router.put('/bookings/:bookingId/return', protect, async (req, res) => {
  try {
    const booking = await RentalBooking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.renter.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    booking.status = 'returned';
    booking.depositRefunded = true;
    await booking.save();
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
