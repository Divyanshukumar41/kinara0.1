const Note = require('../models/Note');
const Journal = require('../models/Journal');
const Plan = require('../models/Plan');
const asyncHandler = require('../utils/asyncHandler');
exports.summary = asyncHandler(async(req,res)=>{
  const userId=req.user._id;
  const [totalNotes,totalJournalEntries,totalPlans,completedPlans,wordNotes,wordJournals,recentNotes,upcomingPlans]=await Promise.all([
    Note.countDocuments({userId,isDeleted:false}),Journal.countDocuments({userId}),Plan.countDocuments({userId}),Plan.countDocuments({userId,completed:true}),
    Note.aggregate([{$match:{userId,isDeleted:false}},{$group:{_id:null,total:{$sum:'$wordCount'}}}]),
    Journal.aggregate([{$match:{userId}},{$group:{_id:null,total:{$sum:'$wordCount'}}}]),
    Note.find({userId,isDeleted:false,isArchived:false}).sort({updatedAt:-1}).limit(5).lean(),
    Plan.find({userId,completed:false,dueDate:{$gte:new Date()}}).sort({dueDate:1}).limit(5).lean(),
  ]);
  const now=new Date(); const start=new Date(now.getFullYear(),now.getMonth(),1); const monthEntries=await Journal.find({userId,entryDate:{$gte:start}}).select('entryDate wordCount').lean();
  const days=new Set(monthEntries.map(e=>new Date(e.entryDate).getDate()));
  res.json({success:true,stats:{totalNotes,totalJournalEntries,totalPlans,completedPlans,totalWords:(wordNotes[0]?.total||0)+(wordJournals[0]?.total||0),writingDaysThisMonth:days.size},recentNotes,upcomingPlans,monthlyActivity:monthEntries});
});
exports.calendar = asyncHandler(async(req,res)=>{
  const year=Number(req.query.year),month=Number(req.query.month);
  if(!Number.isInteger(year)||!Number.isInteger(month)||month<1||month>12) return res.status(400).json({success:false,message:'Provide a valid year and month.'});
  const start=new Date(year,month-1,1),end=new Date(year,month,1),userId=req.user._id;
  const [entries,plans,notes]=await Promise.all([
    Journal.find({userId,entryDate:{$gte:start,$lt:end}}).select('title entryDate mood').lean(),
    Plan.find({userId,dueDate:{$gte:start,$lt:end}}).select('title dueDate completed').lean(),
    Note.find({userId,isDeleted:false,createdAt:{$gte:start,$lt:end}}).select('title createdAt color').lean(),
  ]);
  res.json({success:true,entries,plans,notes});
});
