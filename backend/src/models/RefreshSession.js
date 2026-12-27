const mongoose = require('mongoose');
const refreshSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
  rememberMe: { type: Boolean, default: false },
  userAgent: { type: String, maxlength: 500 },
  ipAddress: { type: String, maxlength: 80 },
}, { timestamps: true });
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.model('RefreshSession', refreshSessionSchema);
