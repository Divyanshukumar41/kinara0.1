const router=require('express').Router();
const c=require('../controllers/planController');
router.get('/',c.list);
router.post('/',c.create);
router.put('/:id',c.update);
router.delete('/:id',c.remove);
router.patch('/:id/tasks/:taskId/toggle',c.toggleTask);
module.exports=router;
