/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import {Video} from '@google/genai';
import React, {useCallback, useEffect, useState} from 'react';
import ApiKeyDialog from './components/ApiKeyDialog';
import {CurvedArrowDownIcon} from './components/icons';
import LoadingIndicator from './components/LoadingIndicator';
import PromptForm from './components/PromptForm';
import VideoLibrarySidebar from './components/VideoLibrarySidebar';
import VideoResult from './components/VideoResult';
import {useVideoLibrary} from './hooks/useVideoLibrary';
import {generateVideo} from './services/geminiService';
import {videoLibraryService} from './services/videoLibraryService';
import {
  AppState,
  GenerateVideoParams,
  GenerationMode,
  Resolution,
  VideoFile,
  VideoMetadata,
} from './types';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastConfig, setLastConfig] = useState<GenerateVideoParams | null>(
    null,
  );
  const [lastVideoObject, setLastVideoObject] = useState<Video | null>(null);
  const [lastVideoBlob, setLastVideoBlob] = useState<Blob | null>(null);
  const [showApiKeyDialog, setShowApiKeyDialog] = useState(false);

  // A single state to hold the initial values for the prompt form
  const [initialFormValues, setInitialFormValues] =
    useState<GenerateVideoParams | null>(null);

  // Sidebar and library state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [playingVideoUrl, setPlayingVideoUrl] = useState<string | null>(null);
  const {
    videos,
    isLoading: isLibraryLoading,
    error: libraryError,
    saveVideo,
    deleteVideo,
    getVideoBlob,
  } = useVideoLibrary();

  // Check for API key on initial load
  useEffect(() => {
    const checkApiKey = async () => {
      // Skip dialog when running locally (window.aistudio doesn't exist) - uses env variable instead
      if (!window.aistudio) {
        return;
      }
      try {
        if (!(await window.aistudio.hasSelectedApiKey())) {
          setShowApiKeyDialog(true);
        }
      } catch (error) {
        console.warn(
          'aistudio.hasSelectedApiKey check failed, assuming no key selected.',
          error,
        );
        setShowApiKeyDialog(true);
      }
    };
    checkApiKey();
  }, []);

  const showStatusError = (message: string) => {
    setErrorMessage(message);
    setAppState(AppState.ERROR);
  };

  const handleGenerate = useCallback(async (params: GenerateVideoParams) => {
    // Only check for API key selection when running in AI Studio
    if (window.aistudio) {
      try {
        if (!(await window.aistudio.hasSelectedApiKey())) {
          setShowApiKeyDialog(true);
          return;
        }
      } catch (error) {
        console.warn(
          'aistudio.hasSelectedApiKey check failed, assuming no key selected.',
          error,
        );
        setShowApiKeyDialog(true);
        return;
      }
    }
    // When running locally, proceed directly (uses GEMINI_API_KEY from env)

    setAppState(AppState.LOADING);
    setErrorMessage(null);
    setLastConfig(params);
    // Reset initial form values for the next fresh start
    setInitialFormValues(null);

    try {
      const {objectUrl, blob, video} = await generateVideo(params);
      setVideoUrl(objectUrl);
      setLastVideoBlob(blob);
      setLastVideoObject(video);
      setAppState(AppState.SUCCESS);

      // Auto-save to library
      try {
        await saveVideo(blob, params);
      } catch (saveError) {
        console.warn('Failed to auto-save video to library:', saveError);
      }
    } catch (error) {
      console.error('Video generation failed:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'An unknown error occurred.';

      let userFriendlyMessage = `Video generation failed: ${errorMessage}`;
      let shouldOpenDialog = false;

      if (typeof errorMessage === 'string') {
        if (errorMessage.includes('Requested entity was not found.')) {
          userFriendlyMessage =
            'Model not found. This can be caused by an invalid API key or permission issues. Please check your API key.';
          shouldOpenDialog = true;
        } else if (
          errorMessage.includes('API_KEY_INVALID') ||
          errorMessage.includes('API key not valid') ||
          errorMessage.toLowerCase().includes('permission denied')
        ) {
          userFriendlyMessage =
            'Your API key is invalid or lacks permissions. Please select a valid, billing-enabled API key.';
          shouldOpenDialog = true;
        }
      }

      setErrorMessage(userFriendlyMessage);
      setAppState(AppState.ERROR);

      if (shouldOpenDialog) {
        setShowApiKeyDialog(true);
      }
    }
  }, [saveVideo]);

  const handleRetry = useCallback(() => {
    if (lastConfig) {
      handleGenerate(lastConfig);
    }
  }, [lastConfig, handleGenerate]);

  const handleApiKeyDialogContinue = async () => {
    setShowApiKeyDialog(false);
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
    }
    if (appState === AppState.ERROR && lastConfig) {
      handleRetry();
    }
  };

  const handleNewVideo = useCallback(() => {
    setAppState(AppState.IDLE);
    setVideoUrl(null);
    setErrorMessage(null);
    setLastConfig(null);
    setLastVideoObject(null);
    setLastVideoBlob(null);
    setInitialFormValues(null); // Clear the form state
  }, []);

  const handleTryAgainFromError = useCallback(() => {
    if (lastConfig) {
      setInitialFormValues(lastConfig);
      setAppState(AppState.IDLE);
      setErrorMessage(null);
    } else {
      // Fallback to a fresh start if there's no last config
      handleNewVideo();
    }
  }, [lastConfig, handleNewVideo]);

  const handleExtend = useCallback(async () => {
    if (lastConfig && lastVideoBlob && lastVideoObject) {
      try {
        const file = new File([lastVideoBlob], 'last_video.mp4', {
          type: lastVideoBlob.type,
        });
        const videoFile: VideoFile = {file, base64: ''};

        setInitialFormValues({
          ...lastConfig, // Carry over model, aspect ratio
          mode: GenerationMode.EXTEND_VIDEO,
          prompt: '', // Start with a blank prompt
          inputVideo: videoFile, // for preview in the form
          inputVideoObject: lastVideoObject, // for the API call
          resolution: Resolution.P720, // Extend requires 720p
          // Reset other media types
          startFrame: null,
          endFrame: null,
          referenceImages: [],
          styleImage: null,
          isLooping: false,
        });

        setAppState(AppState.IDLE);
        setVideoUrl(null);
        setErrorMessage(null);
      } catch (error) {
        console.error('Failed to process video for extension:', error);
        const message =
          error instanceof Error ? error.message : 'An unknown error occurred.';
        showStatusError(`Failed to prepare video for extension: ${message}`);
      }
    }
  }, [lastConfig, lastVideoBlob, lastVideoObject]);

  // Library handlers
  const handlePlayLibraryVideo = useCallback((video: VideoMetadata) => {
    setSelectedVideoId(video.id);
    setPlayingVideoUrl(videoLibraryService.getVideoUrl(video.id));
  }, []);

  const handleClosePlayback = useCallback(() => {
    setSelectedVideoId(null);
    setPlayingVideoUrl(null);
  }, []);

  const handleDeleteLibraryVideo = useCallback(async (id: string) => {
    try {
      await deleteVideo(id);
      if (selectedVideoId === id) {
        setSelectedVideoId(null);
        setPlayingVideoUrl(null);
      }
    } catch (error) {
      console.error('Failed to delete video:', error);
    }
  }, [deleteVideo, selectedVideoId]);

  const handleDownloadLibraryVideo = useCallback((id: string) => {
    window.open(videoLibraryService.getDownloadUrl(id), '_blank');
  }, []);

  const handleExtendLibraryVideo = useCallback(async (video: VideoMetadata) => {
    try {
      const blob = await getVideoBlob(video.id);
      const file = new File([blob], 'library_video.mp4', { type: 'video/mp4' });
      const videoFile: VideoFile = { file, base64: '' };

      setInitialFormValues({
        prompt: '',
        model: video.model as any,
        aspectRatio: video.aspectRatio as any,
        resolution: Resolution.P720,
        mode: GenerationMode.EXTEND_VIDEO,
        inputVideo: videoFile,
        inputVideoObject: null, // Will need to re-upload
        startFrame: null,
        endFrame: null,
        referenceImages: [],
        styleImage: null,
        isLooping: false,
      });

      setAppState(AppState.IDLE);
      setVideoUrl(null);
      setPlayingVideoUrl(null);
      setSelectedVideoId(null);
      setErrorMessage(null);
    } catch (error) {
      console.error('Failed to prepare video for extension:', error);
    }
  }, [getVideoBlob]);

  const renderError = (message: string) => (
    <div className="text-center bg-red-900/20 border border-red-500 p-8 rounded-lg">
      <h2 className="text-2xl font-bold text-red-400 mb-4">Error</h2>
      <p className="text-red-300">{message}</p>
      <button
        onClick={handleTryAgainFromError}
        className="mt-6 px-6 py-2 bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors">
        Try Again
      </button>
    </div>
  );

  return (
    <div className="h-screen bg-black text-gray-200 flex font-sans overflow-hidden">
      {showApiKeyDialog && (
        <ApiKeyDialog onContinue={handleApiKeyDialogContinue} />
      )}

      {/* Video playback modal */}
      {playingVideoUrl && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={handleClosePlayback}
        >
          <div
            className="bg-gray-900 rounded-lg p-4 max-w-4xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={playingVideoUrl}
              controls
              autoPlay
              className="w-full rounded-lg"
            />
            <button
              onClick={handleClosePlayback}
              className="mt-4 w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <VideoLibrarySidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        videos={videos}
        isLoading={isLibraryLoading}
        error={libraryError}
        onPlayVideo={handlePlayLibraryVideo}
        onDeleteVideo={handleDeleteLibraryVideo}
        onDownloadVideo={handleDownloadLibraryVideo}
        onExtendVideo={handleExtendLibraryVideo}
        selectedVideoId={selectedVideoId}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="py-6 flex justify-center items-center px-8 relative z-10">
          <h1 className="text-5xl font-semibold tracking-wide text-center bg-gradient-to-r from-indigo-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
            Veo Studio
          </h1>
        </header>
        <main className="w-full max-w-4xl mx-auto flex-grow flex flex-col p-4">
          {appState === AppState.IDLE ? (
            <>
              <div className="flex-grow flex items-center justify-center">
                <div className="relative text-center">
                  <h2 className="text-3xl text-gray-600">
                    Type in the prompt box to start
                  </h2>
                  <CurvedArrowDownIcon className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-24 h-24 text-gray-700 opacity-60" />
                </div>
              </div>
              <div className="pb-4">
                <PromptForm
                  onGenerate={handleGenerate}
                  initialValues={initialFormValues}
                />
              </div>
            </>
          ) : (
            <div className="flex-grow flex items-center justify-center">
              {appState === AppState.LOADING && <LoadingIndicator />}
              {appState === AppState.SUCCESS && videoUrl && (
                <VideoResult
                  videoUrl={videoUrl}
                  onRetry={handleRetry}
                  onNewVideo={handleNewVideo}
                  onExtend={handleExtend}
                  canExtend={lastConfig?.resolution === Resolution.P720}
                />
              )}
              {appState === AppState.SUCCESS &&
                !videoUrl &&
                renderError(
                  'Video generated, but URL is missing. Please try again.',
                )}
              {appState === AppState.ERROR &&
                errorMessage &&
                renderError(errorMessage)}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
