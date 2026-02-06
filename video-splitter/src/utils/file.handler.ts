import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

/**
 * Ensure required directories exist
 */
export function ensureDirectories(): void {
  const dirs = ['inputs', 'outputs'];
  
  dirs.forEach(dir => {
    const dirPath = path.join(process.cwd(), dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`Created directory: ${dirPath}`);
    }
  });
}

/**
 * Generate unique output filename
 */
export function generateOutputFilename(extension: string = 'mp4'): string {
  const timestamp = Date.now();
  const uniqueId = uuidv4().slice(0, 8);
  return `split-video-${timestamp}-${uniqueId}.${extension}`;
}

/**
 * Get output file path
 */
export function getOutputPath(filename: string): string {
  return path.join(process.cwd(), 'outputs', filename);
}

/**
 * Delete file safely
 */
export async function deleteFile(filePath: string): Promise<void> {
  try {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
      console.log(`Deleted file: ${filePath}`);
    }
  } catch (error) {
    console.error(`Error deleting file ${filePath}:`, error);
  }
}

/**
 * Cleanup temporary files
 */
export async function cleanupFiles(filePaths: string[]): Promise<void> {
  await Promise.all(filePaths.map(fp => deleteFile(fp)));
}

/**
 * Check if file exists
 */
export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}