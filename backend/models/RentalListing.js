const mongoose = require('mongoose');

const rentalListingSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  pricePerDay: { type: Number, required: true, min: 0 },
  pricePerWeek: { type: Number, min: 0 },
  pricePerMonth: { type: Number, min: 0 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  images: [{ type: String }],
  securityDeposit: { type: Number, required: true, min: 0 },
  condition: { type: String },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  isAvailable: { type: Boolean, default: true },
  bookedDates: [{
    startDate: { type: Date },
    endDate: { type: Date }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('RentalListing', rentalListingSchema);
