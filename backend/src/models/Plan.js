const mongoose = require('mongoose');
const taskSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true, maxlength: 240 },
  completed: { type: Boolean, default: false },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  dueDate: { type: Date, default: null },
}, { _id: true });
const planSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  tasks: [taskSchema],
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  dueDate: { type: Date, default: null, index: true },
  completed: { type: Boolean, default: false },
  reminder: { type: Date, default: null },
  planType: { type: String, enum: ['daily', 'weekly', 'monthly', 'goal'], default: 'daily' },
}, { timestamps: true, optimisticConcurrency: true });
planSchema.index({ userId: 1, dueDate: 1, completed: 1 });
module.exports = mongoose.model('Plan', planSchema);
