const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('admin'));
router.get('/stats', adminController.getStats);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.patch('/equipment/:id/status', adminController.updateEquipmentStatus);
router.post('/categories', adminController.createCategory);
router.get('/audit-logs', adminController.getAuditLogs);
router.get('/reports', adminController.listReports);
router.patch('/reports/:id', adminController.updateReportStatus);

module.exports = router;
