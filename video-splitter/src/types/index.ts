export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
}

export interface ProcessingOptions {
  outputWidth: number;
  outputHeight: number;
  targetFps?: number;
}

export interface ProcessingResult {
  success: boolean;
  outputPath?: string;
  message: string;
  error?: string;
}