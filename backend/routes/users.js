const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// ─── GET /api/users/roommates — Suggest roommates by field ───
router.get('/roommates', protect, restrictTo('tenant'), async (req, res) => {
  try {
    const roommates = await User.find({
      _id: { $ne: req.user._id },
      role: 'tenant',
      field: req.user.field,
      isVerified: true,
      isBanned: false
    }).select('name field bio profileImage preferences').limit(10);
    res.json({ roommates, userField: req.user.field });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/users/profile-image ──────────────────────────
router.patch('/profile-image', protect, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });
    const imageUrl = req.file.path || req.file.secure_url || `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(req.user._id, { profileImage: imageUrl }, { new: true });
    res.json({ user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── GET /api/users/:id — Public user profile ────────────────
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('name field bio profileImage isVerified role');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
