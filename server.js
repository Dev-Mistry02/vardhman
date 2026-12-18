import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GridFSBucket } from 'mongodb';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vardhman-showroom';

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// Get all images belonging to a category
app.get('/api/categories/:categoryId/images', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const images = await ProductImage.find({ categoryId }).sort({ uploadedAt: -1 });
    res.json({ success: true, images });
  } catch (error) {
    console.error('Error fetching category images:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch category images' });
  }
});

// Add an image to a category/product
app.post('/api/categories/:categoryId/images', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { productId, name, mimeType, data } = req.body;

    if (!productId || !name || !mimeType || !data) {
      return res.status(400).json({ success: false, error: 'Product, image name, and image data are required' });
    }

    if (!/^image\/(jpeg|png|webp|gif)$/.test(mimeType)) {
      return res.status(400).json({ success: false, error: 'Only JPEG, PNG, WEBP, and GIF images are supported' });
    }

    const base64 = data.includes(',') ? data.split(',', 2)[1] : data;
    const buffer = Buffer.from(base64, 'base64');
    if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: 'Image must be between 1 byte and 8 MB' });
    }

    const safeName = name.replace(/[^a-zA-Z0-9_.-]/g, '-');
    const uploadStream = gfsBucket.openUploadStream(safeName, { contentType: mimeType });
    await new Promise((resolve, reject) => {
      uploadStream.on('error', reject);
      uploadStream.on('finish', resolve);
      uploadStream.end(buffer);
    });

    const primaryCount = await ProductImage.countDocuments({ productId, isPrimary: true });
    const image = await ProductImage.create({
      productId,
      categoryId,
      fileName: safeName,
      originalName: name,
      mimeType,
      size: buffer.length,
      gridFsId: uploadStream.id,
      isPrimary: primaryCount === 0
    });

    res.status(201).json({ success: true, image });
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({ success: false, error: 'Failed to upload image' });
  }
});

// Delete an image
app.delete('/api/images/:imageId', async (req, res) => {
  try {
    const image = await ProductImage.findById(req.params.imageId);
    if (!image) {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }

    const wasPrimary = image.isPrimary;
    await gfsBucket.delete(image.gridFsId);
    await image.deleteOne();
    if (wasPrimary) {
      const replacement = await ProductImage.findOne({ productId: image.productId }).sort({ uploadedAt: -1 });
      if (replacement) {
        replacement.isPrimary = true;
        await replacement.save();
      }
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting image:', error);
    res.status(500).json({ success: false, error: 'Failed to delete image' });
  }
});

// Set an uploaded image as the primary image for its product
app.patch('/api/images/:imageId/primary', async (req, res) => {
  try {
    const image = await ProductImage.findById(req.params.imageId);
    if (!image) {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }

    await ProductImage.updateMany(
      { productId: image.productId },
      { $set: { isPrimary: false } }
    );
    image.isPrimary = true;
    await image.save();
    res.json({ success: true, image });
  } catch (error) {
    console.error('Error setting primary image:', error);
    res.status(500).json({ success: false, error: 'Failed to set primary image' });
  }
});

// Serve image from GridFS
app.get('/api/images/:gridFsId', async (req, res) => {
  try {
    const { gridFsId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(gridFsId)) {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }

    const file = await gfsBucket.find({ _id: new mongoose.Types.ObjectId(gridFsId) }).toArray();
    if (file.length === 0) {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }

    res.set('Content-Type', file[0].contentType || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=31536000');
    const downloadStream = gfsBucket.openDownloadStream(file[0]._id);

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
  } catch (error) {
    console.error('Error serving image:', error);
    res.status(500).json({ success: false, error: 'Failed to serve image' });
  }
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.use((req, res, next) => {
    if (req.method === 'GET' && req.accepts('html')) {
      return res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    }
    return next();
  });
}

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;