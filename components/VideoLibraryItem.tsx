import React, { useState } from 'react';
import { VideoMetadata } from '../types';
import { FilmIcon, PlayIcon, DownloadIcon, TrashIcon, ArrowRightIcon } from './icons';

interface VideoLibraryItemProps {
  video: VideoMetadata;
  isSelected: boolean;
  onPlay: () => void;
  onDelete: () => void;
  onDownload: () => void;
  onExtend: () => void;
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return diffDays === 1 ? 'Yesterday' : `${diffDays} days ago`;
  }
  if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  }
  if (diffMinutes > 0) {
    return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
  }
  return 'Just now';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const VideoLibraryItem: React.FC<VideoLibraryItemProps> = ({
  video,
  isSelected,
  onPlay,
  onDelete,
  onDownload,
  onExtend,
}) => {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const handleDeleteClick = () => {
    if (showConfirmDelete) {
      onDelete();
      setShowConfirmDelete(false);
    } else {
      setShowConfirmDelete(true);
    }
  };

  const handleCancelDelete = () => {
    setShowConfirmDelete(false);
  };

  return (
    <div
      className={`p-3 rounded-lg border transition-colors ${
        isSelected
          ? 'bg-indigo-600/20 border-indigo-500'
          : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center">
          <FilmIcon className="w-5 h-5 text-gray-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p
            className="text-sm text-gray-200 truncate"
            title={video.prompt || 'No prompt'}
          >
            {video.prompt || 'No prompt'}
          </p>
          <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
            <span>{formatRelativeTime(video.createdAt)}</span>
            <span>|</span>
            <span>{formatFileSize(video.fileSize)}</span>
          </div>
        </div>
      </div>

      {showConfirmDelete ? (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs text-red-400">Delete?</span>
          <button
            onClick={handleDeleteClick}
            className="flex-1 px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
          >
            Yes
          </button>
          <button
            onClick={handleCancelDelete}
            className="flex-1 px-2 py-1 text-xs bg-gray-600 hover:bg-gray-500 text-white rounded transition-colors"
          >
            No
          </button>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-1">
          <button
            onClick={onPlay}
            className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded transition-colors"
            title="Play"
          >
            <PlayIcon className="w-3 h-3" />
            <span>Play</span>
          </button>
          <button
            onClick={onDownload}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
            title="Download"
          >
            <DownloadIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onExtend}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
            title="Extend"
          >
            <ArrowRightIcon className="w-4 h-4" />
          </button>
          <button
            onClick={handleDeleteClick}
            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded transition-colors"
            title="Delete"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default VideoLibraryItem;
