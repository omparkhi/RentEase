const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const { protect, restrictTo } = require('../middleware/auth');

// ─── POST /api/bookings — Tenant sends booking request ────────
router.post('/', protect, restrictTo('tenant'), async (req, res) => {
  try {
    const { propertyId, message, moveInDate, duration } = req.body;

    const property = await Property.findById(propertyId);
    if (!property) return res.status(404).json({ error: 'Property not found.' });
    if (!property.isActive || property.status !== 'approved') {
      return res.status(400).json({ error: 'Property is not available.' });
    }

    // Prevent duplicate active requests
    const existing = await Booking.findOne({
      tenant: req.user._id,
      property: propertyId,
      status: 'pending'
    });
    if (existing) return res.status(400).json({ error: 'You already have a pending request for this property.' });

    const booking = await Booking.create({
      tenant: req.user._id,
      property: propertyId,
      owner: property.owner,
      message,
      moveInDate,
      duration: duration || 11
    });

    await booking.populate(['tenant', 'property', 'owner']);

    // ADD THIS after populate
    req.io.to(booking.owner._id.toString()).emit('notification', {
      type: 'NEW_BOOKING',
      message: `New booking request for "${booking.property.title}" from ${booking.tenant.name}`,
      bookingId: booking._id,
      timestamp: new Date()
    });

    // Also notify admin room
    req.io.to('admin').emit('notification', {
      type: 'NEW_BOOKING',
      message: `New booking request from ${booking.tenant.name}`,
      timestamp: new Date()
    });

    res.status(201).json({ booking });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── GET /api/bookings/my — Tenant's bookings ────────────────
router.get('/my', protect, restrictTo('tenant'), async (req, res) => {
  try {
    const bookings = await Booking.find({ tenant: req.user._id })
      .sort({ createdAt: -1 })
      .populate('property', 'title address city pricePerMonth images bhk')
      .populate('owner', 'name email phone');
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/bookings/incoming — Owner's incoming requests ───
router.get('/incoming', protect, restrictTo('owner', 'admin'), async (req, res) => {
  try {
    const query = req.user.role === 'admin' ? {} : { owner: req.user._id };
    const bookings = await Booking.find(query)
      .sort({ createdAt: -1 })
      .populate('tenant', 'name email phone field isVerified')
      .populate('property', 'title address city pricePerMonth bhk');
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/bookings/:id/respond — Owner responds ────────
router.patch('/:id/respond', protect, restrictTo('owner', 'admin'), async (req, res) => {
  try {
    const { status, ownerResponse } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use approved or rejected.' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    booking.status = status;
    if (ownerResponse) booking.ownerResponse = ownerResponse;
    await booking.save();
    await booking.populate(['tenant', 'property', 'owner']);

    // ADD THIS after populate
req.io.to(booking.tenant._id.toString()).emit('notification', {
  type: status === 'approved' ? 'BOOKING_APPROVED' : 'BOOKING_REJECTED',
  message: `Your booking for "${booking.property.title}" was ${status}`,
  bookingId: booking._id,
  timestamp: new Date()
});
req.io.to('admin').emit('notification', {
  type: 'BOOKING_RESPONDED',
  message: `Booking ${status} by ${booking.owner.name}`,
  timestamp: new Date()
});

    res.json({ booking });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── PATCH /api/bookings/:id/cancel — Tenant cancels ─────────
router.patch('/:id/cancel', protect, restrictTo('tenant'), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.tenant.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    if (booking.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending bookings can be cancelled.' });
    }
    booking.status = 'cancelled';
    await booking.save();
    res.json({ booking });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
