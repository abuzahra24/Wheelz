const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  provider: { type: String, required: true, trim: true },
  type: { type: String, required: true, enum: ['agency', 'host'], default: 'agency' },
  point: { type: String, required: true, enum: ['sidi-gaber', 'san-stefano', 'borg-el-arab'], default: 'sidi-gaber' },
  gearbox: { type: String, required: true, enum: ['automatic', 'manual'], default: 'automatic' },
  seats: { type: Number, required: true, min: 2, max: 12 },
  doors: { type: Number, required: true, min: 2, max: 5, default: 4 },
  rate: { type: Number, required: true, min: 100 },
  deposit: { type: Number, required: true, min: 0, default: 0 },
  km: { type: Number, required: true, min: 50, default: 150 },
  rating: { type: Number, default: 4.8, min: 0, max: 5 },
  count: { type: Number, default: 1, min: 0 },
  driver: { type: Boolean, default: false },
  includedDriver: { type: Boolean, default: false },
  image: { type: String, required: true, default: 'car-compact-silver' },
  licence: { type: Number, required: true, min: 1, default: 1 }
}, { timestamps: true });

module.exports = mongoose.model('Vehicle', vehicleSchema);