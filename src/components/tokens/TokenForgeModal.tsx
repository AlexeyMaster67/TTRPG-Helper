import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Upload,
  Download,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Bookmark,
  Check,
  Grid,
  Sparkles,
  Palette,
  Shield,
  Layers,
  Dices,
  Flame,
  Zap,
  Skull,
  FileDown,
  Crop,
  Crown,
} from 'lucide-react';
import {
  TOKEN_FRAMES,
  FACTION_COLORS,
  renderTokenComposite,
} from '../../engine/tokenFrames';
import {
  renderProceduralToken,
  renderHeraldryToken,
} from '../../engine/proceduralTokens';
import {
  useTokenForgeStore,
  SavedForgeToken,
  TokenForgeTab,
} from '../../store/tokenForgeStore';
import { useCombatStore } from '../../store/combatStore';
import { useMapStore } from '../../store/mapStore';
import { usePartyStore } from '../../store/partyStore';
import { useTranslation } from '../../i18n';
import { PartyMember } from '../../types/party';
import { downloadTtrpghFile } from '../../services/ttrpghFormat';
import { Badge, Button, Card, Input, Modal, Tabs } from '../ui';
import { TokenCropTab } from './tabs/TokenCropTab';
import { TokenProceduralTab } from './tabs/TokenProceduralTab';
import { TokenHeraldryTab } from './tabs/TokenHeraldryTab';
import { TokenLibraryTab } from './tabs/TokenLibraryTab';

export interface TokenForgeModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  activeTab?: TokenForgeTab;
  initialImage?: string | null;
  targetCombatantId?: string | null;
  targetTokenId?: string | null;
  onApply?: (dataUrl: string, name?: string) => void;
}

