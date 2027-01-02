'use client';
import { useEffect, useId, useRef, useState } from 'react';

interface YTPlayer {
  destroy?: () => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement | string,
    opts: {
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const timer = setTimeout(() => {
      ytApiPromise = null;
      reject(new Error('YouTube IFrame API timeout'));
    }, 5000);

    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      prev?.();
      if (window.YT?.Player) resolve(window.YT);
      else {
        ytApiPromise = null;
        reject(new Error('YouTube IFrame API failed'));
      }
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => {
        clearTimeout(timer);
        ytApiPromise = null;
        reject(new Error('Could not load YouTube IFrame API'));
      };
      document.head.appendChild(s);
    }
  });
  return ytApiPromise;
}

export interface YouTubeAcademyPlayerProps {
  youtubeVideoId?: string;
  playlistId?: string;
  title: string;
  autoPlay?: boolean;
  onProgress?: (pct: number) => void;
  onEnded?: () => void;
  onPlaybackError?: (code: number) => void;
}

export default function YouTubeAcademyPlayer({
  youtubeVideoId,
  playlistId,
  title,
  autoPlay = false,
  onProgress,
  onEnded,
  onPlaybackError,
}: YouTubeAcademyPlayerProps) {
  const iframeId = `yt_frame_${useId().replace(/:/g, '_')}`;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onProgressRef = useRef(onProgress);
  const onEndedRef = useRef(onEnded);
  const onErrorRef = useRef(onPlaybackError);
  onProgressRef.current = onProgress;
  onEndedRef.current = onEnded;
  onErrorRef.current = onPlaybackError;

  const embedSrc = youtubeVideoId
    ? `https://www.youtube-nocookie.com/embed/${youtubeVideoId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1&autoplay=${autoPlay ? 1 : 0}${playlistId ? `&list=${playlistId}` : ''}`
    : playlistId
      ? `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}&enablejsapi=1&rel=0&playsinline=1&autoplay=${autoPlay ? 1 : 0}`
      : '';

  useEffect(() => {
    setErrorMsg(null);
    if (!embedSrc) return;

    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !iframeRef.current) return;
        playerRef.current = new YT.Player(iframeRef.current, {
          events: {
            onStateChange: (e) => {
              if (e.data === 0) {
                onProgressRef.current?.(100);
                onEndedRef.current?.();
              }
            },
            onError: (e) => {
              setErrorMsg('This video is unavailable, private, or restricted from embedded playback.');
              onErrorRef.current?.(e.data);
            },
          },
        });

        pollTimer = setInterval(() => {
          const p = playerRef.current;
          if (!p?.getCurrentTime || !p?.getDuration) return;
          const dur = p.getDuration();
          const cur = p.getCurrentTime();
          if (dur > 0 && cur >= 0) {
            const pct = Math.min(100, Math.round((cur / dur) * 100));
            onProgressRef.current?.(pct);
          }
        }, 1500);
      })
      .catch(() => {
        // Direct iframe remains visible and playable even if iframe_api is blocked
      });

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      try {
        playerRef.current?.destroy?.();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
    };
  }, [embedSrc]);

  if (!embedSrc) {
    return (
      <div className="note" style={{ padding: 18 }}>
        <b>Playback Unavailable:</b> Missing YouTube video or playlist ID.
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="note" style={{ padding: 18 }}>
        <b>Playback Unavailable:</b> {errorMsg}
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 9',
        borderRadius: 10,
        overflow: 'hidden',
        background: '#050912',
      }}
    >
      <iframe
        id={iframeId}
        ref={iframeRef}
        src={embedSrc}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        style={{ width: '100%', height: '100%', border: 0 }}
      />
    </div>
  );
}
