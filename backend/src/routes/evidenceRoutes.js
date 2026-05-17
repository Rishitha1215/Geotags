const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const {
  uploadEvidence, getMyVault, getPublicEvidence, getEvidenceById,
  updateVisibility, updateStatus, getReport, deleteEvidence
} = require('../controllers/evidenceController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');

const { uploadCloud } = require('../config/cloudinary');

router.get('/public', getPublicEvidence);
router.post('/upload', protect, uploadCloud.single('media'), uploadEvidence);
router.get('/my-vault', protect, getMyVault);
router.get('/:id', protect, getEvidenceById);
router.put('/:id/visibility', protect, updateVisibility);
router.put('/:id/status', protect, admin, updateStatus);
router.get('/:id/report', protect, getReport);
router.delete('/:id', protect, deleteEvidence);

module.exports = router;
