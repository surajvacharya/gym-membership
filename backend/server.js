require('dotenv').config();
const express = require('express');
const cors = require('cors');
const api = require('./routes/api');
const { seedAdmin } = require('./controllers/authController');
const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use((req, res, next) => { console.log(`${new Date().toISOString()} ${req.method} ${req.path}`); next(); });
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'gym-membership-api' }));
app.use('/api', api);
app.use((req, res) => res.status(404).json({ message: 'Endpoint not found' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ message: 'Internal server error' }); });

const port = Number(process.env.PORT || 5000);
seedAdmin().then(() => app.listen(port, () => console.log(`Gym API running at http://localhost:${port}`)));
