# Photobooth Backend Integration Guide

This document outlines the backend integration requirements for the ITS Photobooth Management System.

## 🚀 Quick Start

1. **Install Dependencies**
   ```bash
   npm install axios sonner
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env
   # Update REACT_APP_API_URL in .env file
   ```

3. **Backend Requirements**
   - REST API server running on the specified URL
   - CORS enabled for frontend domain
   - JSON responses for all endpoints

## 📡 API Endpoints Required

### Photos API (`/api/photos`)

#### `GET /api/photos?page=1&limit=10`
**Description**: Get paginated photos
**Response**:
```json
{
  "photos": [
    {
      "id": "uuid",
      "imageUrl": "https://...",
      "layout": "4-square",
      "frame": "classic",
      "filter": "halloween",
      "event": "event-id",
      "createdAt": "2025-11-07T...",
      "metadata": {
        "width": 640,
        "height": 480,
        "size": 12345
      }
    }
  ],
  "total": 150
}
```

#### `POST /api/photos`
**Description**: Save new photo
**Request Body**:
```json
{
  "imageData": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "layout": "4-square",
  "frame": "halloween",
  "filter": "vintage",
  "eventId": "event-uuid",
  "metadata": {
    "width": 640,
    "height": 480,
    "timestamp": "2025-11-07T..."
  }
}
```
**Response**: Photo object (same as GET)

#### `DELETE /api/photos/{id}`
**Description**: Delete photo
**Response**: `204 No Content`

#### `GET /api/photos/stats`
**Description**: Get photo statistics
**Response**:
```json
{
  "totalPhotos": 1250,
  "todayPhotos": 45,
  "popularFilter": "halloween",
  "popularFrame": "classic",
  "popularLayout": "4-square"
}
```

#### `POST /api/photos/{id}/print`
**Description**: Add photo to print queue
**Response**: `200 OK`

### Events API (`/api/events`)

#### `GET /api/events`
**Description**: Get all events
**Response**:
```json
[
  {
    "id": "uuid",
    "name": "Halloween Party 2025",
    "description": "Annual Halloween celebration",
    "isActive": true,
    "createdAt": "2025-11-07T..."
  }
]
```

#### `GET /api/events/active`
**Description**: Get currently active event
**Response**: Event object or `null`

#### `POST /api/events`
**Description**: Create new event
**Request Body**:
```json
{
  "name": "Christmas Party 2025",
  "description": "Holiday celebration"
}
```
**Response**: Event object

#### `PATCH /api/events/{id}/activate`
**Description**: Set event as active
**Response**: `200 OK`

### System API (`/api/system`)

#### `GET /api/system/health`
**Description**: System health check
**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2025-11-07T..."
}
```

#### `GET /api/system/camera`
**Description**: Camera system status
**Response**:
```json
{
  "available": true,
  "devices": [
    {
      "deviceId": "default",
      "label": "FaceTime HD Camera",
      "kind": "videoinput"
    }
  ]
}
```

## 🔐 Authentication

The system supports Bearer token authentication:

```javascript
// Headers automatically added by axios interceptor
{
  "Authorization": "Bearer your-jwt-token"
}
```

Token should be stored in `localStorage` with key `authToken`.

## 🎨 Filter & Frame Options

### Available Filters
- `none` - No Filter
- `grayscale` - Grayscale
- `sepia` - Sepia
- `vintage` - Vintage
- `warm` - Warm
- `cool` - Cool
- `brighten` - Brighten
- `contrast` - High Contrast
- `halloween` - Halloween (Orange tint)
- `christmas` - Christmas (Red/Green)
- `valentine` - Valentine (Pink)
- `summer` - Summer (Vibrant)
- `neon` - Neon (Cyan)
- `retro` - Retro
- `cyberpunk` - Cyberpunk (Blue)
- `dreamy` - Dreamy (Soft)

### Available Frames
- `classic` - Classic White
- `modern` - Modern Black
- `wood` - Wooden Frame
- `gold` - Gold Accent
- `silver` - Silver Chrome
- `rainbow` - Rainbow Gradient
- `halloween` - Halloween Orange
- `christmas` - Christmas Red
- `valentine` - Valentine Pink
- `neon` - Neon Blue

### Available Layouts
- `4-square` - 2x2 grid
- `6-square` - 3x2 grid
- `photo-strip` - Vertical strip
- `full-frame` - Single large photo

## 🛠️ Error Handling

The frontend handles these error scenarios:

- **401 Unauthorized**: Redirects to login
- **404 Not Found**: Shows appropriate message
- **500 Server Error**: Shows retry option
- **Network Error**: Shows offline message

All errors are displayed using toast notifications.

## 📱 Frontend Features

### Camera Integration
- Real-time camera preview
- Permission handling
- Device selection (future enhancement)
- Error recovery

### Photo Capture
- Canvas-based image processing
- Filter application during capture
- Base64 encoding for API transfer
- Metadata collection

### Print Integration
- Backend print queue
- Browser print fallback
- Print status tracking

### Event Management
- Dynamic event loading
- Active event selection
- Event-based photo organization

## 🔧 Configuration

### Environment Variables
```bash
# Required
VITE_API_URL=http://localhost:8000/api

# Optional
VITE_API_KEY=your-api-key
VITE_NODE_ENV=development
VITE_MAX_FILE_SIZE=10485760
```

### API Service Configuration
```typescript
// src/services/api.ts
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
```

## 🚦 Testing Backend Integration

### 1. Health Check
```bash
curl http://localhost:8000/api/system/health
```

### 2. Events Endpoint
```bash
curl http://localhost:8000/api/events
```

### 3. Photos Endpoint
```bash
curl "http://localhost:8000/api/photos?page=1&limit=5"
```

## 📊 Data Flow

1. **App Initialization**
   - Load events from `/api/events`
   - Get active event from `/api/events/active`
   - Check system health

2. **Photo Capture**
   - Capture from camera using Canvas API
   - Apply filters using pixel manipulation
   - Convert to base64 string

3. **Photo Save**
   - POST to `/api/photos` with image data
   - Store photo metadata
   - Update local state

4. **Photo Print**
   - POST to `/api/photos/{id}/print`
   - Add to backend print queue
   - Fallback to browser print

## 🎯 Performance Considerations

- **Image Compression**: Base64 images can be large. Consider implementing compression before API calls.
- **Pagination**: Photos are paginated to avoid loading large datasets.
- **Caching**: API responses can be cached for better performance.
- **Error Retry**: Failed API calls automatically retry with exponential backoff.

## 🔄 Migration from Static Data

All static data has been removed and replaced with:
- ✅ Dynamic event loading from API
- ✅ Photo saving to backend database
- ✅ Print queue integration
- ✅ Statistics from backend
- ✅ Error handling and loading states
- ✅ Toast notifications for user feedback

The application is now fully ready for backend integration!