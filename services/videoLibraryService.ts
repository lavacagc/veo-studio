import { VideoMetadata, VideoLibraryResponse, GenerateVideoParams } from '../types';

const API_BASE = '/api';

export const videoLibraryService = {
  async listVideos(): Promise<VideoMetadata[]> {
    const response = await fetch(`${API_BASE}/videos`);
    if (!response.ok) {
      throw new Error('Failed to list videos');
    }
    const data: VideoLibraryResponse = await response.json();
    return data.videos;
  },

  async saveVideo(
    blob: Blob,
    config: GenerateVideoParams
  ): Promise<VideoMetadata> {
    const formData = new FormData();
    formData.append('video', blob, 'video.mp4');
    formData.append(
      'metadata',
      JSON.stringify({
        prompt: config.prompt,
        model: config.model,
        aspectRatio: config.aspectRatio,
        resolution: config.resolution,
        mode: config.mode,
      })
    );

    const response = await fetch(`${API_BASE}/videos`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to save video');
    }

    return response.json();
  },

  async deleteVideo(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/videos/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Failed to delete video');
    }
  },

  async getVideoMetadata(id: string): Promise<VideoMetadata> {
    const response = await fetch(`${API_BASE}/videos/${id}/metadata`);
    if (!response.ok) {
      throw new Error('Failed to get video metadata');
    }
    return response.json();
  },

  async getVideoBlob(id: string): Promise<Blob> {
    const response = await fetch(`${API_BASE}/videos/${id}`);
    if (!response.ok) {
      throw new Error('Failed to get video');
    }
    return response.blob();
  },

  getVideoUrl(id: string): string {
    return `${API_BASE}/videos/${id}`;
  },

  getDownloadUrl(id: string): string {
    return `${API_BASE}/videos/${id}/download`;
  },
};
