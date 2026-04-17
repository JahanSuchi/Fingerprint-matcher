# Fingerprint Matcher Frontend

A modern React frontend for the Fingerprint Matcher backend application.

## Features

- 🖱️ Drag & drop file upload
- 📱 Responsive design
- 🎨 Modern UI with animations
- ⚡ Real-time feedback
- 🔍 Image preview
- 📊 Match score display

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

The app will open at `http://localhost:3000`

## Usage

1. Upload two fingerprint images by dragging and dropping or clicking to select
2. Click "Match Fingerprints" to compare them
3. View the match result with score and threshold information
4. Use "Clear All" to reset and upload new images

## Supported Image Formats

- JPEG (.jpg, .jpeg)
- PNG (.png)
- BMP (.bmp)

## Backend Integration

This frontend is configured to connect to the Spring Boot backend running on `http://localhost:8081`. Make sure your backend is running before using the frontend.

## Build for Production

```bash
npm run build
```

This creates an optimized production build in the `build` folder.
