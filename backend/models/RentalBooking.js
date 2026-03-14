const mongoose = require('mongoose');

const rentalBookingSchema = new mongoose.Schema({
  rentalListing: { type: mongoose.Schema.Types.ObjectId, ref: 'RentalListing', required: true },
  renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  duration: { type: Number, required: true },
  durationType: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'daily' },
  totalPrice: { type: Number, required: true },
  securityDeposit: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'active', 'returned', 'cancelled'], default: 'pending' },
  depositRefunded: { type: Boolean, default: false },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('RentalBooking', rentalBookingSchema);
