import { ProcessingResult, ProcessingOptions } from '../types';
import { getVideoMetadata, validateInputVideos } from '../utils/video.validator';
import { generateOutputFilename, getOutputPath } from '../utils/file.handler';
import { createSplitScreenCommand, executeFFmpegCommand } from './ffmpeg.service';

/**
 * Main video processing function
 * Combines two vertical videos into one split-screen video
 */
export async function processVideos(
  video1Path: string,
  video2Path: string
): Promise<ProcessingResult> {
  try {
    // Step 1: Validate both videos
    console.log('Validating input videos...');
    const validation = await validateInputVideos(video1Path, video2Path);
    
    if (!validation.valid) {
      return {
        success: false,
        message: 'Video validation failed',
        error: validation.error
      };
    }

    // Step 2: Get metadata from both videos
    console.log('Extracting video metadata...');
    const [metadata1, metadata2] = await Promise.all([
      getVideoMetadata(video1Path),
      getVideoMetadata(video2Path)
    ]);

    console.log('Video 1:', metadata1);
    console.log('Video 2:', metadata2);

    // Step 3: Determine processing options
    const targetFps = Math.min(metadata1.fps, metadata2.fps); // Use lower FPS
    const options: ProcessingOptions = {
      outputWidth: 1080,
      outputHeight: 1920,  // Full 9:16 output (each half will be 1080x960)
      targetFps
    };

    // Step 4: Generate output path
    const outputFilename = generateOutputFilename('mp4');
    const outputPath = getOutputPath(outputFilename);

    console.log(`Output will be saved to: ${outputPath}`);

    // Step 5: Create and execute FFmpeg command
    console.log('Starting video processing...');
    const command = createSplitScreenCommand(
      video1Path,
      video2Path,
      outputPath,
      options
    );

    await executeFFmpegCommand(command, metadata1);

    // Step 6: Return success result
    return {
      success: true,
      outputPath,
      message: 'Videos successfully combined into split-screen format'
    };

  } catch (error) {
    console.error('Processing error:', error);
    return {
      success: false,
      message: 'Video processing failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Process and cleanup uploaded files
 */
export async function processAndCleanup(
  video1Path: string,
  video2Path: string,
  cleanupInputs: boolean = true
): Promise<ProcessingResult> {
  const result = await processVideos(video1Path, video2Path);

  // Cleanup input files if requested
  if (cleanupInputs) {
    const { cleanupFiles } = require('../utils/file.handler');
    await cleanupFiles([video1Path, video2Path]);
  }

  return result;
}