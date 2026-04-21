const express = require('express');
const router = express.Router();
const Agreement = require('../models/Agreement');
const Booking = require('../models/Booking');
const { protect } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

// ─── POST /api/agreements/generate — Generate agreement PDF ──
router.post('/generate', protect, async (req, res) => {
  try {
    const { bookingId, startDate, endDate, securityDeposit, terms } = req.body;

    const booking = await Booking.findById(bookingId)
      .populate('tenant', 'name email phone')
      .populate('owner', 'name email phone')
      .populate('property', 'title address city pricePerMonth bhk');

    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.status !== 'approved') {
      return res.status(400).json({ error: 'Booking must be approved before generating agreement.' });
    }

    // Check authorization
    const userId = req.user._id.toString();
    if (
      booking.tenant._id.toString() !== userId &&
      booking.owner._id.toString() !== userId &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    // Check if agreement already exists
    let agreement = await Agreement.findOne({ booking: bookingId });
    if (agreement) {
      return res.json({ agreement });
    }

    // Create agreement record (PDF generated on frontend using jsPDF)
    agreement = await Agreement.create({
      booking: bookingId,
      tenant: booking.tenant._id,
      owner: booking.owner._id,
      property: booking.property._id,
      rentAmount: booking.property.pricePerMonth,
      startDate,
      endDate,
      securityDeposit: securityDeposit || booking.property.pricePerMonth * 2,
      terms: terms || getDefaultTerms(booking)
    });

    await agreement.populate([
      { path: 'tenant', select: 'name email phone' },
      { path: 'owner', select: 'name email phone' },
      { path: 'property', select: 'title address city pricePerMonth bhk' }
    ]);

    res.status(201).json({ agreement });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── GET /api/agreements/booking/:bookingId ───────────────────
router.get('/booking/:bookingId', protect, async (req, res) => {
  try {
    const agreement = await Agreement.findOne({ booking: req.params.bookingId })
      .populate('tenant', 'name email phone')
      .populate('owner', 'name email phone')
      .populate('property', 'title address city pricePerMonth bhk');

    if (!agreement) return res.status(404).json({ error: 'Agreement not found.' });
    res.json({ agreement });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/agreements/my — Get all user's agreements ──────
router.get('/my', protect, async (req, res) => {
  try {
    const query = req.user.role === 'tenant'
      ? { tenant: req.user._id }
      : { owner: req.user._id };

    const agreements = await Agreement.find(query)
      .sort({ createdAt: -1 })
      .populate('tenant', 'name email')
      .populate('owner', 'name email')
      .populate('property', 'title address city');

    res.json({ agreements });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Default terms template ───────────────────────────────────
function getDefaultTerms(booking) {
  return `
RENTAL AGREEMENT TERMS AND CONDITIONS

1. PAYMENT: Rent of ₹${booking.property.pricePerMonth}/month is due on the 1st of each month.
2. SECURITY DEPOSIT: A security deposit of ₹${booking.property.pricePerMonth * 2} is payable before move-in.
3. MAINTENANCE: The tenant is responsible for minor repairs up to ₹500. Major repairs are the owner's responsibility.
4. UTILITIES: Electricity, water, and internet bills are to be paid by the tenant separately.
5. NOTICE PERIOD: Either party must give 30 days written notice before vacating/terminating.
6. SUBLETTING: Subletting the property is strictly prohibited without written consent.
7. DAMAGE: The tenant is liable for any damage caused beyond normal wear and tear.
8. PETS: Pets are not allowed unless explicitly agreed in writing.
9. GUESTS: Overnight guests staying more than 7 days require owner's prior consent.
10. GOVERNING LAW: This agreement is governed by the laws of India.
  `.trim();
}

module.exports = router;
