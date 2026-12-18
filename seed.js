import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { CATEGORY_LANES } from './vardhmanShowroom.tsx';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vardhman-showroom';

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

const ProductImage = mongoose.model('ProductImage', productImageSchema);

async function seedDatabase() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await ProductImage.deleteMany({});
    console.log('Cleared existing images');

    console.log('Seed complete.');
    console.log('\nProduct IDs available:');
    CATEGORY_LANES.forEach(lane => {
      console.log(`\n${lane.label} (${lane.id}):`);
      lane.items.forEach(item => {
        console.log(`  - ${item.id}: ${item.name}`);
      });
    });

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seedDatabase();