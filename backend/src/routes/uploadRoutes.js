const router=require('express').Router();
const c=require('../controllers/uploadController');
router.post('/',c.middleware,c.attach);
router.get('/:filename',c.download);
router.delete('/:filename',c.remove);
module.exports=router;
