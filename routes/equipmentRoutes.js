const express = require('express');
const equipmentController = require('../controllers/equipmentController');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

router.get('/categories', equipmentController.getCategories);
router.get('/', optionalAuth, equipmentController.listEquipment);
router.get('/:id', optionalAuth, equipmentController.getEquipmentById);

router.post(
  '/',
  authenticate,
  authorize('lender', 'admin'),
  uploadImage.single('image'),
  equipmentController.createEquipment
);

router.patch(
  '/:id',
  authenticate,
  authorize('lender', 'admin'),
  uploadImage.single('image'),
  equipmentController.updateEquipment
);

router.delete(
  '/:id',
  authenticate,
  authorize('lender', 'admin'),
  equipmentController.deleteEquipment
);

module.exports = router;
