const mongoose = require('mongoose');
const attachmentSchema = new mongoose.Schema({
  filename: { type: String, required: true }, originalName: { type: String, required: true },
  mimeType: { type: String, required: true }, size: { type: Number, required: true },
}, { _id: true });
const noteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, trim: true, maxlength: 180, default: 'Untitled note' },
  content: { type: String, default: '' },
  wordCount: { type: Number, default: 0, min: 0 },
  noteType: { type: String, enum: ['note', 'memory', 'plan'], default: 'note' },
  color: { type: String, enum: ['cream', 'yellow', 'green', 'blue', 'lavender', 'pink', 'peach', 'mint', 'grey'], default: 'cream' },
  category: { type: String, trim: true, maxlength: 60, default: 'Personal' },
  folder: { type: String, trim: true, maxlength: 80, default: 'All Notes' },
  tags: [{ type: String, trim: true, maxlength: 30 }],
  isFavorite: { type: Boolean, default: false }, isPinned: { type: Boolean, default: false },
  isArchived: { type: Boolean, default: false }, isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  attachments: [attachmentSchema],
}, { timestamps: true, optimisticConcurrency: true });
noteSchema.index({ userId: 1, isDeleted: 1, isArchived: 1, updatedAt: -1 });
noteSchema.index({ userId: 1, title: 'text', content: 'text', tags: 'text' });
noteSchema.index({ userId: 1, category: 1, color: 1, updatedAt: -1 });
module.exports = mongoose.model('Note', noteSchema);
