import React from 'react';
import { VideoMetadata } from '../types';
import { ChevronLeftIcon, ChevronRightIcon, FolderOpenIcon } from './icons';
import VideoLibraryItem from './VideoLibraryItem';

interface VideoLibrarySidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  videos: VideoMetadata[];
  isLoading: boolean;
  error: string | null;
  onPlayVideo: (video: VideoMetadata) => void;
  onDeleteVideo: (id: string) => void;
  onDownloadVideo: (id: string) => void;
  onExtendVideo: (video: VideoMetadata) => void;
  selectedVideoId: string | null;
}

const VideoLibrarySidebar: React.FC<VideoLibrarySidebarProps> = ({
  isOpen,
  onToggle,
  videos,
  isLoading,
  error,
  onPlayVideo,
  onDeleteVideo,
  onDownloadVideo,
  onExtendVideo,
  selectedVideoId,
}) => {
  return (
    <div className="relative flex-shrink-0">
      {/* Toggle button - always visible */}
      <button
        onClick={onToggle}
        className={`absolute top-4 z-20 bg-gray-800 border border-gray-700 rounded-r-lg p-2 hover:bg-gray-700 transition-all ${
          isOpen ? 'left-72' : 'left-0'
        }`}
        title={isOpen ? 'Close library' : 'Open library'}
      >
        {isOpen ? (
          <ChevronLeftIcon className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronRightIcon className="w-4 h-4 text-gray-400" />
        )}
      </button>

      {/* Sidebar panel */}
      <div
        className={`h-full bg-gray-900 border-r border-gray-800 transition-all duration-300 overflow-hidden ${
          isOpen ? 'w-72' : 'w-0'
        }`}
      >
        <div className="h-full flex flex-col w-72">
          {/* Header */}
          <div className="p-4 border-b border-gray-800">
            <div className="flex items-center gap-2">
              <FolderOpenIcon className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-semibold text-white">Video Library</h2>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              {videos.length} video{videos.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {isLoading && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-indigo-500 border-t-transparent" />
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-900/20 border border-red-500/50 rounded-lg">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {!isLoading && !error && videos.length === 0 && (
              <div className="text-center py-8">
                <FolderOpenIcon className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No videos yet</p>
                <p className="text-gray-600 text-xs mt-1">
                  Generated videos will appear here
                </p>
              </div>
            )}

            {!isLoading &&
              !error &&
              videos.map((video) => (
                <VideoLibraryItem
                  key={video.id}
                  video={video}
                  isSelected={selectedVideoId === video.id}
                  onPlay={() => onPlayVideo(video)}
                  onDelete={() => onDeleteVideo(video.id)}
                  onDownload={() => onDownloadVideo(video.id)}
                  onExtend={() => onExtendVideo(video)}
                />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoLibrarySidebar;
