import { useState, useEffect } from 'react';
import { MapBackgroundTexture } from '../../../types/map';

const imageCache = new Map<string, HTMLImageElement>();

/**
 * Loads and caches an HTMLImageElement for KonvaImage nodes.
 */
export function useKonvaImage(url: string | null): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(() => {
    if (url && imageCache.has(url)) {
      const cached = imageCache.get(url)!;
      if (cached.naturalWidth > 0 && cached.naturalHeight > 0) {
        return cached;
      }
    }
    return null;
  });

  useEffect(() => {
    if (!url) {
      setImage(null);
      return;
    }
    if (imageCache.has(url)) {
      const cached = imageCache.get(url)!;
      if (cached.naturalWidth > 0 && cached.naturalHeight > 0) {
        setImage(cached);
        return;
      }
    }
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        imageCache.set(url, img);
        if (!cancelled) setImage(img);
      } else if (!cancelled) {
        setImage(null);
      }
    };
    img.onerror = () => {
      if (!cancelled) setImage(null);
    };
    return () => {
      cancelled = true;
    };
  }, [url]);

  return image;
}

/**
 * Loads the background map image and stock surface texture image cleanly.
 */
export function useBackgroundMedia(
  imageUrl: string | null,
  isVideoMap: boolean,
  backgroundTexture?: MapBackgroundTexture
) {
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [textureImage, setTextureImage] = useState<HTMLImageElement | null>(null);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);

  const isVideoUrl = Boolean(
    isVideoMap ||
      (imageUrl &&
        (imageUrl.endsWith('.mp4') ||
          imageUrl.endsWith('.webm') ||
          imageUrl.startsWith('data:video/') ||
          (isVideoMap && imageUrl.startsWith('blob:'))))
  );

  // Static map image loader
  useEffect(() => {
    if (!imageUrl || isVideoUrl) {
      setBgImage(null);
      return;
    }
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'Anonymous';
    img.src = imageUrl;
    img.onload = () => {
      if (!cancelled) setBgImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setBgImage(null);
    };
    return () => {
      cancelled = true;
    };
  }, [imageUrl, isVideoUrl]);

  // Stock surface texture loader
  useEffect(() => {
    if (!backgroundTexture || backgroundTexture === 'none') {
      setTextureImage(null);
      return;
    }
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'Anonymous';
    img.src = `/textures/${backgroundTexture}.jpg`;
    img.onload = () => {
      if (!cancelled) setTextureImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setTextureImage(null);
    };
    return () => {
      cancelled = true;
    };
  }, [backgroundTexture]);

  // Video map loader with clean media release on unmount/source change
  useEffect(() => {
    if (!isVideoUrl || !imageUrl) {
      setVideoElement(null);
      setVideoLoaded(false);
      return;
    }

    let cancelled = false;
    const video = document.createElement('video');
    video.src = imageUrl;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.crossOrigin = 'anonymous';
    video.onloadedmetadata = () => {
      if (cancelled) return;
      setVideoElement(video);
      setVideoLoaded(true);
      video.play().catch(() => {});
    };
    video.onerror = () => {
      if (!cancelled) {
        setVideoElement(null);
        setVideoLoaded(false);
      }
    };

    return () => {
      cancelled = true;
      video.pause();
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      setVideoElement(null);
      setVideoLoaded(false);
    };
  }, [isVideoUrl, imageUrl]);

  return { bgImage, textureImage, videoElement, videoLoaded, isVideoUrl };
}
