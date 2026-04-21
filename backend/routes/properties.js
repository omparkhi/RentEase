const express = require('express');
const router = express.Router();
const Property = require('../models/Property');
const { protect, restrictTo, mustBeVerified } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// ─── GET /api/properties — Public search with filters ────────
router.get('/', async (req, res) => {
  try {
    const {
      city, field, minPrice, maxPrice, bhk,
      page = 1, limit = 12, sort = 'createdAt'
    } = req.query;

    const filter = { isActive: true, status: 'approved' };
    if (city) filter.city = { $regex: city, $options: 'i' };
    if (field && field !== 'Any') filter.fieldTag = { $in: [field, 'Any'] };
    if (bhk) filter.bhk = Number(bhk);
    if (minPrice || maxPrice) {
      filter.pricePerMonth = {};
      if (minPrice) filter.pricePerMonth.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerMonth.$lte = Number(maxPrice);
    }

    const sortMap = {
      'createdAt': { createdAt: -1 },
      'price_asc': { pricePerMonth: 1 },
      'price_desc': { pricePerMonth: -1 }
    };
    const sortObj = sortMap[sort] || { createdAt: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const [properties, total] = await Promise.all([
      Property.find(filter).sort(sortObj).skip(skip).limit(Number(limit)).populate('owner', 'name email phone field'),
      Property.countDocuments(filter)
    ]);

    res.json({ properties, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/properties/:id — Single property ───────────────
router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate('owner', 'name email phone field isVerified');
    if (!property) return res.status(404).json({ error: 'Property not found.' });
    res.json({ property });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/properties — Owner creates listing ────────────
router.post('/', protect, mustBeVerified, restrictTo('owner', 'admin'), upload.array('images', 5), async (req, res) => {
  try {
    const {
      title, description, address, city, lat, lng,
      pricePerMonth, bhk, fieldTag, amenities, furnished, availableFrom
    } = req.body;

    // Build images array
    const images = req.files ? req.files.map(f => f.path || f.secure_url || `/uploads/${f.filename}`) : [];

    const property = await Property.create({
      owner: req.user._id,
      title, description, address, city,
      location: { lat: Number(lat) || null, lng: Number(lng) || null },
      pricePerMonth: Number(pricePerMonth),
      bhk: Number(bhk),
      fieldTag: fieldTag || 'Any',
      images,
      amenities: amenities ? (Array.isArray(amenities) ? amenities : JSON.parse(amenities)) : [],
      furnished: furnished === 'true' || furnished === true,
      availableFrom: availableFrom || Date.now(),
      status: 'pending'
    });

    res.status(201).json({ property, message: 'Listing submitted for admin approval.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── PATCH /api/properties/:id — Owner updates listing ───────
router.patch('/:id', protect, restrictTo('owner', 'admin'), upload.array('images', 5), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ error: 'Property not found.' });
    if (property.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to edit this property.' });
    }

    const allowed = ['title', 'description', 'address', 'city', 'pricePerMonth', 'bhk', 'fieldTag', 'amenities', 'furnished', 'availableFrom', 'isActive'];
    allowed.forEach(k => { if (req.body[k] !== undefined) property[k] = req.body[k]; });

    if (req.body.lat && req.body.lng) {
      property.location = { lat: Number(req.body.lat), lng: Number(req.body.lng) };
    }
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(f => f.path || f.secure_url || `/uploads/${f.filename}`);
      property.images = [...property.images, ...newImages];
    }

    // Re-submit for approval if owner edits
    if (req.user.role !== 'admin') property.status = 'pending';

    await property.save();
    res.json({ property });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── DELETE /api/properties/:id ───────────────────────────────
router.delete('/:id', protect, restrictTo('owner', 'admin'), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ error: 'Property not found.' });
    if (property.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    await property.deleteOne();
    res.json({ message: 'Property deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/properties/owner/my — Owner's own listings ─────
router.get('/owner/my', protect, restrictTo('owner', 'admin'), async (req, res) => {
  try {
    const properties = await Property.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ properties });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/properties/field/suggestions — Field grouping ──
router.get('/field/suggestions', protect, async (req, res) => {
  try {
    const userField = req.user.field;
    const properties = await Property.find({
      status: 'approved',
      isActive: true,
      fieldTag: { $in: [userField, 'Any'] }
    }).limit(8).populate('owner', 'name field');
    res.json({ properties, userField });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
