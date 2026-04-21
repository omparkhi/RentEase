const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  message: { type: String, trim: true },
  ownerResponse: { type: String, trim: true },
  moveInDate: { type: Date },
  duration: { type: Number, default: 11 }, // months
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
