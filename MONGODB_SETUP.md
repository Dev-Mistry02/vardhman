# MongoDB Setup Guide

## Option 1: Local MongoDB Installation (Windows)

### Download and Install
1. Go to: https://www.mongodb.com/try/download/community
2. Select:
   - Version: Latest stable
   - Platform: Windows
   - Package: MSI
3. Download and run the installer
4. Choose "Complete" installation
5. Check "Install MongoDB Compass" (GUI tool)

### Start MongoDB Service
```cmd
# As Administrator
net start MongoDB

# Or if not installed as service:
"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath "C:\data\db"
```

### Verify Installation
```cmd
mongosh --eval "db.runCommand({ ping: 1 })"
```

## Option 2: MongoDB Atlas (Cloud - Recommended)

1. Go to: https://cloud.mongodb.com/
2. Create free account / Sign in
3. Create a new project: "Vardhman Showroom"
4. Build a Database:
   - Choose "FREE" tier (M0 Sandbox)
   - Provider: AWS / Azure / GCP
   - Region: Closest to you
5. Create Database User:
   - Username/password authentication
   - Save credentials!
6. Network Access:
   - Add IP Address: 0.0.0.0/0 (Allow from anywhere) OR your specific IP
7. Connect:
   - Choose "Drivers"
   - Copy connection string
   - Replace `<password>` with your password
   - Format: `mongodb+srv://username:password@cluster.mongodb.net/vardhman-showroom`

## Configure Environment

Create `.env` file in project root:
```env
MONGODB_URI=mongodb://localhost:27017/vardhman-showroom
# OR for Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vardhman-showroom

PORT=5000
VITE_API_URL=http://localhost:5000/api
```

## Run the Application

### Terminal 1 - Backend
```bash
npm run server
```

### Terminal 2 - Frontend
```bash
npm run dev
```

### Or Both Together
```bash
npm run dev:full
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/admin/products` | Get all products with images (admin) |
| GET | `/api/admin/images` | Get all images grouped by product |
| GET | `/api/products/:productId/images` | Get images for specific product |
| POST | `/api/products/:productId/images` | Upload image (multipart/form-data) |
| PUT | `/api/admin/images/:imageId` | Update image (set primary) |
| DELETE | `/api/admin/images/:imageId` | Delete image |
| GET | `/api/images/:gridFsId` | Serve image from GridFS |

## Upload Image (Frontend)
```javascript
const formData = new FormData();
formData.append('image', file);
formData.append('categoryId', 'granite');
formData.append('isPrimary', 'true');

const response = await fetch(`/api/products/gr-1/images`, {
  method: 'POST',
  body: formData
});
```

## Product IDs Reference

Based on your data.js:
- **Granite**: gr-1, gr-2, gr-3, gr-4, gr-5
- **Tiles**: tl-1, tl-2, tl-3, tl-4, tl-5
- **Basins**: wb-1, wb-2, wb-3, wb-4, wb-5
- **Toilets**: ts-1, ts-2, ts-3, ts-4, ts-5
- **Ceramics**: mc-1, mc-2, mc-3, mc-4, mc-5

Category IDs: `granite`, `tiles`, `basins`, `toilets`, `ceramics`