import { Express, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { MulterRequest } from '../types';
import { processAndCleanup } from '../services/video.processor';
import { ensureDirectories } from '../utils/file.handler';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only video files are allowed.'));
    }
  }
});

/**
 * Setup API routes
 */
export function setRoutes(app: Express): void {
  // Ensure directories exist
  ensureDirectories();

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'Video Splitter API is running' });
  });

  // Main video processing endpoint
  app.post(
    '/api/process',
    upload.fields([
      { name: 'video1', maxCount: 1 },
      { name: 'video2', maxCount: 1 }
    ]),
    async (req: MulterRequest, res: Response) => {
      try {
        // Validate uploaded files
        if (!req.files || !req.files['video1'] || !req.files['video2']) {
          return res.status(400).json({
            success: false,
            message: 'Both video1 and video2 files are required'
          });
        }

        const video1File = req.files['video1'][0];
        const video2File = req.files['video2'][0];

        console.log(`Processing videos: ${video1File.filename}, ${video2File.filename}`);

        // Process videos
        const result = await processAndCleanup(
          video1File.path,
          video2File.path,
          true // Cleanup input files after processing
        );

        if (result.success) {
          return res.json({
            success: true,
            message: result.message,
            outputFile: path.basename(result.outputPath || ''),
            downloadUrl: `/api/download/${path.basename(result.outputPath || '')}`
          });
        } else {
          return res.status(500).json({
            success: false,
            message: result.message,
            error: result.error
          });
        }

      } catch (error) {
        console.error('Route error:', error);
        return res.status(500).json({
          success: false,
          message: 'Internal server error',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  );

  // Download processed video endpoint
  app.get('/api/download/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(process.cwd(), 'outputs', filename);

    res.download(filePath, (err) => {
      if (err) {
        console.error('Download error:', err);
        res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }
    });
  });
}