const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  voucher: { type: String, required: true, unique: true, trim: true },
  carId: { type: String, required: true, trim: true },
  carName: { type: String, required: true, trim: true },
  driverName: { type: String, required: true, trim: true },
  mobile: { type: String, required: true, trim: true },
  age: { type: Number, required: true, min: 23 },
  licence: { type: Number, required: true, min: 1 },
  arrival: { type: String, default: '' },
  pickup: { type: String, required: true, default: 'sidi-gaber' },
  returnTo: { type: String, default: 'same' },
  start: { type: String, required: true },
  end: { type: String, required: true },
  extras: {
    driver: { type: Number, default: 0 },
    seat: { type: Number, default: 0 },
    mileage: { type: Number, default: 0 },
    protection: { type: Number, default: 0 }
  },
  days: { type: Number, required: true, min: 1 },
  base: { type: Number, required: true },
  fee: { type: Number, default: 0 },
  trip: { type: Number, required: true },
  deposit: { type: Number, default: 0 },
  due: { type: Number, required: true },
  mileage: { type: Number, required: true },
  status: { type: String, enum: ['upcoming', 'cancelled', 'completed'], default: 'upcoming' },
  accountEmail: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);