import { useState, useCallback, useEffect } from 'react';
import { VideoMetadata, GenerateVideoParams } from '../types';
import { videoLibraryService } from '../services/videoLibraryService';

export function useVideoLibrary() {
  const [videos, setVideos] = useState<VideoMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchVideos = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const videoList = await videoLibraryService.listVideos();
      setVideos(videoList);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch videos';
      setError(message);
      console.error('Error fetching videos:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveVideo = useCallback(async (blob: Blob, config: GenerateVideoParams) => {
    try {
      const savedVideo = await videoLibraryService.saveVideo(blob, config);
      setVideos(prev => [savedVideo, ...prev]);
      return savedVideo;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save video';
      console.error('Error saving video:', err);
      throw new Error(message);
    }
  }, []);

  const deleteVideo = useCallback(async (id: string) => {
    try {
      await videoLibraryService.deleteVideo(id);
      setVideos(prev => prev.filter(v => v.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete video';
      console.error('Error deleting video:', err);
      throw new Error(message);
    }
  }, []);

  const getVideoBlob = useCallback(async (id: string) => {
    return videoLibraryService.getVideoBlob(id);
  }, []);

  const getVideoMetadata = useCallback(async (id: string) => {
    return videoLibraryService.getVideoMetadata(id);
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  return {
    videos,
    isLoading,
    error,
    fetchVideos,
    saveVideo,
    deleteVideo,
    getVideoBlob,
    getVideoMetadata,
  };
}
