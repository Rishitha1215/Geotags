const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const apiKey = process.env.CLOUDINARY_API_KEY || '123456789012345';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'demo',
  api_key: apiKey,
  api_secret: process.env.CLOUDINARY_API_SECRET || 'demo_secret'
});

let uploadCloud;

if (apiKey === '123456789012345') {
  console.log('[Storage] Using Local Disk Storage fallback (Missing Cloudinary Keys)');
  
  // Ensure uploads directory exists
  if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
  }

  const storage = multer.diskStorage({
    destination(req, file, cb) {
      cb(null, 'uploads/');
    },
    filename(req, file, cb) {
      const userId = req.user ? req.user._id : 'anon';
      cb(null, `${userId}-${Date.now()}${path.extname(file.originalname)}`);
    }
  });
  uploadCloud = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });
} else {
  console.log('[Storage] Using Cloudinary Storage');
  const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: 'geovision_evidence',
      resource_type: 'auto', // Allows video and images
      allowed_formats: ['jpg', 'png', 'jpeg', 'mp4', 'mov']
    }
  });
  uploadCloud = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });
}

module.exports = { cloudinary, uploadCloud };
