require('dotenv').config();
const mongoose=require('mongoose');
const connectDatabase=require('../config/db');
const models=[
  require('../models/User'), require('../models/RefreshSession'), require('../models/Note'),
  require('../models/Journal'), require('../models/Plan'),
];
(async()=>{
  try{
    await connectDatabase();
    for(const Model of models){await Model.createIndexes();console.info(`Indexes verified: ${Model.modelName}`);}
  }catch(error){console.error('Index initialization failed:',error.message);process.exitCode=1;}
  finally{await mongoose.disconnect();}
})();
