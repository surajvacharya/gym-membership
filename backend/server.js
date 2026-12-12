require('dotenv').config();
const express = require('express');
const cors = require('cors');
const api = require('./routes/api');
const { seedAdmin } = require('./controllers/authController');
const app = express();

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');
const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  const clean = normalizeOrigin(origin);
  if (configuredOrigins.includes('*')) return true;
  if (configuredOrigins.length > 0) return configuredOrigins.includes(clean);
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)) return true;
  if (process.env.RENDER && /^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(clean)) return true;
  return false;
}

app.use(cors({
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(null, false);
  }
}));
app.use(express.json());
app.use((req, res, next) => { console.log(`${new Date().toISOString()} ${req.method} ${req.path}`); next(); });
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'gym-membership-api' }));
app.use('/api', api);
app.use((req, res) => res.status(404).json({ message: 'Endpoint not found' }));
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON payload' });
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

const port = Number(process.env.PORT || 5000);
if (require.main === module) {
  seedAdmin().then(() => app.listen(port, () => console.log(`Gym API running at http://localhost:${port}`)));
}

module.exports = app;
