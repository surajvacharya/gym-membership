const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const users = [];
let nextId = 1;
const issueToken = (user) => jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@gym.local').toLowerCase();
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12) {
    throw new Error('Set ADMIN_PASSWORD to at least 12 characters in backend/.env before starting the API');
  }
  if (users.some(u => u.email === email)) return;
  users.push({ id: nextId++, name: 'Gym Admin', email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10), role: 'admin' });
}

async function register(req, res) {
  const { name, email, password } = req.body;
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || typeof password !== 'string' || password.length < 8)
    return res.status(400).json({ message: 'Name, valid email and password (8+ characters) are required' });
  const normalized = email.toLowerCase();
  if (users.some(u => u.email === normalized)) return res.status(409).json({ message: 'Email already registered' });
  const user = { id: nextId++, name: name.trim(), email: normalized, password: await bcrypt.hash(password, 10), role: 'member' };
  users.push(user);
  res.status(201).json({ token: issueToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

async function login(req, res) {
  const email = (req.body.email || '').toLowerCase();
  const user = users.find(u => u.email === email);
  if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return res.status(401).json({ message: 'Email or password is incorrect' });
  res.json({ token: issueToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

function me(req, res) {
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
}

function updateMe(req, res) {
  const name = req.body.name?.trim();
  if (!name || name.length > 60) return res.status(400).json({ message: 'Name must be between 1 and 60 characters' });
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  user.name = name;
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
}

function listMembers(req, res) {
  res.json(users.map(({ id, name, email, role }) => ({ id, name, email, role })));
}

module.exports = { users, seedAdmin, register, login, me, updateMe, listMembers };
