# Vardhman Showroom - Admin Dashboard

A modern, responsive admin dashboard for managing product images with MongoDB GridFS storage.

## Features

- 🎨 **Modern UI/UX** - Glassmorphism design with smooth animations
- 📱 **Fully Responsive** - Works perfectly on mobile and desktop
- 🖼️ **Image Management** - Upload, delete, set primary images
- 🗄️ **MongoDB GridFS** - Efficient large file storage
- 🔍 **Search & Filter** - Find products quickly
- 📊 **Statistics Dashboard** - Overview of categories, products, images
- ⚡ **Drag & Drop Upload** - Intuitive image upload experience
- 🔗 **Copy Image URLs** - One-click copy to clipboard

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React
- **Backend**: Node.js, Express, MongoDB, Mongoose, GridFS
- **Routing**: React Router v6
- **File Upload**: Multer (memory storage)

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Installation

```bash
# Clone and install dependencies
cd vardhman
npm install

# Configure environment
cp .env.example .env
# Edit .env with your MongoDB URI
```

### MongoDB Setup

**Option A: Local MongoDB**
```bash
# Install MongoDB Community Edition
# Start service
net start MongoDB
```

**Option B: MongoDB Atlas (Cloud)**
1. Create account at https://cloud.mongodb.com
2. Create free M0 cluster
3. Create database user
4. Whitelist IP (0.0.0.0/0 for all)
5. Get connection string

Update `.env`:
```env
MONGODB_URI=mongodb://localhost:27017/vardhman-showroom
# OR for Atlas:
# MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/vardhman-showroom
PORT=5000
VITE_API_URL=http://localhost:5000/api
```

### Run Development

```bash
# Start both frontend and backend
npm run dev:full

# Or separately:
# Terminal 1: Backend
npm run server

# Terminal 2: Frontend
npm run dev
```

### Access the App
- **Showroom**: http://localhost:5173
- **Admin Dashboard**: http://localhost:5173/admin

## Admin Dashboard Usage

### Navigation
Click "Admin" in the navigation dock (desktop) or bottom tab bar (mobile) to access `/admin`.

### Dashboard Sections

#### Statistics Cards (Top Row)
- **Total Categories** - Number of product categories
- **Total Products** - Number of products across all categories
- **Total Images** - All uploaded images
- **Primary Images** - Images marked as primary

#### Search & Filter
- **Search Box** - Filter products by name or ID
- **Category Filter** - Filter by category (Granite, Tiles, Basins, Toilets, Ceramics)

#### Product Management
Each product shows:
- Thumbnail of primary image (or first image)
- Product ID and image count
- Primary image indicator (star)
- Expand/collapse arrow

**Click a product row to expand and manage images**

### Image Management (Expanded View)

#### Upload Images
1. Click "Upload Image" button OR drag & drop onto the dashed area
2. Select image file (JPEG, PNG, WebP - max 10MB)
3. First image automatically becomes primary
4. Images appear in grid immediately

#### Image Grid Actions
For each image:
- **Star icon** - Click to set as primary (outlined star = not primary, filled = primary)
- **Copy URL** - Copy full image URL to clipboard
- **Open in new tab** - View full-size image
- **Delete** - Remove image (with confirmation)

#### Primary Image Logic
- Only one primary image per product
- Primary images show filled yellow star badge
- First uploaded image automatically becomes primary
- Setting a new primary automatically unsets the previous one

## Product IDs Reference

Use these IDs when managing products:

| Category | Category ID | Products |
|----------|-------------|----------|
| Granite Slabs | `granite` | `gr-1`, `gr-2`, `gr-3`, `gr-4`, `gr-5` |
| Designer Tiles | `tiles` | `tl-1`, `tl-2`, `tl-3`, `tl-4`, `tl-5` |
| Wash Basins | `basins` | `wb-1`, `wb-2`, `wb-3`, `wb-4`, `wb-5` |
| Toilet Seats | `toilets` | `ts-1`, `ts-2`, `ts-3`, `ts-4`, `ts-5` |
| Sanitaryware | `ceramics` | `mc-1`, `mc-2`, `mc-3`, `mc-4`, `mc-5` |

## API Endpoints

### Health Check
```
GET /api/health
```

### Admin Endpoints
```
GET    /api/admin/products       # All products with images (grouped by category)
GET    /api/admin/images         # All images grouped by product
GET    /api/products/:id/images  # Images for specific product
POST   /api/products/:id/images  # Upload image (multipart/form-data)
PUT    /api/admin/images/:id     # Update image (set primary)
DELETE /api/admin/images/:id     # Delete image
GET    /api/images/:gridFsId     # Serve image from GridFS
```

### Upload Image Example
```javascript
const formData = new FormData();
formData.append('image', fileInput.files[0]);
formData.append('categoryId', 'granite');
formData.append('isPrimary', 'true'); // optional

fetch('/api/products/gr-1/images', {
  method: 'POST',
  body: formData
})
```

## Project Structure

```
vardhman/
├── server.js              # Express backend with MongoDB/GridFS
├── seed.js                # Database seeding script
├── .env                   # Environment variables
├── MONGODB_SETUP.md       # MongoDB installation guide
├── src/
│   ├── main.jsx           # Entry point with React Router
│   ├── App.jsx            # Main app with routing
│   ├── data.js            # Product data exports
│   ├── vardhmanShowroom.tsx  # Original showroom component
│   ├── index.css          # Tailwind + custom styles
│   ├── components/
│   │   ├── AdminDashboard.jsx  # Admin dashboard (NEW)
│   │   ├── NavbarDock.jsx      # Navigation with admin link
│   │   ├── Hero.jsx
│   │   ├── Collection.jsx
│   │   ├── AreaEstimator.jsx
│   │   ├── ProductModal.jsx
│   │   ├── ShortlistDrawer.jsx
│   │   ├── ContactFooter.jsx
│   │   └── MaterialStudio.jsx
└── package.json
```

## Production Build

```bash
# Build frontend
npm run build

# Start production server
NODE_ENV=production npm run server
```

## Deploy to Render

1. Push this repository to GitHub.
2. In Render, select **New > Blueprint** and choose the repository.
3. Render will use `render.yaml` to create the web service.
4. Add `MONGODB_URI` as a secret environment variable:

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/vardhman-showroom
NODE_ENV=production
```

5. Deploy. The React app and `/api` backend will be served from the same Render URL.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/vardhman-showroom` |
| `PORT` | Backend server port | `5000` |
| `VITE_API_URL` | Frontend API base URL | `http://localhost:5000/api` |

## Troubleshooting

### MongoDB Connection Failed
- Check if MongoDB is running: `mongosh --eval "db.runCommand({ ping: 1 })"`
- Verify connection string in `.env`
- For Atlas: Check IP whitelist and credentials

### Images Not Loading
- Ensure backend is running on port 5000
- Check browser console for CORS errors
- Verify `/api/images/:id` endpoint works

### Upload Fails
- Check file size (max 10MB)
- Verify file type (JPEG, PNG, WebP only)
- Check backend logs for GridFS errors

### Port Conflicts
- Frontend: Change Vite port in `vite.config.js`
- Backend: Change PORT in `.env`

## License

MIT License - Feel free to use for your projects!

---

**Vardhman Showroom** - Ceramic • Granite • Sanitaryware