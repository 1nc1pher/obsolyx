# Image Upload System

## Overview
This system allows admins to upload product and category images directly from their computer instead of using external URLs.

## Features
- ✅ Direct file upload from computer
- ✅ Image preview before submission
- ✅ Support for JPG, PNG, GIF, WEBP formats
- ✅ Maximum file size: 5MB
- ✅ Automatic image storage and URL generation
- ✅ Remove/replace images before uploading

## How to Use

### For Admins:

1. **Adding a Product with Image:**
   - Go to Admin Panel → Products
   - Click "Add Product"
   - Fill in product details
   - Click "📷 Choose Image" button
   - Select an image file from your computer
   - Preview the image
   - Click "Add Product" to upload and save

2. **Adding a Category with Image:**
   - Go to Admin Panel → Categories
   - Click "Add Category"
   - Fill in category details
   - Click "📷 Choose Image" button
   - Select an image file from your computer
   - Preview the image
   - Click "Add Category" to upload and save

## Technical Details

### Backend
- **Package:** multer (for handling multipart/form-data)
- **Storage:** Local file system in `backend/uploads/`
- **Endpoints:**
  - `POST /api/upload/product` - Upload product image
  - `POST /api/upload/category` - Upload category image
  - `DELETE /api/upload/:type/:filename` - Delete uploaded image

### Frontend
- **Component:** Admin.jsx
- **Features:**
  - File input with custom styling
  - Image preview with FileReader API
  - Progress indication during upload
  - Remove image option

### File Structure
```
backend/
  uploads/
    products/      # Product images stored here
    categories/    # Category images stored here
  routes/
    uploadRoutes.js  # Upload endpoints
```

### Image Sizing
- Product cards use `object-fit: cover` to ensure images fit perfectly
- Images maintain aspect ratio
- Responsive design for all screen sizes

## Allowed File Types
- JPEG (.jpg, .jpeg)
- PNG (.png)
- GIF (.gif)
- WEBP (.webp)

## Size Limits
- Maximum file size: 5MB
- Images are stored as-is (no compression)
- Unique filenames generated using timestamp + random number

## Security
- File type validation (only images allowed)
- File size validation (max 5MB)
- Unique filenames prevent overwriting
- Stored outside web root with static serving configured

## Future Enhancements
- [ ] Image compression/optimization
- [ ] Multiple image upload support
- [ ] Image cropping/editing
- [ ] Cloud storage integration (S3, Cloudinary)
- [ ] Thumbnail generation
