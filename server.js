import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { GridFSBucket } from 'mongodb';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vardhman-showroom';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB Connection
let gfsBucket;
let db;

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    db = mongoose.connection.db;
    gfsBucket = new GridFSBucket(db, { bucketName: 'productImages' });
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// Product Image Schema
const productImageSchema = new mongoose.Schema({
  productId: { type: String, required: true, index: true },
  categoryId: { type: String, required: true, index: true },
  fileName: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  gridFsId: { type: mongoose.Schema.Types.ObjectId, required: true },
  isPrimary: { type: Boolean, default: false },
  uploadedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

productImageSchema.index({ productId: 1, isPrimary: -1 });
const ProductImage = mongoose.model('ProductImage', productImageSchema);

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all images for a product
app.get('/api/products/:productId/images', async (req, res) => {
  try {
    const { productId } = req.params;
    const images = await ProductImage.find({ productId }).sort({ isPrimary: -1, uploadedAt: -1 });
    res.json({ success: true, images });
  } catch (error) {
    console.error('Error fetching images:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch images' });
  }
});

// Serve image from GridFS
app.get('/api/images/:gridFsId', async (req, res) => {
  try {
    const { gridFsId } = req.params;

    const downloadStream = gfsBucket.openDownloadStream(new mongoose.Types.ObjectId(gridFsId));

    downloadStream.on('error', (err) => {
      if (err.message.includes('not found')) {
        res.status(404).json({ success: false, error: 'Image not found' });
      } else {
        res.status(500).json({ success: false, error: 'Failed to retrieve image' });
      }
    });

    downloadStream.on('data', (chunk) => {
      res.write(chunk);
    });

    downloadStream.on('end', () => {
      res.end();
    });

    // Set appropriate headers
    const file = await gfsBucket.find({ _id: new mongoose.Types.ObjectId(gridFsId) }).toArray();
    if (file.length > 0) {
      res.set('Content-Type', file[0].contentType || 'application/octet-stream');
      res.set('Cache-Control', 'public, max-age=31536000');
    }
  } catch (error) {
    console.error('Error serving image:', error);
    res.status(500).json({ success: false, error: 'Failed to serve image' });
  }
});


// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;