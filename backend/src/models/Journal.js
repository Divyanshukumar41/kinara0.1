const mongoose = require('mongoose');
const journalSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, trim: true, maxlength: 180, default: 'A page from today' },
  content: { type: String, default: '' }, wordCount: { type: Number, default: 0, min: 0 },
  mood: { type: String, enum: ['happy', 'excited', 'peaceful', 'grateful', 'sad', 'stressed', 'motivated', 'confused', 'hopeful'], default: 'peaceful' },
  entryDate: { type: Date, required: true, index: true }, weather: { type: String, trim: true, maxlength: 40, default: '' },
  tags: [{ type: String, trim: true, maxlength: 30 }],
  attachments: [{ filename: String, originalName: String, mimeType: String, size: Number }],
}, { timestamps: true, optimisticConcurrency: true });
journalSchema.index({ userId: 1, entryDate: -1 });
journalSchema.index({ userId: 1, title: 'text', content: 'text', tags: 'text' });
module.exports = mongoose.model('Journal', journalSchema);
