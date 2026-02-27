const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// In-memory store (use DB in production)
const potholes = [];
const users = new Map();

// Haversine distance in metres
function distanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function generateComplaintNumber(pincode) {
  const prefix = pincode.startsWith('56') ? 'BBMP' : pincode.startsWith('40') ? 'BMC' : pincode.startsWith('11') ? 'NDMC' : 'PWD';
  const year = new Date().getFullYear();
  const num = String(Math.floor(10000 + Math.random() * 90000));
  return `${prefix}-${year}-${num}`;
}

// Seed with mock-like data so city rankings work out of the box
const seedPotholes = [
  { id: '1', location: 'MG Road, Bangalore', latitude: 12.9716, longitude: 77.5946, pincode: '560001', severity: 'high', status: 'in-progress', reportedDate: '2026-02-20', complaintNumber: 'BBMP-2026-10234', userId: 'user-1' },
  { id: '2', location: 'Brigade Road, Bangalore', latitude: 12.9698, longitude: 77.6062, pincode: '560001', severity: 'medium', status: 'fixed', reportedDate: '2026-02-15', fixedDate: '2026-02-25', complaintNumber: 'BBMP-2026-10198', userId: 'user-1' },
  { id: '3', location: 'Marine Drive, Mumbai', latitude: 18.9432, longitude: 72.8236, pincode: '400002', severity: 'high', status: 'reported', reportedDate: '2026-02-25', complaintNumber: 'BMC-2026-45621', userId: 'user-1' },
  { id: '4', location: 'Connaught Place, Delhi', latitude: 28.6315, longitude: 77.2167, pincode: '110001', severity: 'low', status: 'acknowledged', reportedDate: '2026-02-22', complaintNumber: 'NDMC-2026-78912', userId: 'user-1' },
];
const cityNames = { '400002': 'Mumbai Central', '560001': 'Bangalore CBD', '110001': 'New Delhi Central', '600001': 'Chennai Central', '700001': 'Kolkata CBD', '500001': 'Hyderabad Central' };
seedPotholes.forEach((p) => potholes.push(p));

// GET /api/potholes/nearby?lat=&lng=&radiusMeters=50
app.get('/api/potholes/nearby', (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const radius = Math.min(parseInt(req.query.radiusMeters, 10) || 50, 200);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'lat and lng required' });
  }
  const nearby = potholes
    .map((p) => ({
      ...p,
      distanceMeters: Math.round(distanceMeters(lat, lng, p.latitude, p.longitude)),
    }))
    .filter((p) => p.distanceMeters <= radius)
    .map(({ id, location, pincode, status, complaintNumber, distanceMeters }) => ({
      id,
      location,
      pincode,
      status,
      complaintNumber,
      distanceMeters,
    }));
  res.json(nearby);
});

// POST /api/potholes — create report (we raise complaint on their behalf)
app.post('/api/potholes', (req, res) => {
  const { location, latitude, longitude, pincode, severity, userId } = req.body;
  if (!location || latitude == null || longitude == null || !pincode || !severity) {
    return res.status(400).json({ error: 'location, latitude, longitude, pincode, severity required' });
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  const radius = 50;
  const existingNearby = potholes
    .map((p) => ({ ...p, distanceMeters: distanceMeters(lat, lng, p.latitude, p.longitude) }))
    .filter((p) => p.distanceMeters <= radius)
    .map(({ id, location: loc, pincode: pin, status, complaintNumber, distanceMeters }) => ({
      id,
      location: loc,
      pincode: pin,
      status,
      complaintNumber,
      distanceMeters: Math.round(distanceMeters),
    }));

  const id = 'p-' + Date.now();
  const reportedDate = new Date().toISOString().slice(0, 10);
  const complaintNumber = generateComplaintNumber(String(pincode));
  const pothole = {
    id,
    location: String(location),
    latitude: lat,
    longitude: lng,
    pincode: String(pincode),
    severity,
    status: 'reported',
    reportedDate,
    complaintNumber,
    userId: userId || null,
  };
  potholes.push(pothole);

  res.status(201).json({
    pothole: {
      id: pothole.id,
      location: pothole.location,
      pincode: pothole.pincode,
      severity: pothole.severity,
      status: pothole.status,
      reportedDate: pothole.reportedDate,
      complaintNumber: pothole.complaintNumber,
    },
    existingNearby,
  });
});

// GET /api/potholes?userId=
app.get('/api/potholes', (req, res) => {
  const userId = req.query.userId;
  const list = userId ? potholes.filter((p) => p.userId === userId) : potholes;
  res.json(list);
});

// PATCH /api/potholes/:id — e.g. mark fixed (from app: "pothole resolved")
app.patch('/api/potholes/:id', (req, res) => {
  const p = potholes.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (req.body.status === 'fixed') {
    p.status = 'fixed';
    p.fixedDate = (req.body.fixedDate || new Date().toISOString().slice(0, 10));
  }
  if (req.body.status) p.status = req.body.status;
  res.json(p);
});

// GET /api/city-rankings — aggregate by pincode
app.get('/api/city-rankings', (req, res) => {
  const byPincode = {};
  for (const p of potholes) {
    if (!byPincode[p.pincode]) {
      byPincode[p.pincode] = {
        pincode: p.pincode,
        cityName: cityNames[p.pincode] || `Pincode ${p.pincode}`,
        totalPotholes: 0,
        fixed: 0,
        inProgress: 0,
        reported: 0,
        avgFixTime: 14,
        fixVelocity: 10,
      };
    }
    const c = byPincode[p.pincode];
    c.totalPotholes++;
    if (p.status === 'fixed') c.fixed++;
    else if (p.status === 'in-progress') c.inProgress++;
    else c.reported++;
  }
  const list = Object.values(byPincode)
    .sort((a, b) => b.totalPotholes - a.totalPotholes)
    .map((c, i) => ({ ...c, rank: i + 1 }));
  res.json(list);
});

// POST /api/users — store only basic user info
app.post('/api/users', (req, res) => {
  const { id, displayName, email, createdAt } = req.body;
  if (!id) return res.status(400).json({ error: 'id required' });
  users.set(id, { id, displayName, email, createdAt: createdAt || new Date().toISOString() });
  res.status(201).json({ id });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`PotholeWatch API at http://localhost:${PORT}`);
});
