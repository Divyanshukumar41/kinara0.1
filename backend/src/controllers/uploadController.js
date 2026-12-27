const path = require('path');
const fs = require('fs');
const multer = require('multer');
const crypto = require('crypto');
const Note = require('../models/Note');
const Journal = require('../models/Journal');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(),'uploads'));
fs.mkdirSync(uploadDir,{recursive:true});
const extensions = { 'image/jpeg':'.jpg', 'image/png':'.png', 'image/webp':'.webp', 'image/gif':'.gif', 'application/pdf':'.pdf', 'text/plain':'.txt', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'.docx' };
const allowed = new Set(Object.keys(extensions));
const storage=multer.diskStorage({destination:uploadDir,filename:(_req,file,cb)=>cb(null,`${crypto.randomUUID()}${extensions[file.mimetype] || '.bin'}`)});
const upload=multer({storage,limits:{fileSize:(Number(process.env.MAX_UPLOAD_MB)||10)*1024*1024,files:1},fileFilter:(_req,file,cb)=>allowed.has(file.mimetype)?cb(null,true):cb(new AppError('This file type is not supported.',400,'INVALID_FILE_TYPE'))});
exports.middleware=upload.single('file');
async function verifyFile(file) {
  const handle=await fs.promises.open(file.path,'r');
  try {
    const buffer=Buffer.alloc(16); const {bytesRead}=await handle.read(buffer,0,16,0); const head=buffer.subarray(0,bytesRead);
    const type=file.mimetype;
    if(type==='image/jpeg' && !(head[0]===0xff&&head[1]===0xd8&&head[2]===0xff)) return false;
    if(type==='image/png' && !head.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return false;
    if(type==='image/gif' && !['GIF87a','GIF89a'].includes(head.toString('ascii',0,6))) return false;
    if(type==='image/webp' && !(head.toString('ascii',0,4)==='RIFF'&&head.toString('ascii',8,12)==='WEBP')) return false;
    if(type==='application/pdf' && head.toString('ascii',0,5)!=='%PDF-') return false;
    if(type==='application/vnd.openxmlformats-officedocument.wordprocessingml.document' && !(head[0]===0x50&&head[1]===0x4b&&head[2]===0x03&&head[3]===0x04)) return false;
    if(type==='text/plain') { const all=await fs.promises.readFile(file.path); if(all.includes(0)) return false; try { new TextDecoder('utf-8',{fatal:true}).decode(all); } catch { return false; } }
    return true;
  } finally { await handle.close(); }
}
exports.attach=asyncHandler(async(req,res)=>{
  if(!req.file)throw new AppError('Choose a file to upload.',400,'FILE_REQUIRED');
  if(!(await verifyFile(req.file))){fs.unlink(req.file.path,()=>{});throw new AppError('The uploaded file content does not match its file type.',400,'INVALID_FILE_CONTENT');}
  const {targetType,targetId}=req.body;
  const Model=targetType==='note'?Note:targetType==='journal'?Journal:null;
  if(!Model||!targetId){fs.unlink(req.file.path,()=>{});throw new AppError('A valid note or journal entry is required.',400,'INVALID_UPLOAD_TARGET');}
  const doc=await Model.findOne({_id:targetId,userId:req.user._id});
  if(!doc){fs.unlink(req.file.path,()=>{});throw new AppError('The requested item was not found.',404,'UPLOAD_TARGET_NOT_FOUND');}
  const attachment={filename:req.file.filename,originalName:path.basename(req.file.originalname).slice(0,180),mimeType:req.file.mimetype,size:req.file.size};
  doc.attachments.push(attachment);await doc.save();
  res.status(201).json({success:true,attachment:{...attachment,url:`/api/uploads/${req.file.filename}`}});
});
exports.download=asyncHandler(async(req,res)=>{
  const filename=path.basename(req.params.filename);
  const [note,journal]=await Promise.all([
    Note.findOne({userId:req.user._id,'attachments.filename':filename},{'attachments.$':1}).lean(),
    Journal.findOne({userId:req.user._id,'attachments.filename':filename},{'attachments.$':1}).lean(),
  ]);
  const attachment=note?.attachments?.[0]||journal?.attachments?.[0];
  if(!attachment)throw new AppError('Attachment not found.',404,'ATTACHMENT_NOT_FOUND');
  const filePath=path.join(uploadDir,filename);
  if(!fs.existsSync(filePath))throw new AppError('Attachment is unavailable.',404,'FILE_MISSING');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Type',attachment.mimeType);
  const disposition=['application/pdf','image/jpeg','image/png','image/webp','image/gif'].includes(attachment.mimeType)?'inline':'attachment';
  res.setHeader('Content-Disposition',`${disposition}; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`);
  res.sendFile(filePath);
});
exports.remove=asyncHandler(async(req,res)=>{
  const filename=path.basename(req.params.filename);
  const [note,journal]=await Promise.all([
    Note.findOneAndUpdate({userId:req.user._id,'attachments.filename':filename},{$pull:{attachments:{filename}}}),
    Journal.findOneAndUpdate({userId:req.user._id,'attachments.filename':filename},{$pull:{attachments:{filename}}}),
  ]);
  if(!note&&!journal)throw new AppError('Attachment not found.',404,'ATTACHMENT_NOT_FOUND');
  const uploadDir=path.resolve(process.env.UPLOAD_DIR||path.join(process.cwd(),'uploads'));fs.unlink(path.join(uploadDir,filename),()=>{});
  res.json({success:true,message:'Attachment removed.'});
});
