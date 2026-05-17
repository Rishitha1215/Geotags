const fs = require('fs');
const path = require('path');

// Mocked video processor because ffmpeg is not available on the host system
// In a real environment, you would use fluent-ffmpeg here.
const processVideo = async (filePath) => {
  return new Promise((resolve) => {
    console.log(`[VideoProcessor] Mock processing for video at: ${filePath}`);
    
    // Simulate processing time
    setTimeout(() => {
      resolve({
        processed: true,
        metadata: {
          duration: 15.5,
          resolution: '1920x1080',
          codec: 'h264'
        },
        // In a real scenario, this would be the path to the watermarked video
        outputFilePath: filePath 
      });
    }, 1500);
  });
};

const extractVideoMetadata = async (filePath) => {
  return new Promise((resolve) => {
    console.log(`[VideoProcessor] Extracting metadata for: ${filePath}`);
    setTimeout(() => {
      resolve({
        hasGps: true,
        latitude: 37.7749,
        longitude: -122.4194,
        timestamp: new Date().toISOString()
      });
    }, 500);
  });
};

module.exports = {
  processVideo,
  extractVideoMetadata
};
