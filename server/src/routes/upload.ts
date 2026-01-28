import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Upload image
router.post('/', authenticateToken, upload.single('image'), (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const imageId = uuidv4();
    const filePath = `/uploads/${req.file.filename}`;

    db.prepare(
      `INSERT INTO uploaded_images (id, user_id, filename, original_filename, file_path, file_size, mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      imageId,
      req.userId,
      req.file.filename,
      req.file.originalname,
      filePath,
      req.file.size,
      req.file.mimetype
    );

    res.json({
      id: imageId,
      url: filePath,
      filename: req.file.originalname,
      size: req.file.size,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's uploaded images
router.get('/', authenticateToken, (req: AuthRequest, res) => {
  try {
    const images = db.prepare(
      'SELECT * FROM uploaded_images WHERE user_id = ? ORDER BY created_at DESC'
    ).all(req.userId);

    res.json({ images });
  } catch (error) {
    console.error('Get images error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete image
router.delete('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const image = db.prepare(
      'SELECT * FROM uploaded_images WHERE id = ? AND user_id = ?'
    ).get(id, req.userId) as any;

    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Delete file
    const filePath = path.join(process.cwd(), image.file_path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database
    db.prepare('DELETE FROM uploaded_images WHERE id = ? AND user_id = ?').run(id, req.userId);
    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;




