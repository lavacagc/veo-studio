import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface VideoMetadata {
  id: string;
  filename: string;
  prompt: string;
  model: string;
  aspectRatio: string;
  resolution: string;
  mode: string;
  createdAt: string;
  fileSize: number;
}

interface MetadataIndex {
  videos: VideoMetadata[];
}

const VIDEOS_DIR = path.join(__dirname, '../videos');
const METADATA_FILE = path.join(VIDEOS_DIR, 'metadata.json');

export async function ensureVideosDirectory(): Promise<void> {
  await fs.ensureDir(VIDEOS_DIR);
  if (!(await fs.pathExists(METADATA_FILE))) {
    await fs.writeJson(METADATA_FILE, { videos: [] });
  }
}

export async function loadMetadataIndex(): Promise<VideoMetadata[]> {
  await ensureVideosDirectory();
  const data: MetadataIndex = await fs.readJson(METADATA_FILE);
  return data.videos;
}

export async function saveMetadataIndex(videos: VideoMetadata[]): Promise<void> {
  await ensureVideosDirectory();
  await fs.writeJson(METADATA_FILE, { videos }, { spaces: 2 });
}

export async function addVideo(
  buffer: Buffer,
  metadata: Omit<VideoMetadata, 'id' | 'filename' | 'createdAt' | 'fileSize'>
): Promise<VideoMetadata> {
  await ensureVideosDirectory();

  const id = uuidv4();
  const filename = `${id}.mp4`;
  const filepath = path.join(VIDEOS_DIR, filename);

  await fs.writeFile(filepath, buffer);

  const newVideo: VideoMetadata = {
    id,
    filename,
    prompt: metadata.prompt,
    model: metadata.model,
    aspectRatio: metadata.aspectRatio,
    resolution: metadata.resolution,
    mode: metadata.mode,
    createdAt: new Date().toISOString(),
    fileSize: buffer.length,
  };

  const videos = await loadMetadataIndex();
  videos.unshift(newVideo);
  await saveMetadataIndex(videos);

  return newVideo;
}

export async function deleteVideo(id: string): Promise<boolean> {
  const videos = await loadMetadataIndex();
  const videoIndex = videos.findIndex(v => v.id === id);

  if (videoIndex === -1) {
    return false;
  }

  const video = videos[videoIndex];
  const filepath = path.join(VIDEOS_DIR, video.filename);

  if (await fs.pathExists(filepath)) {
    await fs.remove(filepath);
  }

  videos.splice(videoIndex, 1);
  await saveMetadataIndex(videos);

  return true;
}

export function getVideoPath(id: string, videos: VideoMetadata[]): string | null {
  const video = videos.find(v => v.id === id);
  if (!video) return null;
  return path.join(VIDEOS_DIR, video.filename);
}

export async function getVideoById(id: string): Promise<VideoMetadata | null> {
  const videos = await loadMetadataIndex();
  return videos.find(v => v.id === id) || null;
}
