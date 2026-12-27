const router=require('express').Router();
const c=require('../controllers/dashboardController');
router.get('/summary',c.summary);
router.get('/calendar',c.calendar);
module.exports=router;
