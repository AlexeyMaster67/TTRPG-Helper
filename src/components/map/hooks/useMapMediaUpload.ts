import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useMapStore, revokeBlobUrlIfUnused } from '../../../store/mapStore';
import { useCombatStore } from '../../../store/combatStore';
import { usePartyStore } from '../../../store/partyStore';
import { importCharacterFromTtrpgh } from '../../../services/ttrpghFormat';
import { parseTtrpghOrJsonFile } from '../../../services/ttrpghArchiveService';
import { useTranslation } from '../../../i18n';

export interface DragDropTarget {
  file: File;
  dropX: number;
  dropY: number;
}

/**
 * Manages map file uploads, drag-and-drop imports, and safe blob URL lifecycle cleanup.
 */
export function useMapMediaUpload(stageRef: React.RefObject<any>) {
  const { t } = useTranslation();
  const setImageUrl = useMapStore((s) => s.setImageUrl);
  const addMapToken = useMapStore((s) => s.addMapToken);
  const addCombatant = useCombatStore((s) => s.addCombatant);

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [dragDropTarget, setDragDropTarget] = useState<DragDropTarget | null>(null);

  // Track any locally created blob URLs not yet committed or pending metadata probe
  const pendingBlobUrlsRef = useRef<Set<string>>(new Set());
  const activeVideoBlobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const pending = pendingBlobUrlsRef.current;
    return () => {
      pending.forEach((url) => revokeBlobUrlIfUnused(url));
      pending.clear();
      if (activeVideoBlobUrlRef.current?.startsWith('blob:')) {
        revokeBlobUrlIfUnused(activeVideoBlobUrlRef.current);
        activeVideoBlobUrlRef.current = null;
      }
    };
  }, []);

  const loadVideoFileAsMap = useCallback(
    (file: File) => {
      const videoUrl = URL.createObjectURL(file);
      pendingBlobUrlsRef.current.add(videoUrl);

      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.src = videoUrl;

      tempVideo.onloadedmetadata = () => {
        const w = tempVideo.videoWidth || 1920;
        const h = tempVideo.videoHeight || 1080;
        pendingBlobUrlsRef.current.delete(videoUrl);
        const prevUrl = activeVideoBlobUrlRef.current;
        activeVideoBlobUrlRef.current = videoUrl;
        setImageUrl(videoUrl, w, h, true);
        if (prevUrl && prevUrl !== videoUrl && prevUrl.startsWith('blob:')) {
          revokeBlobUrlIfUnused(prevUrl);
        }
        tempVideo.onloadedmetadata = null;
        tempVideo.onerror = null;
        tempVideo.removeAttribute('src');
        tempVideo.load();
      };

      tempVideo.onerror = () => {
        pendingBlobUrlsRef.current.delete(videoUrl);
        revokeBlobUrlIfUnused(videoUrl);
        tempVideo.onloadedmetadata = null;
        tempVideo.onerror = null;
        tempVideo.removeAttribute('src');
        tempVideo.load();
      };
    },
    [setImageUrl]
  );

  const handleUseAsMap = useCallback(
    (file: File) => {
      const isVideo =
        file.type.startsWith('video/') ||
        /\.(mp4|webm)$/i.test(file.name);
      if (isVideo) {
        loadVideoFileAsMap(file);
        setDragDropTarget(null);
        return;
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        if (!dataUrl) return;
        const img = new window.Image();
        img.onload = () => {
          const prevUrl = activeVideoBlobUrlRef.current;
          activeVideoBlobUrlRef.current = null;
          setImageUrl(dataUrl, img.naturalWidth || 1920, img.naturalHeight || 1080, false);
          if (prevUrl && prevUrl.startsWith('blob:')) {
            revokeBlobUrlIfUnused(prevUrl);
          }
          setDragDropTarget(null);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [loadVideoFileAsMap, setImageUrl]
  );

  const handleCreateToken = useCallback(
    (file: File, dropX: number, dropY: number) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        if (!dataUrl) return;
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        addCombatant({
          name: baseName,
          nameRu: baseName,
          initiative: 10,
          hp: 25,
          maxHp: 25,
          ac: 14,
          speed: t('map.defaultSpeed'),
          isPlayer: false,
          tokenUrl: dataUrl,
          avatarUrl: dataUrl,
          tokenX: Math.round(dropX),
          tokenY: Math.round(dropY),
        });
        setDragDropTarget(null);
      };
      reader.readAsDataURL(file);
    },
    [addCombatant, t]
  );

  const handleCreateStandaloneToken = useCallback(
    (file: File, dropX: number, dropY: number) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        if (!dataUrl) return;
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        addMapToken({
          id: crypto.randomUUID(),
          name: baseName,
          x: Math.round(dropX),
          y: Math.round(dropY),
          size: 'medium',
          tokenUrl: dataUrl,
          avatarUrl: dataUrl,
          isVisibleToPlayers: true,
        });
        setDragDropTarget(null);
      };
      reader.readAsDataURL(file);
    },
    [addMapToken]
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isDraggingFile) setIsDraggingFile(true);
    },
    [isDraggingFile]
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingFile(false);

      const files = e.dataTransfer.files;
      if (!files || files.length === 0) return;
      const file = files[0];

      const stage = stageRef.current;
      const pointer = stage ? stage.getPointerPosition() : null;
      const dropX = pointer ? (pointer.x - stage.x()) / stage.scaleX() : 100;
      const dropY = pointer ? (pointer.y - stage.y()) / stage.scaleY() : 100;

      const isVideo =
        file.type.startsWith('video/') ||
        /\.(mp4|webm)$/i.test(file.name);
      if (isVideo) {
        loadVideoFileAsMap(file);
        return;
      }

      if (file.name.toLowerCase().endsWith('.ttrpgh')) {
        void parseTtrpghOrJsonFile(file)
          .then((pkg) => {
            if (pkg.packageType !== 'character') return;
            const member = importCharacterFromTtrpgh(JSON.stringify(pkg.payload));
            usePartyStore.getState().addMember(member);

            const combatStore = useCombatStore.getState();
            combatStore.addCombatant({
              id: crypto.randomUUID(),
              name: member.name,
              nameRu: member.name,
              creatureType: member.characterClass,
              initiative: 10 + (member.initBonus || 0),
              hp: member.currentHp ?? member.maxHp,
              maxHp: member.maxHp,
              ac: member.ac,
              speed: member.speed || t('map.defaultSpeed'),
              isPlayer: true,
              tokenUrl: member.avatarUrl,
              avatarUrl: member.avatarUrl,
              color: member.color || '#10B981',
              tokenX: Math.round(dropX),
              tokenY: Math.round(dropY),
            });

            usePartyStore.getState().showToast(
              t('map.importCharacterToast', { name: member.name })
            );
          })
          .catch((err) => {
            console.error('[TacticalBattleMap] Failed to import .ttrpgh:', err);
          });
        return;
      }

      if (file.type.startsWith('image/')) {
        setDragDropTarget({ file, dropX, dropY });
      }
    },
    [stageRef, loadVideoFileAsMap, t]
  );

  return {
    isDraggingFile,
    dragDropTarget,
    setDragDropTarget,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleUseAsMap,
    handleCreateToken,
    handleCreateStandaloneToken,
  };
}
