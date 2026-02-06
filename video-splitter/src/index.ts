import path from 'path';
import fs from 'fs';
import { processVideos } from './services/video.processor';
import { ensureDirectories } from './utils/file.handler';

// Ensure required directories exist
const inputDir = path.join(process.cwd(), 'inputs');
const outputDir = path.join(process.cwd(), 'outputs');

/**
 * Get video files from inputs folder
 */
function getInputVideos(): string[] {
  if (!fs.existsSync(inputDir)) {
    fs.mkdirSync(inputDir, { recursive: true });
    console.log(`Created inputs directory: ${inputDir}`);
  }

  const files = fs.readdirSync(inputDir);
  const videoExtensions = ['.mp4', '.mov', '.avi', '.mkv', '.m4v'];
  
  return files
    .filter(file => videoExtensions.includes(path.extname(file).toLowerCase()))
    .map(file => path.join(inputDir, file))
    .sort(); // Sort alphabetically
}

/**
 * Main processing function
 */
async function main() {
  console.log('🎬 Video Splitter - Processing from inputs folder\n');

  // Ensure directories exist
  ensureDirectories();
  
  if (!fs.existsSync(inputDir)) {
    fs.mkdirSync(inputDir, { recursive: true });
  }

  // Get video files
  const videoFiles = getInputVideos();

  if (videoFiles.length < 2) {
    console.error('❌ Error: Need at least 2 video files in the inputs folder');
    console.log(`\nFound ${videoFiles.length} video(s):`);
    videoFiles.forEach((file, idx) => {
      console.log(`  ${idx + 1}. ${path.basename(file)}`);
    });
    console.log('\nPlease add video files to:', inputDir);
    process.exit(1);
  }

  // Use first two videos
  const video1Path = videoFiles[0];
  const video2Path = videoFiles[1];

  console.log('📂 Input videos:');
  console.log(`  Top half:    ${path.basename(video1Path)}`);
  console.log(`  Bottom half: ${path.basename(video2Path)}`);
  console.log('');

  if (videoFiles.length > 2) {
    console.log(`⚠️  Note: Found ${videoFiles.length} videos, using first 2 only\n`);
  }

  try {
    // Process videos
    const result = await processVideos(video1Path, video2Path);

    if (result.success) {
      console.log('\n✅ Success!');
      console.log(`📹 Output saved to: ${result.outputPath}`);
      console.log(`📁 Output folder: ${outputDir}`);
    } else {
      console.error('\n❌ Processing failed');
      console.error(`Error: ${result.error || result.message}`);
      process.exit(1);
    }
  } catch (error) {
    console.error('\n❌ Unexpected error:', error);
    process.exit(1);
  }
}

// Run the main function
main();