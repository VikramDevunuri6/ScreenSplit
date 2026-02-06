import ffmpeg from 'fluent-ffmpeg';
import { VideoMetadata, ProcessingOptions } from '../types';

/**
 * Core FFmpeg command to split and combine two videos horizontally
 * 
 * UPDATES:
 * 1. Videos now fill the entire screen (no black bars) using crop
 * 2. Audio from both videos is mixed together and audible
 * 
 * Command breakdown:
 * 1. Input two videos
 * 2. Scale both videos to fill 1080x960, crop excess (no black bars)
 * 3. Set frame rate to match
 * 4. Mix audio from both videos at equal volume
 * 5. Stack videos vertically using vstack filter
 * 6. Trim to shortest duration
 * 7. Encode to H.264 with good quality
 */
export function createSplitScreenCommand(
  video1Path: string,
  video2Path: string,
  outputPath: string,
  options: ProcessingOptions
): ffmpeg.FfmpegCommand {
  const { outputWidth, outputHeight, targetFps = 30 } = options;
  
  // Each half height (1080x960 for top and bottom)
  const halfHeight = outputHeight / 2;

  const command = ffmpeg()
    // Input video 1 (top half)
    .input(video1Path)
    // Input video 2 (bottom half)
    .input(video2Path)
    
    // Complex filter for processing
    .complexFilter([
      // Scale video 1 to fill 1080x960 (crop to fit, no black bars)
      // force_original_aspect_ratio=increase ensures the video fills the space
      // crop ensures exact dimensions
      `[0:v]scale=${outputWidth}:${halfHeight}:force_original_aspect_ratio=increase,` +
      `crop=${outputWidth}:${halfHeight},fps=${targetFps},setsar=1[v0]`,
      
      // Scale video 2 to fill 1080x960 (crop to fit, no black bars)
      `[1:v]scale=${outputWidth}:${halfHeight}:force_original_aspect_ratio=increase,` +
      `crop=${outputWidth}:${halfHeight},fps=${targetFps},setsar=1[v1]`,
      
      // Mix audio from both videos
      // Each at 50% volume to prevent clipping
      // apad adds silence if audio is shorter than video
      `[0:a]volume=0.5,apad[a0]`,
      `[1:a]volume=0.5,apad[a1]`,
      `[a0][a1]amix=inputs=2:duration=shortest:dropout_transition=2[outa]`,
      
      // Stack videos vertically (top = video1, bottom = video2)
      `[v0][v1]vstack=inputs=2[outv]`
    ])
    
    // Map the processed video and mixed audio streams
    .outputOptions([
      '-map', '[outv]',
      '-map', '[outa]'
    ])
    
    // Use shortest video duration to avoid sync issues
    .outputOptions('-shortest')
    
    // Video codec settings (H.264)
    .videoCodec('libx264')
    .outputOptions([
      '-preset', 'medium',      // Balance between speed and compression
      '-crf', '23',             // Quality (lower = better, 18-28 is good range)
      '-pix_fmt', 'yuv420p'     // Pixel format for compatibility
    ])
    
    // Audio codec settings
    .audioCodec('aac')
    .audioBitrate('192k')       // High quality audio
    .audioChannels(2)           // Stereo output
    .audioFrequency(44100)      // Standard sample rate
    
    // Output file
    .output(outputPath);

  return command;
}

/**
 * Execute FFmpeg command with progress tracking
 */
export function executeFFmpegCommand(
  command: ffmpeg.FfmpegCommand,
  metadata: VideoMetadata
): Promise<void> {
  return new Promise((resolve, reject) => {
    command
      .on('start', (commandLine) => {
        console.log('FFmpeg command:', commandLine);
      })
      .on('progress', (progress) => {
        if (progress.percent) {
          console.log(`Processing: ${Math.round(progress.percent)}% done`);
        }
      })
      .on('end', () => {
        console.log('Video processing completed successfully');
        resolve();
      })
      .on('error', (err, stdout, stderr) => {
        console.error('FFmpeg error:', err.message);
        console.error('FFmpeg stderr:', stderr);
        reject(new Error(`FFmpeg processing failed: ${err.message}`));
      })
      .run();
  });
}