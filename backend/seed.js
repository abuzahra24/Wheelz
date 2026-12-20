require('dotenv').config();
const mongoose = require('mongoose');
const Vehicle = require('./models/Vehicle');
const { vehicles } = require('./data');

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required. Set it before seeding.');
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for portfolio catalogue seeding...');

    // Only the fictional vehicle catalogue is seeded. No customer or booking data.
    await Vehicle.deleteMany({});
    const insertedVehicles = await Vehicle.insertMany(vehicles);

    console.log(`Seeded ${insertedVehicles.length} fictional demo vehicles.`);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

seed();
