const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  password: { type: String, required: true, minlength: 8, select: false },
  tokenVersion: { type: Number, default: 0, select: false },
  profileImage: { type: String, default: '' },
  theme: { type: String, enum: ['mountain', 'river', 'sunset', 'ocean', 'cream', 'lavender', 'dark-forest', 'classic'], default: 'river' },
  preferences: {
    colorMode: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
    fontSize: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
    editorFont: { type: String, enum: ['serif', 'sans', 'mono'], default: 'serif' },
  },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
}, { timestamps: true });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.comparePassword = function comparePassword(candidate) { return bcrypt.compare(candidate, this.password); };
module.exports = mongoose.model('User', userSchema);
