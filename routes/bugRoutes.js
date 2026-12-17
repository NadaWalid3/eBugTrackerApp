const express = require('express');
const multer = require('multer');
const path = require('path');
const controller = require('../controllers/bugTrackerController');

const router = express.Router();
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `bug-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.png', '.jpg', '.jpeg', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Only PNG, JPG, JPEG, and WEBP images are allowed'));
    }
    cb(null, true);
  }
});

router.get('/bootstrap', controller.bootstrap);
router.post('/auth/login', controller.login);
router.post('/auth/register', controller.register);
router.post('/staff', controller.addStaff);
router.post('/projects', controller.addProject);
router.post('/bugs', upload.single('screenshot'), controller.createBug);
router.patch('/bugs/:ticketNo/assign', controller.assignBug);
router.patch('/bugs/:ticketNo/status', controller.updateBugStatus);
router.post('/bugs/:ticketNo/comments', controller.addComment);

module.exports = router;