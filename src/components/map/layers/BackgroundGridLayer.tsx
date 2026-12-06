import { useEffect, useMemo, useRef } from 'react';
import Konva from 'konva';
import {
  Layer,
  Image as KonvaImage,
  Rect as KonvaRect,
  Line as KonvaLine,
} from 'react-konva';
import { GridType, MapBackgroundTexture } from '../../../types/map';
import { getHexPoints } from '../../../utils/mapGeometry';

interface BackgroundGridLayerProps {
  containerSize: { width: number; height: number };
  imageWidth: number;
  imageHeight: number;
  imageUrl: string | null;
  bgImage: HTMLImageElement | null;
  textureImage: HTMLImageElement | null;
  backgroundTexture?: MapBackgroundTexture;
  isVideoMap: boolean;
  videoElement: HTMLVideoElement | null;
  videoLoaded: boolean;
  isWhiteBackground: boolean;
  isGridVisible: boolean;
  gridCellSize: number;
  gridType: GridType;
}

/**
 * Renders the video background on an isolated Konva Layer (60fps animation ticker)
 * and keeps static textures, static map images, and grid lines on a separate static Layer
 * so grid geometry is never redrawn 60fps during video playback.
 */
export function BackgroundGridLayer({
  containerSize,
  imageWidth,
  imageHeight,
  imageUrl,
  bgImage,
  textureImage,
  backgroundTexture,
  isVideoMap,
  videoElement,
  videoLoaded,
  isWhiteBackground,
  isGridVisible,
  gridCellSize,
  gridType,
}: BackgroundGridLayerProps) {
  const videoLayerRef = useRef<Konva.Layer | null>(null);

  // Isolated 60fps animation ticker strictly on the video layer
  useEffect(() => {
    if (!videoLoaded || !videoElement || !videoLayerRef.current) return;
    const layer = videoLayerRef.current;
    const anim = new Konva.Animation(() => {
      // Video frame refresh isolated to videoLayerRef only
    }, layer);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [videoLoaded, videoElement]);

  const gridLines = useMemo(() => {
    if (!isGridVisible) return [];
    const lines = [];
    const width = Math.max(containerSize.width * 2, imageWidth || 1600);
    const height = Math.max(containerSize.height * 2, imageHeight || 1200);
    const size = gridCellSize > 0 ? gridCellSize : 50;
    const isTexturedOrImage = Boolean(imageUrl) || (backgroundTexture && backgroundTexture !== 'none');
    const strokeColor = isWhiteBackground
      ? 'rgba(51, 65, 85, 0.25)'
      : isTexturedOrImage
      ? 'rgba(255, 255, 255, 0.16)'
      : 'rgba(229, 184, 75, 0.16)';
    const strokeW = 0.9;

    if (gridType === 'hex-pointy') {
      const R = size / 1.732;
      const W = size;
      const vertSpacing = 1.5 * R;
      const maxRows = Math.ceil(height / vertSpacing) + 1;
      const maxCols = Math.ceil(width / W) + 1;

      for (let r = 0; r <= maxRows; r++) {
        const colOffset = r % 2 !== 0 ? W / 2 : 0;
        for (let c = 0; c <= maxCols; c++) {
          const cx = c * W + colOffset;
          const cy = r * vertSpacing;
          const pts = getHexPoints(cx, cy, R, true);
          lines.push(
            <KonvaLine
              key={`hex-p-${r}-${c}`}
              points={pts}
              closed={true}
              stroke={strokeColor}
              strokeWidth={strokeW}
              listening={false}
              perfectDrawEnabled={false}
            />
          );
        }
      }
    } else if (gridType === 'hex-flat') {
      const R = size / 1.732;
      const H = size;
      const horizSpacing = 1.5 * R;
      const maxCols = Math.ceil(width / horizSpacing) + 1;
      const maxRows = Math.ceil(height / H) + 1;

      for (let c = 0; c <= maxCols; c++) {
        const rowOffset = c % 2 !== 0 ? H / 2 : 0;
        for (let r = 0; r <= maxRows; r++) {
          const cx = c * horizSpacing;
          const cy = r * H + rowOffset;
          const pts = getHexPoints(cx, cy, R, false);
          lines.push(
            <KonvaLine
              key={`hex-f-${c}-${r}`}
              points={pts}
              closed={true}
              stroke={strokeColor}
              strokeWidth={strokeW}
              listening={false}
              perfectDrawEnabled={false}
            />
          );
        }
      }
    } else {
      for (let x = 0; x <= width; x += size) {
        lines.push(
          <KonvaLine
            key={`v-${x}`}
            points={[x, 0, x, height]}
            stroke={strokeColor}
            strokeWidth={strokeW}
            listening={false}
            perfectDrawEnabled={false}
          />
        );
      }
      for (let y = 0; y <= height; y += size) {
        lines.push(
          <KonvaLine
            key={`h-${y}`}
            points={[0, y, width, y]}
            stroke={strokeColor}
            strokeWidth={strokeW}
            listening={false}
            perfectDrawEnabled={false}
          />
        );
      }
    }

    return lines;
  }, [
    isGridVisible,
    containerSize,
    imageWidth,
    imageHeight,
    gridCellSize,
    isWhiteBackground,
    gridType,
    backgroundTexture,
    imageUrl,
  ]);

  const hasActiveVideo = isVideoMap && Boolean(videoElement);

  return (
    <>
      {/* Isolated Video Layer (60fps redraws stay strictly here) */}
      {hasActiveVideo && (
        <Layer ref={videoLayerRef} listening={false}>
          <KonvaImage
            image={videoElement!}
            width={imageWidth || 1920}
            height={imageHeight || 1080}
            listening={false}
          />
        </Layer>
      )}

      {/* Static Background & Tactical Grid Layer (never redrawn on video frame ticks) */}
      <Layer listening={false}>
        {backgroundTexture && backgroundTexture !== 'none' && textureImage && (
          <KonvaRect
            x={0}
            y={0}
            width={Math.max(imageWidth || 0, containerSize.width * 3, 4000)}
            height={Math.max(imageHeight || 0, containerSize.height * 3, 3000)}
            fillPatternImage={textureImage}
            fillPatternRepeat="repeat"
            fillPatternScale={
              backgroundTexture === 'water'
                ? { x: 0.9, y: 0.9 }
                : backgroundTexture === 'wood'
                ? { x: 0.5, y: 0.5 }
                : { x: 0.65, y: 0.65 }
            }
            listening={false}
          />
        )}

        {!hasActiveVideo && bgImage ? (
          <KonvaImage
            image={bgImage}
            width={imageWidth}
            height={imageHeight}
            listening={false}
          />
        ) : !hasActiveVideo && (!textureImage || backgroundTexture === 'none') ? (
          <KonvaRect
            x={0}
            y={0}
            width={Math.max(containerSize.width * 2, 2000)}
            height={Math.max(containerSize.height * 2, 1600)}
            fill={isWhiteBackground ? '#FFFFFF' : '#0b0d11'}
            listening={false}
          />
        ) : null}

        {gridLines}
      </Layer>
    </>
  );
}
