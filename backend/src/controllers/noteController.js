const { z } = require('zod');
const fs = require('fs');
const path = require('path');
const Note = require('../models/Note');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const sanitizeHtml = require('sanitize-html');

const allowedTags = ['p','br','strong','b','em','i','u','s','h1','h2','h3','ul','ol','li','blockquote','a','hr','pre','code'];
const cleanContent = (html = '') => sanitizeHtml(html, { allowedTags, allowedAttributes: { a: ['href','target','rel'] }, allowedSchemes: ['http','https','mailto'], transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer', target: '_blank' }) } });
const noteSchema = z.object({ title: z.string().trim().max(180).optional(), content: z.string().max(500000).optional(), noteType: z.enum(['note','memory','plan']).optional(), color: z.enum(['cream','yellow','green','blue','lavender','pink','peach','mint','grey']).optional(), category: z.string().trim().max(60).optional(), folder: z.string().trim().max(80).optional(), tags: z.array(z.string().trim().min(1).max(30)).max(30).optional() });
const countWords = (html = '') => (sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).trim().match(/\S+/g) || []).length;
const ownedNote = async (id, userId, filter = {}) => {
  const note = await Note.findOne({ _id: id, userId, ...filter });
  if (!note) throw new AppError('Note not found.', 404, 'NOTE_NOT_FOUND');
  return note;
};

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
  const view = req.query.view || 'all';
  const filter = { userId: req.user._id };
  if (view === 'trash') filter.isDeleted = true;
  else if (view === 'archived') { filter.isDeleted = false; filter.isArchived = true; }
  else { filter.isDeleted = false; filter.isArchived = false; }
  if (req.query.favorite === 'true') filter.isFavorite = true;
  if (req.query.pinned === 'true') filter.isPinned = true;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.color) filter.color = req.query.color;
  if (req.query.tag) filter.tags = req.query.tag;
  if (req.query.type) filter.noteType = req.query.type;
  if (req.query.from || req.query.to) {
    filter.updatedAt = {};
    if (req.query.from && !Number.isNaN(Date.parse(req.query.from))) filter.updatedAt.$gte = new Date(req.query.from);
    if (req.query.to && !Number.isNaN(Date.parse(req.query.to))) filter.updatedAt.$lte = new Date(req.query.to);
  }
  if (req.query.search) {
    const safe = String(req.query.search).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ title: { $regex: safe, $options: 'i' } }, { content: { $regex: safe, $options: 'i' } }, { tags: { $regex: safe, $options: 'i' } }];
  }
  const sortMap = { updated: { isPinned: -1, updatedAt: -1 }, created: { createdAt: -1 }, oldest: { createdAt: 1 }, alphabetical: { title: 1 } };
  const sort = sortMap[req.query.sort] || sortMap.updated;
  const [notes, total] = await Promise.all([Note.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(), Note.countDocuments(filter)]);
  res.json({ success: true, notes, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

exports.getOne = asyncHandler(async (req, res) => {
  const note = await ownedNote(req.params.id, req.user._id, { isDeleted: false });
  res.json({ success: true, note });
});

exports.create = asyncHandler(async (req, res) => {
  const input = validate(noteSchema, req.body);
  const note = await Note.create({ ...input, content: cleanContent(input.content || ''), wordCount: countWords(input.content || ''), userId: req.user._id });
  res.status(201).json({ success: true, note });
});

exports.update = asyncHandler(async (req, res) => {
  const input = validate(noteSchema, req.body);
  const note = await ownedNote(req.params.id, req.user._id, { isDeleted: false });
  Object.assign(note, input);
  if (input.content !== undefined) { note.content = cleanContent(input.content); note.wordCount = countWords(input.content); }
  await note.save();
  res.json({ success: true, note });
});

exports.trash = asyncHandler(async (req, res) => {
  const note = await ownedNote(req.params.id, req.user._id, { isDeleted: false });
  note.isDeleted = true; note.deletedAt = new Date();
  await note.save();
  res.json({ success: true, message: 'Note moved to recently deleted.' });
});
exports.restore = asyncHandler(async (req, res) => {
  const note = await ownedNote(req.params.id, req.user._id, { isDeleted: true });
  note.isDeleted = false; note.deletedAt = null;
  await note.save();
  res.json({ success: true, note });
});
exports.permanentlyDelete = asyncHandler(async (req, res) => {
  const note = await ownedNote(req.params.id, req.user._id, { isDeleted: true });
  const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
  await Promise.all(note.attachments.map((item) => fs.promises.unlink(path.join(uploadDir, item.filename)).catch(() => {})));
  await note.deleteOne();
  res.json({ success: true, message: 'Note permanently deleted.' });
});
const toggle = (field) => asyncHandler(async (req, res) => {
  const note = await ownedNote(req.params.id, req.user._id, { isDeleted: false });
  note[field] = !note[field];
  await note.save();
  res.json({ success: true, note });
});
exports.favorite = toggle('isFavorite');
exports.pin = toggle('isPinned');
exports.archive = toggle('isArchived');
exports.exportMarkdown = asyncHandler(async (req, res) => {
  const note = await ownedNote(req.params.id, req.user._id, { isDeleted: false });
  const plain = sanitizeHtml(note.content, { allowedTags: [], allowedAttributes: {} });
  const markdown = `# ${note.title}\n\n${plain}\n`;
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="kinara-note-${note._id}.md"`);
  res.send(markdown);
});
exports.exportJson = asyncHandler(async (req, res) => {
  const notes = await Note.find({ userId: req.user._id, isDeleted: false }).lean();
  res.setHeader('Content-Disposition', 'attachment; filename="kinara-notes-backup.json"');
  res.json({ exportedAt: new Date().toISOString(), notes });
});
