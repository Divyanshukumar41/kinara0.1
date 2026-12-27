const { z } = require('zod');
const fs = require('fs');
const path = require('path');
const Journal = require('../models/Journal');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const sanitizeHtml = require('sanitize-html');
const schema = z.object({ title: z.string().trim().max(180).optional(), content: z.string().max(500000).optional(), mood: z.enum(['happy','excited','peaceful','grateful','sad','stressed','motivated','confused','hopeful']).optional(), entryDate: z.string().datetime().or(z.string().date()).optional(), weather: z.string().trim().max(40).optional(), tags: z.array(z.string().trim().min(1).max(30)).max(30).optional() });
const clean = (content = '') => sanitizeHtml(content, { allowedTags: ['p','br','strong','b','em','i','u','h1','h2','h3','ul','ol','li','blockquote','a'], allowedAttributes: { a: ['href','target','rel'] }, allowedSchemes: ['http','https','mailto'] });
const words = (content = '') => (sanitizeHtml(content, { allowedTags: [], allowedAttributes: {} }).trim().match(/\S+/g) || []).length;
const owned = async (id, userId) => { const entry = await Journal.findOne({ _id: id, userId }); if (!entry) throw new AppError('Journal entry not found.', 404, 'JOURNAL_NOT_FOUND'); return entry; };
exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
  const filter = { userId: req.user._id };
  if (req.query.mood) filter.mood = req.query.mood;
  if (req.query.search) { const safe = String(req.query.search).slice(0,100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); filter.$or = [{ title: { $regex: safe, $options: 'i' } }, { content: { $regex: safe, $options: 'i' } }, { tags: { $regex: safe, $options: 'i' } }]; }
  if (req.query.from || req.query.to) { filter.entryDate = {}; if (req.query.from) filter.entryDate.$gte = new Date(req.query.from); if (req.query.to) filter.entryDate.$lte = new Date(req.query.to); }
  const [entries,total] = await Promise.all([Journal.find(filter).sort({ entryDate: -1 }).skip((page-1)*limit).limit(limit).lean(), Journal.countDocuments(filter)]);
  res.json({ success:true, entries, pagination:{ page, limit, total, pages:Math.ceil(total/limit) } });
});
exports.getOne = asyncHandler(async (req,res) => res.json({ success:true, entry: await owned(req.params.id,req.user._id) }));
exports.create = asyncHandler(async (req,res) => { const input=validate(schema,req.body); const entry=await Journal.create({ ...input, entryDate: input.entryDate ? new Date(input.entryDate) : new Date(), content:clean(input.content||''), wordCount:words(input.content||''), userId:req.user._id }); res.status(201).json({success:true,entry}); });
exports.update = asyncHandler(async (req,res) => { const input=validate(schema,req.body); const entry=await owned(req.params.id,req.user._id); Object.assign(entry,input); if(input.entryDate) entry.entryDate=new Date(input.entryDate); if(input.content!==undefined){entry.content=clean(input.content);entry.wordCount=words(input.content);} await entry.save(); res.json({success:true,entry}); });
exports.remove = asyncHandler(async (req,res) => { const entry=await owned(req.params.id,req.user._id); const uploadDir=path.resolve(process.env.UPLOAD_DIR||path.join(process.cwd(),'uploads')); await Promise.all(entry.attachments.map(item=>fs.promises.unlink(path.join(uploadDir,item.filename)).catch(()=>{}))); await entry.deleteOne(); res.json({success:true,message:'Journal entry deleted.'}); });
exports.onThisDay = asyncHandler(async (req,res) => { const now=new Date(); const month=now.getMonth(), day=now.getDate(); const entries=await Journal.find({userId:req.user._id,$expr:{$and:[{$eq:[{$month:'$entryDate'},month+1]},{$eq:[{$dayOfMonth:'$entryDate'},day]},{$lt:[{$year:'$entryDate'},now.getFullYear()]}]}}).sort({entryDate:-1}).lean(); res.json({success:true,entries}); });
