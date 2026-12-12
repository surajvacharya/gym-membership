const plans = [
  { id: 'monthly', name: 'Monthly', durationDays: 30, price: 2999 },
  { id: 'quarterly', name: 'Quarterly', durationDays: 90, price: 7999 },
  { id: 'annual', name: 'Annual', durationDays: 365, price: 24999 }
];
const memberships = [];
let nextId = 1;

function listPlans(req, res) { res.json(plans); }
function stats(req, res) {
  res.json({ totalMembers: require('./authController').users.filter(u => u.role === 'member').length,
    totalMemberships: memberships.length,
    pending: memberships.filter(m => m.status === 'pending').length,
    active: memberships.filter(m => m.status === 'active').length,
    rejected: memberships.filter(m => m.status === 'rejected').length,
    plans: plans.length });
}
function list(req, res) {
  const rows = req.user.role === 'admin' ? memberships : memberships.filter(m => m.memberId === req.user.id);
  res.json(rows);
}
function create(req, res) {
  const { planId } = req.body || {};
  const plan = plans.find(p => p.id === planId);
  if (!plan) return res.status(400).json({ message: 'Select monthly, quarterly or annual plan' });
  const currentUser = require('./authController').users.find(u => u.id === req.user.id);
  const memberName = currentUser?.name || req.user.name;
  const memberEmail = currentUser?.email || req.user.email;
  const membership = { id: nextId++, memberId: req.user.id, memberName, memberEmail, planId: plan.id, planName: plan.name, price: plan.price, status: 'pending', createdAt: new Date().toISOString() };
  memberships.unshift(membership);
  res.status(201).json(membership);
}
function get(req, res) {
  const m = memberships.find(x => x.id === Number(req.params.id));
  if (!m) return res.status(404).json({ message: 'Membership not found' });
  if (req.user.role !== 'admin' && m.memberId !== req.user.id) return res.status(403).json({ message: 'You can only view your memberships' });
  res.json(m);
}
function updateStatus(req, res) {
  const m = memberships.find(x => x.id === Number(req.params.id));
  if (!m) return res.status(404).json({ message: 'Membership not found' });
  const { status } = req.body || {};
  if (!['active', 'rejected', 'expired'].includes(status)) return res.status(400).json({ message: 'Status must be active, rejected or expired' });
  m.status = status;
  m.updatedAt = new Date().toISOString();
  res.json(m);
}
function updatePlan(req, res) {
  const m = memberships.find(x => x.id === Number(req.params.id));
  if (!m) return res.status(404).json({ message: 'Membership not found' });
  if (req.user.role !== 'admin' && m.memberId !== req.user.id) return res.status(403).json({ message: 'You can only update your memberships' });
  if (m.status !== 'pending') return res.status(409).json({ message: 'Only pending memberships can change plan' });
  const { planId } = req.body || {};
  const plan = plans.find(p => p.id === planId);
  if (!plan) return res.status(400).json({ message: 'Select monthly, quarterly or annual plan' });
  m.planId = plan.id; m.planName = plan.name; m.price = plan.price; m.updatedAt = new Date().toISOString();
  res.json(m);
}
function renew(req, res) {
  const m = memberships.find(x => x.id === Number(req.params.id));
  if (!m) return res.status(404).json({ message: 'Membership not found' });
  if (req.user.role !== 'admin' && m.memberId !== req.user.id) return res.status(403).json({ message: 'You can only renew your memberships' });
  const plan = plans.find(p => p.id === m.planId);
  if (!plan) return res.status(400).json({ message: 'Membership plan is no longer available' });
  const currentUser = require('./authController').users.find(u => u.id === m.memberId);
  const renewal = { id: nextId++, memberId: m.memberId, memberName: currentUser?.name || m.memberName, memberEmail: currentUser?.email || m.memberEmail, planId: plan.id, planName: plan.name, price: plan.price, status: 'pending', createdAt: new Date().toISOString(), renewalOf: m.id };
  memberships.unshift(renewal);
  res.status(201).json(renewal);
}
function remove(req, res) {
  const i = memberships.findIndex(x => x.id === Number(req.params.id));
  if (i < 0) return res.status(404).json({ message: 'Membership not found' });
  if (req.user.role !== 'admin' && memberships[i].memberId !== req.user.id) return res.status(403).json({ message: 'You can only cancel your memberships' });
  memberships.splice(i, 1);
  res.json({ message: 'Membership cancelled' });
}
module.exports = { listPlans, stats, list, create, get, updatePlan, renew, updateStatus, remove };
