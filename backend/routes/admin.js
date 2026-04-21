const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Agreement = require('../models/Agreement');
const { protect, restrictTo } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// ─── POST /api/admin/create — Create initial admin (no auth needed) ─
// Only works if no admin exists yet — safe to leave open
router.post('/create', async (req, res) => {
  try {
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) return res.status(400).json({ error: 'Admin already exists.' });

    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'name, email and password are required.' });

    const admin = await User.create({ name, email, password, role: 'admin', isVerified: true });
    res.status(201).json({ message: 'Admin created successfully.', admin });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// All routes below this line are protected (admin only)
router.use(protect, restrictTo('admin'));

// ─── GET /api/admin/stats — Dashboard stats ───────────────────
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers, totalTenants, totalOwners,
      pendingVerifications, totalProperties, pendingProperties,
      approvedProperties, totalBookings, pendingBookings,
      totalAgreements
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'tenant' }),
      User.countDocuments({ role: 'owner' }),
      User.countDocuments({ isVerified: false, role: { $ne: 'admin' } }),
      Property.countDocuments(),
      Property.countDocuments({ status: 'pending' }),
      Property.countDocuments({ status: 'approved' }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'pending' }),
      Agreement.countDocuments()
    ]);

    res.json({
      users: { total: totalUsers, tenants: totalTenants, owners: totalOwners, pendingVerification: pendingVerifications },
      properties: { total: totalProperties, pending: pendingProperties, approved: approvedProperties },
      bookings: { total: totalBookings, pending: pendingBookings },
      agreements: { total: totalAgreements }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/admin/users — All users ────────────────────────
router.get('/users', async (req, res) => {
  try {
    const { role, verified, page = 1, limit = 20 } = req.query;
    const filter = { role: { $ne: 'admin' } };
    if (role) filter.role = role;
    if (verified !== undefined) filter.isVerified = verified === 'true';

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter)
    ]);
    res.json({ users, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/admin/users/:id/verify ───────────────────────
router.patch('/users/:id/verify', async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isVerified: true },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found.' });
    // ADD THIS
req.io.to(user._id.toString()).emit('notification', {
  type: 'ACCOUNT_VERIFIED',
  message: 'Your account has been verified! You can now access all features.',
  timestamp: new Date()
});
    res.json({ user, message: 'User verified successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/admin/users/:id/ban ──────────────────────────
router.patch('/users/:id/ban', async (req, res) => {
  try {
    const { ban } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: ban !== false },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user, message: `User ${user.isBanned ? 'banned' : 'unbanned'}.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/admin/properties — All properties ───────────────
router.get('/properties', async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [properties, total] = await Promise.all([
      Property.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit))
        .populate('owner', 'name email isVerified'),
      Property.countDocuments(filter)
    ]);
    res.json({ properties, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/admin/properties/:id/approve ─────────────────
router.patch('/properties/:id/approve', async (req, res) => {
  try {
    const { status } = req.body; // 'approved' or 'rejected'
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const property = await Property.findByIdAndUpdate(
      req.params.id,
      { status, isApproved: status === 'approved', isActive: status === 'approved' },
      { new: true }
    ).populate('owner', 'name email');
    if (!property) return res.status(404).json({ error: 'Property not found.' });

    // ADD THIS
req.io.to(property.owner._id.toString()).emit('notification', {
  type: status === 'approved' ? 'PROPERTY_APPROVED' : 'PROPERTY_REJECTED',
  message: `Your listing "${property.title}" has been ${status}`,
  propertyId: property._id,
  timestamp: new Date()
});

    res.json({ property, message: `Property ${status}.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/admin/properties/:id ────────────────────────
router.delete('/properties/:id', async (req, res) => {
  try {
    await Property.findByIdAndDelete(req.params.id);
    res.json({ message: 'Property removed.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/admin/bookings ──────────────────────────────────
router.get('/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find()
      .sort({ createdAt: -1 })
      .populate('tenant', 'name email')
      .populate('owner', 'name email')
      .populate('property', 'title city pricePerMonth');
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;