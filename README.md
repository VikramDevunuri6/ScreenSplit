# Video Splitter

## Overview
The Video Splitter project processes two vertical videos from the `inputs` folder and combines them into a single split-screen video.

## Features
- ✅ Reads two videos from the `inputs` folder automatically
- ✅ Output a single 9:16 video split horizontally (top/bottom)
- ✅ Each half is 1080x960 (9:8 aspect ratio)
- ✅ Videos fill the entire screen (no black bars) - uses smart cropping
- ✅ Audio from both videos is mixed together and audible
- ✅ Trim videos to shortest duration for sync
- ✅ Output format: MP4 (H.264)

## Installation

```bash
# Install dependencies
npm install

# Install FFmpeg (if not already installed)
brew install ffmpeg
