const mongoose = require('mongoose');

const agreementSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  pdfUrl: { type: String },
  terms: { type: String },
  rentAmount: { type: Number, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  securityDeposit: { type: Number },
  signedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Agreement', agreementSchema);
