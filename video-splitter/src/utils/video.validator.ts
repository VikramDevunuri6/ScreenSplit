import ffmpeg from 'fluent-ffmpeg';
import { VideoMetadata } from '../types';

/**
 * Get video metadata using FFprobe
 */
export function getVideoMetadata(filePath: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(new Error(`Failed to probe video: ${err.message}`));
        return;
      }

      const videoStream = metadata.streams.find(s => s.codec_type === 'video');
      
      if (!videoStream) {
        reject(new Error('No video stream found'));
        return;
      }

      // Extract FPS from avg_frame_rate (e.g., "30/1" or "30000/1001")
      let fps = 30;
      if (videoStream.avg_frame_rate) {
        const [num, den] = videoStream.avg_frame_rate.split('/').map(Number);
        fps = num / den;
      }

      resolve({
        duration: metadata.format.duration || 0,
        width: videoStream.width || 0,
        height: videoStream.height || 0,
        fps: Math.round(fps),
        codec: videoStream.codec_name || 'unknown'
      });
    });
  });
}

/**
 * Validate video format and dimensions
 */
export async function validateVideo(filePath: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const metadata = await getVideoMetadata(filePath);

    // Check if video exists
    if (metadata.duration === 0) {
      return { valid: false, error: 'Invalid video file or duration is 0' };
    }

    // Check if it's a vertical video (height > width)
    if (metadata.height <= metadata.width) {
      return { 
        valid: false, 
        error: `Video must be vertical (9:16 aspect ratio). Current: ${metadata.width}x${metadata.height}` 
      };
    }

    // Warn if not exactly 9:16 (but don't fail)
    const aspectRatio = metadata.width / metadata.height;
    const target916Ratio = 9 / 16;
    
    if (Math.abs(aspectRatio - target916Ratio) > 0.01) {
      console.warn(`Video aspect ratio is ${aspectRatio.toFixed(2)}, expected 0.56 (9:16)`);
    }

    return { valid: true };
  } catch (error) {
    return { 
      valid: false, 
      error: error instanceof Error ? error.message : 'Unknown validation error' 
    };
  }
}

/**
 * Validate both input videos
 */
export async function validateInputVideos(
  video1Path: string, 
  video2Path: string
): Promise<{ valid: boolean; error?: string }> {
  const validation1 = await validateVideo(video1Path);
  if (!validation1.valid) {
    return { valid: false, error: `Video 1: ${validation1.error}` };
  }

  const validation2 = await validateVideo(video2Path);
  if (!validation2.valid) {
    return { valid: false, error: `Video 2: ${validation2.error}` };
  }

  return { valid: true };
}