export function TokenForgeModal({
  isOpen: propIsOpen,
  onClose: propOnClose,
  activeTab: propActiveTab,
  initialImage,
  targetCombatantId: propTargetCombatantId,
  targetTokenId: propTargetTokenId,
  onApply,
}: TokenForgeModalProps) {
  const storeIsOpen = useTokenForgeStore((s) => s.isOpen);
  const storeActiveTab = useTokenForgeStore((s) => s.activeTab);
  const storeCloseForge = useTokenForgeStore((s) => s.closeForge);

  const isOpen = propIsOpen !== undefined ? propIsOpen : storeIsOpen;
  const activeTab: TokenForgeTab = propActiveTab !== undefined ? propActiveTab : storeActiveTab;
  const effectiveTab: 'crop' | 'procedural' | 'heraldry' | 'library' =
    activeTab === 'forge' ? 'crop' : activeTab;
  const closeForge = propOnClose || storeCloseForge;

  const { t, language } = useTranslation();
  const isEn = language === 'en';

  const storeTargetCombatantId = useTokenForgeStore((s) => s.targetCombatantId);
  const storeTargetTokenId = useTokenForgeStore((s) => s.targetTokenId);
  const imageSrc = useTokenForgeStore((s) => s.imageSrc);
  const name = useTokenForgeStore((s) => s.name);
  const currentFrame = useTokenForgeStore((s) => s.currentFrame);
  const currentFaction = useTokenForgeStore((s) => s.currentFaction);
  const customColor = useTokenForgeStore((s) => s.customColor);
  const glowIntensity = useTokenForgeStore((s) => s.glowIntensity);
  const showGridOverlay = useTokenForgeStore((s) => s.showGridOverlay);
  const backgroundMode = useTokenForgeStore((s) => s.backgroundMode);
  const zoom = useTokenForgeStore((s) => s.zoom);
  const panX = useTokenForgeStore((s) => s.panX);
  const panY = useTokenForgeStore((s) => s.panY);
  const rotation = useTokenForgeStore((s) => s.rotation);
  const flipH = useTokenForgeStore((s) => s.flipH);
  const savedTokens = useTokenForgeStore((s) => s.savedTokens);

  const paperDollConfig = useTokenForgeStore((s) => s.paperDollConfig);
  const heraldryConfig = useTokenForgeStore((s) => s.heraldryConfig);

  const setActiveTab = useTokenForgeStore((s) => s.setActiveTab);
  const setImageSrc = useTokenForgeStore((s) => s.setImageSrc);
  const setName = useTokenForgeStore((s) => s.setName);
  const setFrame = useTokenForgeStore((s) => s.setFrame);
  const setFaction = useTokenForgeStore((s) => s.setFaction);
  const toggleGridOverlay = useTokenForgeStore((s) => s.toggleGridOverlay);
  const setZoom = useTokenForgeStore((s) => s.setZoom);
  const setPan = useTokenForgeStore((s) => s.setPan);
  const rotateBy = useTokenForgeStore((s) => s.rotateBy);
  const toggleFlipH = useTokenForgeStore((s) => s.toggleFlipH);
  const resetTransform = useTokenForgeStore((s) => s.resetTransform);
  const saveTokenToLibrary = useTokenForgeStore((s) => s.saveTokenToLibrary);
  const deleteTokenFromLibrary = useTokenForgeStore((s) => s.deleteTokenFromLibrary);

  const setPaperDollConfig = useTokenForgeStore((s) => s.setPaperDollConfig);
  const setHeraldryConfig = useTokenForgeStore((s) => s.setHeraldryConfig);
  const randomizePaperDoll = useTokenForgeStore((s) => s.randomizePaperDoll);
  const randomizeHeraldry = useTokenForgeStore((s) => s.randomizeHeraldry);

  const effectiveCombatantId = propTargetCombatantId || storeTargetCombatantId;
  const effectiveTokenId = propTargetTokenId || storeTargetTokenId;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [librarySearch, setLibrarySearch] = useState('');

  useEffect(() => {
    if (initialImage) {
      setImageSrc(initialImage);
    }
  }, [initialImage, setImageSrc]);

  const renderCurrentCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (effectiveTab === 'crop') {
      renderTokenComposite(canvas, {
        size: 512,
        image: loadedImageRef.current,
        frameId: currentFrame,
        faction: currentFaction,
        customColor,
        glowIntensity,
        backgroundMode,
        zoom,
        panX,
        panY,
        rotation,
        flipH,
        showGridOverlay,
      });
    } else if (effectiveTab === 'procedural') {
      renderProceduralToken(canvas, {
        ...paperDollConfig,
        frameId: currentFrame,
        glowIntensity,
      });
    } else if (effectiveTab === 'heraldry') {
      renderHeraldryToken(canvas, {
        ...heraldryConfig,
        frameId: currentFrame,
        glowIntensity,
      });
    }
  }, [
    effectiveTab,
    currentFrame,
    currentFaction,
    customColor,
    glowIntensity,
    backgroundMode,
    zoom,
    panX,
    panY,
    rotation,
    flipH,
    showGridOverlay,
    paperDollConfig,
    heraldryConfig,
  ]);

  useEffect(() => {
    if (effectiveTab !== 'crop') return;
    if (!imageSrc) {
      loadedImageRef.current = null;
      renderCurrentCanvas();
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImageRef.current = img;
      renderCurrentCanvas();
    };
    img.onerror = () => {
      console.warn('[TokenForge] Failed to load image source:', imageSrc);
      loadedImageRef.current = null;
      renderCurrentCanvas();
    };
    img.src = imageSrc;
  }, [imageSrc, effectiveTab, renderCurrentCanvas]);

  useEffect(() => {
    renderCurrentCanvas();
  }, [renderCurrentCanvas]);

  useEffect(() => {
    if (!isOpen || effectiveTab !== 'crop') return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              const res = ev.target?.result as string;
              if (res) {
                setImageSrc(res);
                resetTransform();
              }
            };
            reader.readAsDataURL(file);
            e.preventDefault();
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, effectiveTab, setImageSrc, resetTransform]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const res = ev.target?.result as string;
      if (res) {
        setImageSrc(res);
        resetTransform();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (effectiveTab === 'crop') setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (effectiveTab !== 'crop') return;

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const res = ev.target?.result as string;
          if (res) {
            setImageSrc(res);
            resetTransform();
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (effectiveTab !== 'crop' || !imageSrc) return;
    setIsPanning(true);
    setDragStart({ x: e.clientX - panX, y: e.clientY - panY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isPanning || effectiveTab !== 'crop') return;
    const newPanX = Math.round(e.clientX - dragStart.x);
    const newPanY = Math.round(e.clientY - dragStart.y);
    setPan(newPanX, newPanY);
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (effectiveTab !== 'crop' || !imageSrc) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom(zoom + delta);
  };

  const handleApplyToken = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');

    if (onApply) {
      onApply(dataUrl, name);
      closeForge();
      return;
    }

    if (effectiveCombatantId) {
      useCombatStore.getState().updateCombatant(effectiveCombatantId, {
        tokenUrl: dataUrl,
        avatarUrl: dataUrl,
      });
      usePartyStore.getState().showToast(t('tokenForge.toastAppliedCombatant'));
    }

    if (effectiveTokenId) {
      useMapStore.getState().updateMapToken(effectiveTokenId, {
        avatarUrl: dataUrl,
        tokenUrl: dataUrl,
      });
    }

    closeForge();
  };

  const handleSaveToLibrary = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');
    saveTokenToLibrary({
      name: name || t('tokenForge.defaultTokenName'),
      dataUrl,
      frameId: currentFrame,
      faction: currentFaction,
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `${(name || 'token').replace(/[^a-zA-Zа-яА-Я0-9_-]/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportTtrpgh = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');

    let targetMember: PartyMember | undefined;
    if (effectiveCombatantId) {
      targetMember = usePartyStore.getState().members.find(
        (m) => m.id === effectiveCombatantId || m.name.toLowerCase() === name.toLowerCase()
      );
    }

    if (!targetMember) {
      targetMember = {
        id: crypto.randomUUID(),
        name: name || t('tokenForge.defaultHeroName'),
        characterClass: t('tokenForge.defaultHeroClass'),
        level: 1,
        species: t('tokenForge.defaultHeroSpecies'),
        ac: 14,
        maxHp: 25,
        currentHp: 25,
        initBonus: 1,
        speed: t('tokenForge.defaultSpeed'),
        color: currentFaction !== 'none' ? FACTION_COLORS[currentFaction]?.hex : '#10B981',
        avatarUrl: dataUrl,
      };
    }

    downloadTtrpghFile(targetMember, dataUrl, currentFrame);
    setExportNotice(t('tokenForge.exportSuccess', { name: targetMember.name }));
    setTimeout(() => setExportNotice(null), 3500);
  };

  const handleSelectSavedToken = (item: SavedForgeToken) => {
    setImageSrc(item.dataUrl);
    setName(item.name);
    setFrame(item.frameId);
    setFaction(item.faction);
    setActiveTab('crop');
  };

  const renderFrameIcon = (icon: string) => {
    switch (icon) {
      case 'sparkles':
        return <Sparkles className="h-5 w-5 text-accent" />;
      case 'stone':
        return <Layers className="h-5 w-5 text-secondary" />;
      case 'flame':
        return <Flame className="h-5 w-5 text-semantic-damage" />;
      case 'rose':
        return <Sparkles className="h-5 w-5 text-semantic-magic" />;
      case 'skull':
        return <Skull className="h-5 w-5 text-semantic-magic" />;
      case 'zap':
        return <Zap className="h-5 w-5 text-semantic-info" />;
      case 'shield':
        return <Shield className="h-5 w-5 text-secondary" />;
      case 'circle':
        return <Palette className="h-5 w-5 text-muted" />;
      default:
        return <Sparkles className="h-5 w-5 text-accent" />;
    }
  };

  const tabItems = [
    {
      id: 'crop' as const,
      label: t('tokenForge.tabCrop'),
      icon: <Crop className="h-3.5 w-3.5" />,
      title: t('tokenForge.tabCropTooltip'),
    },
    {
      id: 'procedural' as const,
      label: t('tokenForge.tabProcedural'),
      icon: <Layers className="h-3.5 w-3.5" />,
      title: t('tokenForge.tabProceduralTooltip'),
    },
    {
      id: 'heraldry' as const,
      label: t('tokenForge.tabHeraldry'),
      icon: <Crown className="h-3.5 w-3.5" />,
      title: t('tokenForge.tabHeraldryTooltip'),
    },
    {
      id: 'library' as const,
      label: t('tokenForge.tabLibrary'),
      icon: <Bookmark className="h-3.5 w-3.5" />,
      badge: savedTokens.length > 0 ? savedTokens.length : undefined,
      title: t('tokenForge.tabLibraryTooltip'),
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeForge}
      size="xl"
      title={t('tokenForge.title')}
      subtitle={t('tokenForge.subtitle')}
      icon={<Sparkles className="h-5 w-5 text-accent" />}
      headerActions={
        <Badge variant="accent" size="sm" className="font-mono tabular-nums">
          {t('tokenForge.hdBadge')}
        </Badge>
      }
      bodyClassName="p-0 flex flex-col overflow-hidden"
      className="select-none"
    >
      <div className="px-4 sm:px-5 pt-2 bg-surface border-b border-hairline shrink-0">
        <Tabs
          variant="underline"
          size="sm"
          items={tabItems}
          activeId={effectiveTab}
          onChange={(tab) => setActiveTab(tab)}
        />
      </div>

      {exportNotice && (
        <div className="bg-semantic-heal-bg border-b border-semantic-heal-border px-4 py-2 flex items-center gap-2 text-xs text-semantic-heal shrink-0">
          <Check className="h-4 w-4 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      {effectiveTab !== 'library' ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: 512x512 Canvas Preview + Viewport Controls */}
          <div className="lg:col-span-5 flex flex-col items-center gap-3.5">
            <div
              className={`relative w-full max-w-[380px] aspect-square rounded-2xl border flex items-center justify-center overflow-hidden transition-colors ${
                isDraggingOver
                  ? 'border-border-accent bg-active'
                  : 'border-border-strong bg-canvas'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, rgba(255,255,255,0.04) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.04) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.04) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.04) 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              />

              <canvas
                ref={canvasRef}
                width={512}
                height={512}
                className={`w-full h-full object-contain z-10 ${
                  effectiveTab === 'crop'
                    ? 'cursor-grab active:cursor-grabbing'
                    : 'cursor-default'
                }`}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onWheel={handleWheel}
                title={
                  effectiveTab === 'crop'
                    ? t('tokenForge.canvasHintCrop')
                    : t('tokenForge.canvasHintRender')
                }
              />

              {effectiveTab === 'crop' && !imageSrc && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-canvas/85 backdrop-blur-sm cursor-pointer hover:bg-canvas/75 transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-elevated border border-border-accent flex items-center justify-center text-accent mb-3">
                    <Upload className="h-6 w-6" />
                  </div>
                  <p className="text-xs font-semibold text-primary">
                    {t('tokenForge.dropPrompt')}
                  </p>
                  <p className="text-[11px] text-muted mt-1">
                    {t('tokenForge.dropFormats')}
                  </p>
                </div>
              )}
            </div>

            {effectiveTab === 'crop' && (
              <Card variant="subtle" className="flex items-center gap-1 p-1.5 border-hairline">
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => setZoom(zoom - 0.1)}
                  title={t('tokenForge.zoomOut')}
                  aria-label={t('tokenForge.zoomOut')}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="font-mono text-[11px] px-1.5 text-accent tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => setZoom(zoom + 0.1)}
                  title={t('tokenForge.zoomIn')}
                  aria-label={t('tokenForge.zoomIn')}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <div className="h-4 w-px bg-border-strong mx-1" />
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => rotateBy(-90)}
                  title={t('tokenForge.rotateLeft')}
                  aria-label={t('tokenForge.rotateLeft')}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => rotateBy(90)}
                  title={t('tokenForge.rotateRight')}
                  aria-label={t('tokenForge.rotateRight')}
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
                <Button
                  variant="icon"
                  size="sm"
                  onClick={toggleFlipH}
                  active={flipH}
                  title={t('tokenForge.flipH')}
                  aria-label={t('tokenForge.flipH')}
                >
                  <FlipHorizontal className="h-4 w-4" />
                </Button>
                <Button
                  variant="icon"
                  size="sm"
                  onClick={resetTransform}
                  title={t('tokenForge.resetTooltip')}
                  aria-label={t('tokenForge.resetTooltip')}
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <div className="h-4 w-px bg-border-strong mx-1" />
                <Button
                  variant="icon"
                  size="sm"
                  onClick={toggleGridOverlay}
                  active={showGridOverlay}
                  title={t('tokenForge.gridTooltip')}
                  aria-label={t('tokenForge.gridTooltip')}
                >
                  <Grid className="h-4 w-4" />
                </Button>
              </Card>
            )}

            {(effectiveTab === 'procedural' || effectiveTab === 'heraldry') && (
              <Button
                variant="secondary"
                size="sm"
                onClick={effectiveTab === 'procedural' ? randomizePaperDoll : randomizeHeraldry}
                title={t('tokenForge.randomTokenTooltip')}
                icon={<Dices className="h-4 w-4 text-accent" />}
                className="border-border-accent"
              >
                {t('tokenForge.randomToken')}
              </Button>
            )}
          </div>

          {/* Right Column: Settings & Frame Controls */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <Card variant="subtle" className="p-3 border-hairline space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
                {t('tokenForge.creatureNameLabel')}
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('tokenForge.creatureNamePlaceholder')}
              />
            </Card>

            {effectiveTab === 'crop' && (
              <TokenCropTab
                currentFaction={currentFaction}
                onSelectFaction={setFaction}
                onTriggerUpload={() => fileInputRef.current?.click()}
              />
            )}

            {effectiveTab === 'procedural' && (
              <TokenProceduralTab
                paperDollConfig={paperDollConfig}
                onUpdateConfig={setPaperDollConfig}
              />
            )}

            {effectiveTab === 'heraldry' && (
              <TokenHeraldryTab
                heraldryConfig={heraldryConfig}
                tokenName={name}
                onUpdateConfig={setHeraldryConfig}
                onUpdateName={setName}
              />
            )}

            {/* Common 8-Frame Selector */}
            <Card variant="subtle" className="p-3 space-y-2 border-hairline">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
                {t('tokenForge.frameStylesLabel')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TOKEN_FRAMES.map((f) => {
                  const isSelected = currentFrame === f.id;
                  return (
                    <Button
                      key={f.id}
                      variant={isSelected ? 'secondary' : 'ghost'}
                      size="sm"
                      active={isSelected}
                      onClick={() => setFrame(f.id)}
                      title={isEn ? f.descriptionEn || f.description : f.description}
                      className={`h-auto flex-col items-center justify-center p-2.5 text-center relative ${
                        isSelected
                          ? 'border-border-accent bg-active text-primary'
                          : 'border border-hairline bg-elevated text-secondary hover:text-primary'
                      }`}
                    >
                      <div className="mb-1">{renderFrameIcon(f.icon)}</div>
                      <span className="text-[11px] font-semibold leading-tight whitespace-normal">
                        {isEn ? f.nameEn || f.name : f.name}
                      </span>
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent" />
                      )}
                    </Button>
                  );
                })}
              </div>
            </Card>

            {/* Bottom Actions */}
            <div className="mt-auto pt-2 flex flex-col gap-2">
              {(effectiveCombatantId || effectiveTokenId || onApply) && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleApplyToken}
                  icon={<Sparkles className="h-4 w-4" />}
                  className="w-full justify-center"
                >
                  {effectiveCombatantId
                    ? t('tokenForge.applyToCombatant')
                    : effectiveTokenId
                    ? t('tokenForge.applyToMapToken')
                    : t('tokenForge.applyToken')}
                </Button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleExportTtrpgh}
                  title={t('tokenForge.exportTtrpghTooltip')}
                  icon={<FileDown className="h-3.5 w-3.5 text-accent" />}
                  className="justify-center"
                >
                  {t('tokenForge.exportTtrpgh')}
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDownloadPng}
                  title={t('tokenForge.exportPngTooltip')}
                  icon={<Download className="h-3.5 w-3.5 text-accent" />}
                  className="justify-center"
                >
                  {t('tokenForge.exportPng')}
                </Button>

                <Button
                  variant={saveSuccess ? 'success' : 'secondary'}
                  size="sm"
                  onClick={handleSaveToLibrary}
                  icon={
                    saveSuccess ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5 text-accent" />
                    )
                  }
                  className="justify-center"
                >
                  {saveSuccess ? t('tokenForge.saved') : t('tokenForge.toLibrary')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <TokenLibraryTab
          savedTokens={savedTokens}
          librarySearch={librarySearch}
          onChangeSearch={setLibrarySearch}
          onGoToForge={() => setActiveTab('crop')}
          onSelectToken={handleSelectSavedToken}
          onDeleteToken={deleteTokenFromLibrary}
        />
      )}
    </Modal>
  );
}
