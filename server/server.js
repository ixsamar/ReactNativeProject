require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS so the React Native app can call this API
app.use(cors());

// Parse JSON request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure upload directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ---------------- MongoDB Database Setup ----------------
const MONGODB_URI = process.env.MONGODB_URI;
if (MONGODB_URI) {
  mongoose.connect(MONGODB_URI)
    .then(() => console.log('Connected to MongoDB database successfully.'))
    .catch((error) => console.error('MongoDB database connection error:', error));
} else {
  console.warn('WARNING: MONGODB_URI environment variable is not defined. Database features will be mock-only.');
}

// Define Schema for House Applications
const HouseApplicationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  category: String,
  email: String,
  phone: String,
  address: String,
  price: String,
  notes: String,
  attachments: { type: Map, of: String }, // Maps file ID (e.g. img_1) to Cloudinary URL
  submittedAt: { type: Date, default: Date.now },
  userId: { type: Number, default: 1 }
});

const HouseApplication = mongoose.model('HouseApplication', HouseApplicationSchema);

// ---------------- Cloudinary Configuration ----------------
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

// Configure Multer for disk storage to handle large uploads without heap memory exhaustion
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 } // Allow files up to 2GB
});

// ---------------- API Endpoints ----------------

// GET: Retrieve all applications
app.get('/api/applications', async (req, res) => {
  try {
    if (!mongoose.connection.readyState) {
      return res.status(503).json({ success: false, message: 'Database connection is not available' });
    }
    const applications = await HouseApplication.find().sort({ submittedAt: -1 });
    res.json({
      success: true,
      count: applications.length,
      data: applications
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Save application metadata
app.post('/api/applications', async (req, res) => {
  console.log('Received metadata payload:', req.body);
  const { title, body, userId } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, message: 'Title is required' });
  }

  let parsedBody = {};
  if (typeof body === 'string') {
    try {
      parsedBody = JSON.parse(body);
    } catch (e) {
      console.warn('Failed to parse body string, using raw string');
      parsedBody = { rawText: body };
    }
  } else if (body && typeof body === 'object') {
    parsedBody = body;
  }

  try {
    if (!mongoose.connection.readyState) {
      return res.status(503).json({ success: false, message: 'Database connection is not available' });
    }

    const appData = {
      title,
      userId: userId || 1,
      description: parsedBody.description || '',
      category: parsedBody.category || '',
      email: parsedBody.email || '',
      phone: parsedBody.phone || '',
      address: parsedBody.address || '',
      price: parsedBody.price || '',
      notes: parsedBody.notes || '',
      attachments: parsedBody.attachments || {},
      submittedAt: parsedBody.submittedAt || new Date().toISOString()
    };

    const application = new HouseApplication(appData);
    const result = await application.save();

    res.status(201).json({
      success: true,
      message: 'Application metadata saved successfully',
      id: result._id,
      data: result
    });
  } catch (error) {
    console.error('Error saving application:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Upload file directly to Cloudinary using chunked large file uploader
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file provided' });
  }

  console.log(`Received file: ${req.file.originalname} (${(req.file.size / (1024 * 1024)).toFixed(2)} MB). Starting upload to Cloudinary...`);

  // Use upload_large for large files (automatically handles chunks under the hood)
  cloudinary.uploader.upload_large(req.file.path, {
    resource_type: 'auto', // Detects whether image, video, raw
    chunk_size: 6000000, // 6MB chunks
    folder: 'house_applications'
  }, (error, result) => {
    // Delete local temp file immediately to free up server disk space
    fs.unlink(req.file.path, (unlinkErr) => {
      if (unlinkErr) console.error('Failed to delete temp file:', unlinkErr);
    });

    if (error) {
      console.error('Cloudinary upload failure:', error);
      return res.status(500).json({
        success: false,
        message: 'Cloudinary upload failed',
        error: error.message
      });
    }

    console.log(`Cloudinary upload complete: ${result.secure_url}`);
    res.json({
      success: true,
      url: result.secure_url
    });
  });
});

// DELETE: Remove an application by ID
app.delete('/api/applications/:id', async (req, res) => {
  const { id } = req.params;
  console.log(`Attempting to delete application: ${id}`);
  try {
    if (!mongoose.connection.readyState) {
      return res.status(503).json({ success: false, message: 'Database connection is not available' });
    }
    const deleted = await HouseApplication.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    console.log(`Successfully deleted application: ${id}`);
    res.json({ success: true, message: 'Application deleted successfully' });
  } catch (error) {
    console.error('Error deleting application:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(` Cloudinary & MongoDB API Server is running on Port: ${PORT}`);
  console.log(` Endpoint: POST http://localhost:${PORT}/api/upload`);
  console.log(` Endpoint: POST http://localhost:${PORT}/api/applications`);
  console.log(`===================================================`);
});
