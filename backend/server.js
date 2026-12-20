require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const Vehicle = require('./models/Vehicle');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

// Public portfolio demo: serve the fleet catalogue only.
// Booking and fleet-management endpoints are intentionally unavailable.
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Wheelz',
    mode: 'portfolio-demo',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const isValidVehicleParam = value => /^[a-z0-9-]+$/i.test(value);
const findVehicleByParam = async param => {
  if (mongoose.Types.ObjectId.isValid(param)) {
    const byObjectId = await Vehicle.findById(param).lean();
    if (byObjectId) return byObjectId;
  }
  return Vehicle.findOne({ id: param }).lean();
};

// Read-only public catalogue.
app.get('/api/vehicles', async (req, res) => {
  try {
    const { category, pickup, gearbox, type, maxRate } = req.query;
    const filter = {};

    if (pickup) filter.point = pickup;
    if (gearbox) filter.gearbox = gearbox;
    if (type) filter.type = type;
    if (maxRate && Number.isFinite(Number(maxRate))) filter.rate = { $lte: Number(maxRate) };

    if (category === 'city') {
      filter.seats = { $lte: 5 };
      filter.rate = { ...(filter.rate || {}), $lt: 1700 };
    } else if (category === 'family') {
      filter.seats = { $gte: 5 };
    } else if (category === 'suv') {
      filter.image = { $regex: /suv|crossover/i };
    } else if (category === 'driver') {
      filter.driver = true;
    }

    const vehicles = await Vehicle.find(filter)
      .select('-__v')
      .sort({ createdAt: 1 })
      .lean();
    res.set('Cache-Control', 'public, max-age=60');
    res.json(vehicles);
  } catch (err) {
    console.error('Vehicle catalogue read failed:', err.message);
    res.status(500).json({ error: 'Vehicle catalogue is temporarily unavailable.' });
  }
});

app.get('/api/vehicles/:id', async (req, res) => {
  if (!isValidVehicleParam(req.params.id)) {
    return res.status(400).json({ error: 'Invalid vehicle ID.' });
  }
  try {
    const vehicle = await findVehicleByParam(req.params.id);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found.' });
    res.json(vehicle);
  } catch (err) {
    res.status(400).json({ error: 'Invalid vehicle ID.' });
  }
});

// All mutations and booking access are disabled in this public showcase.
app.all(['/api/bookings', '/api/bookings/*', '/api/vehicles', '/api/vehicles/*'], (req, res) => {
  res.status(403).json({
    error: 'This is a read-only portfolio demo. Booking and fleet-management actions are disabled.'
  });
});

// Keep the fleet administration page inaccessible even if its URL is guessed.
app.get('/manage.html', (req, res) => {
  res.status(404).send('This page is not available in the public portfolio demo.');
});

app.use(express.static(path.join(__dirname, '..', 'frontend'), {
  dotfiles: 'deny',
  index: 'index.html',
  maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found.' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' });
  }
  console.error('Unhandled request error:', err.message);
  res.status(500).json({ error: 'Unexpected server error.' });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('MONGO_URI is required. Set it in the deployment environment.');
  process.exit(1);
}

mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 10000
}).then(() => {
  console.log('Connected to MongoDB');
  app.listen(PORT, '0.0.0.0', () => console.log(`Wheelz portfolio demo listening on port ${PORT}`));
}).catch(err => {
  console.error('MongoDB connection error:', err.message);
  process.exit(1);
});
