import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs-extra';
import {
  loadMetadataIndex,
  addVideo,
  deleteVideo,
  getVideoPath,
  getVideoById,
  ensureVideosDirectory,
} from './videoStorage';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

// Initialize videos directory on startup
ensureVideosDirectory();

// GET /api/videos - List all videos
app.get('/api/videos', async (_req, res) => {
  try {
    const videos = await loadMetadataIndex();
    res.json({ videos, total: videos.length });
  } catch (error) {
    console.error('Error listing videos:', error);
    res.status(500).json({ error: 'Failed to list videos' });
  }
});

// GET /api/videos/:id - Get video file for playback
app.get('/api/videos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const videos = await loadMetadataIndex();
    const videoPath = getVideoPath(id, videos);

    if (!videoPath || !(await fs.pathExists(videoPath))) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const stat = await fs.stat(videoPath);
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      const chunkSize = end - start + 1;

      const stream = fs.createReadStream(videoPath, { start, end });
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': 'video/mp4',
      });
      stream.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': stat.size,
        'Content-Type': 'video/mp4',
      });
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error('Error serving video:', error);
    res.status(500).json({ error: 'Failed to serve video' });
  }
});

// GET /api/videos/:id/metadata - Get metadata for a specific video
app.get('/api/videos/:id/metadata', async (req, res) => {
  try {
    const { id } = req.params;
    const video = await getVideoById(id);

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json(video);
  } catch (error) {
    console.error('Error getting video metadata:', error);
    res.status(500).json({ error: 'Failed to get video metadata' });
  }
});

// POST /api/videos - Save a new video
app.post('/api/videos', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file provided' });
    }

    const metadata = JSON.parse(req.body.metadata || '{}');

    const savedVideo = await addVideo(req.file.buffer, {
      prompt: metadata.prompt || '',
      model: metadata.model || '',
      aspectRatio: metadata.aspectRatio || '',
      resolution: metadata.resolution || '',
      mode: metadata.mode || '',
    });

    res.status(201).json(savedVideo);
  } catch (error) {
    console.error('Error saving video:', error);
    res.status(500).json({ error: 'Failed to save video' });
  }
});

// DELETE /api/videos/:id - Delete a video
app.delete('/api/videos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await deleteVideo(id);

    if (!deleted) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting video:', error);
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

// GET /api/videos/:id/download - Download video with Content-Disposition
app.get('/api/videos/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    const video = await getVideoById(id);

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const videos = await loadMetadataIndex();
    const videoPath = getVideoPath(id, videos);

    if (!videoPath || !(await fs.pathExists(videoPath))) {
      return res.status(404).json({ error: 'Video file not found' });
    }

    const filename = video.prompt
      ? `${video.prompt.slice(0, 50).replace(/[^a-zA-Z0-9]/g, '_')}.mp4`
      : `video_${id}.mp4`;

    res.download(videoPath, filename);
  } catch (error) {
    console.error('Error downloading video:', error);
    res.status(500).json({ error: 'Failed to download video' });
  }
});

app.listen(PORT, () => {
  console.log(`Video library server running on http://localhost:${PORT}`);
});
