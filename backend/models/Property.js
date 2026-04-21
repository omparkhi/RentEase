const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  location: {
    lat: { type: Number },
    lng: { type: Number }
  },
  pricePerMonth: { type: Number, required: true },
  bhk: { type: Number, required: true, enum: [1, 2, 3, 4, 5] },
  fieldTag: {
    type: String,
    enum: ['Engineering', 'MBBS', 'Law', 'MBA', 'Arts', 'Commerce', 'Science', 'Any', 'Other'],
    default: 'Any'
  },
  images: [{ type: String }],
  amenities: [{
    type: String,
    enum: ['WiFi', 'Parking', 'AC', 'Furnished', 'Kitchen', 'Laundry', 'Security', 'Power Backup']
  }],
  furnished: { type: Boolean, default: false },
  availableFrom: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
  isApproved: { type: Boolean, default: false }, // Admin approval required
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'paused'],
    default: 'pending'
  }
}, { timestamps: true });

// Index for search
propertySchema.index({ city: 1, fieldTag: 1, pricePerMonth: 1 });
propertySchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('Property', propertySchema);
