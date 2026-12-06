import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Edit2,
  Film,
  Folder,
  Map,
  MoreVertical,
  Plus,
  Save,
  Trash2,
  Video,
  Wand2,
} from 'lucide-react';
import { useSceneStore, VttScene } from '../../store/sceneStore';
import { useMapStore } from '../../store/mapStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useTranslation } from '../../i18n';
import { localizeSceneName } from '../../utils/textUtils';
import { Badge, Button, Card, Input, Modal, Popover, Switch, Tooltip } from '../ui';

export function SceneDirectorBar() {
  const { t } = useTranslation();
  const language = useSettingsStore((s) => s.language);
  const lang = language === 'en' ? 'en' : 'ru';

  const {
    scenes,
    activeSceneId,
    createScene,
    updateScene,
    deleteScene,
    duplicateScene,
    switchScene,
    syncCurrentMapToActiveScene,
  } = useSceneStore();

  const [isSavedFeedback, setIsSavedFeedback] = useState(false);
  const [activeFolderFilter, setActiveFolderFilter] = useState<string>('ALL');
  const [activeMenuSceneId, setActiveMenuSceneId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);

  // Create Scene Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newSceneName, setNewSceneName] = useState('');
  const [newSceneFolder, setNewSceneFolder] = useState('');
  const [newSceneImageUrl, setNewSceneImageUrl] = useState('');
  const [newSceneIsVideo, setNewSceneIsVideo] = useState(false);

  // Rename Scene Modal
  const [renameSceneTarget, setRenameSceneTarget] = useState<VttScene | null>(null);
  const [renameText, setRenameText] = useState('');
  const [renameFolder, setRenameFolder] = useState('');

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeMenuSceneId) return;
    const handleOutsideClick = () => {
      setActiveMenuSceneId(null);
      setMenuPosition(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenuSceneId(null);
        setMenuPosition(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('click', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [activeMenuSceneId]);

  const handleSync = () => {
    syncCurrentMapToActiveScene();
    setIsSavedFeedback(true);
    setTimeout(() => {
      setIsSavedFeedback(false);
    }, 2000);
  };

  const handleOpenCreateModal = () => {
    setNewSceneName(t('map.sceneNamePattern', { number: scenes.length + 1 }));
    setNewSceneFolder(activeFolderFilter !== 'ALL' ? activeFolderFilter : '');
    setNewSceneImageUrl('');
    setNewSceneIsVideo(false);
    setIsCreateModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = createScene(
      newSceneName.trim() || undefined,
      newSceneImageUrl.trim() || undefined,
      newSceneIsVideo
    );
    if (newSceneFolder.trim()) {
      updateScene(id, { folder: newSceneFolder.trim() });
    }
    setIsCreateModalOpen(false);
    switchScene(id);
  };

  const handleOpenRename = (scene: VttScene) => {
    setRenameSceneTarget(scene);
    setRenameText(localizeSceneName(scene.name, lang));
    setRenameFolder(scene.folder || '');
    setActiveMenuSceneId(null);
    setMenuPosition(null);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (renameSceneTarget && renameText.trim()) {
      updateScene(renameSceneTarget.id, {
        name: renameText.trim(),
        folder: renameFolder.trim() || undefined,
      });
    }
    setRenameSceneTarget(null);
  };

  const handleMenuClick = (e: React.MouseEvent, sceneId: string) => {
    e.stopPropagation();
    if (activeMenuSceneId === sceneId) {
      setActiveMenuSceneId(null);
      setMenuPosition(null);
    } else {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setMenuPosition({ x: rect.left, y: rect.bottom + 4 });
      setActiveMenuSceneId(sceneId);
    }
  };

  const activeScene = scenes.find((s) => s.id === activeSceneId) || scenes[0] || null;
  const menuTargetScene = activeMenuSceneId
    ? scenes.find((s) => s.id === activeMenuSceneId) || null
    : null;

  const availableFolders = Array.from(
    new Set(scenes.map((s) => s.folder?.trim()).filter((f): f is string => Boolean(f)))
  );
  const filteredScenes =
    activeFolderFilter === 'ALL'
      ? scenes
      : scenes.filter((s) => (s.folder?.trim() || '') === activeFolderFilter);

  return (
    <>
      <Card
        variant="elevated"
        className="h-10 px-2.5 flex items-center justify-between gap-2 overflow-hidden flex-shrink-0 z-[var(--z-toolbar,30)] select-none"
      >
        {/* Left: Brand badge & Folder Filter */}
        <div className="flex items-center gap-1.5 flex-shrink-0 pr-2 border-r border-hairline">
          <Film className="h-3.5 w-3.5 text-accent" />
          <span className="text-[11px] font-heading font-semibold uppercase tracking-wider text-primary hidden sm:inline">
            {t('map.sceneDirector')}
          </span>
          <Badge variant="neutral" value={filteredScenes.length} />
          {availableFolders.length > 0 && (
            <div className="flex items-center gap-1 ml-1">
              <Folder className="h-3 w-3 text-muted" />
              <select
                value={activeFolderFilter}
                onChange={(e) => setActiveFolderFilter(e.target.value)}
                aria-label={t('map.sceneFolderFilter')}
                className="h-6 text-[11px] bg-canvas border border-hairline rounded px-1.5 text-secondary focus:outline-none focus:border-accent"
              >
                <option value="ALL">{t('map.sceneFolderAll')}</option>
                {availableFolders.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Center: Scrollable scene tabs */}
        <div
          ref={scrollContainerRef}
          className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar py-1"
        >
          {filteredScenes.map((scene) => {
            const isActive = scene.id === activeSceneId;
            const localizedName = localizeSceneName(scene.name, lang);
            return (
              <div
                key={scene.id}
                className={`group h-7 pl-1.5 pr-1 rounded-md flex items-center gap-1 flex-shrink-0 border transition-colors ${
                  isActive
                    ? 'bg-accent-subtle text-accent border-border-accent'
                    : 'bg-surface text-secondary border-hairline hover:bg-hover hover:text-primary'
                }`}
              >
                <Tooltip content={t('map.sceneSwitchHint', { name: localizedName })}>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="h-6 min-h-6 px-1 gap-1.5 bg-transparent hover:bg-transparent border-transparent text-inherit"
                    onClick={() => switchScene(scene.id)}
                  >
                    <span className="w-4 h-4 rounded-xs overflow-hidden bg-canvas flex items-center justify-center flex-shrink-0 border border-hairline">
                      {scene.imageUrl ? (
                        <img src={scene.imageUrl} alt="" className="w-full h-full object-cover" />
                      ) : scene.isVideoMap ? (
                        <Video className="h-2.5 w-2.5 text-semantic-save" />
                      ) : (
                        <Map className="h-2.5 w-2.5 text-muted" />
                      )}
                    </span>
                    <span className="truncate max-w-[120px] sm:max-w-[160px] text-xs font-medium">
                      {localizedName}
                    </span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.sceneOptions')}>
                  <Button
                    variant="icon"
                    size="xs"
                    className="w-5 h-5 min-w-5 min-h-5 p-0"
                    aria-label={t('map.sceneOptions')}
                    onClick={(e) => handleMenuClick(e, scene.id)}
                  >
                    <MoreVertical className="h-3 w-3" />
                  </Button>
                </Tooltip>
              </div>
            );
          })}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 flex-shrink-0 pl-2 border-l border-hairline">
          {activeScene && (
            <Popover
              align="right"
              placement="bottom"
              panelClassName="w-44 p-1.5 space-y-0.5"
              trigger={
                <Tooltip content={t('map.sceneOptions')}>
                  <Button
                    variant="icon"
                    size="xs"
                    aria-label={t('map.sceneOptions')}
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </Button>
                </Tooltip>
              }
            >
              {(close) => (
                <>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="w-full justify-start"
                    icon={<Edit2 className="h-3.5 w-3.5 text-semantic-save" />}
                    onClick={() => {
                      close();
                      handleOpenRename(activeScene);
                    }}
                  >
                    {t('map.renameScene')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="w-full justify-start"
                    icon={<Copy className="h-3.5 w-3.5 text-accent" />}
                    onClick={() => {
                      duplicateScene(activeScene.id);
                      close();
                    }}
                  >
                    {t('map.duplicateScene')}
                  </Button>
                  <div className="h-px bg-hairline my-1" />
                  <Button
                    variant="danger"
                    size="xs"
                    className="w-full justify-start"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      deleteScene(activeScene.id);
                      close();
                    }}
                  >
                    {t('map.deleteScene')}
                  </Button>
                </>
              )}
            </Popover>
          )}

          <Tooltip content={t('map.proceduralGenerator')}>
            <Button
              variant="secondary"
              size="xs"
              icon={<Wand2 className="h-3 w-3 text-accent" />}
              onClick={() => useMapStore.getState().openProceduralModal()}
            >
              <span className="hidden md:inline">{t('map.generator')}</span>
            </Button>
          </Tooltip>

          <Tooltip content={t('map.createScene')}>
            <Button
              variant="secondary"
              size="xs"
              icon={<Plus className="h-3 w-3 text-accent" />}
              onClick={handleOpenCreateModal}
            >
              <span className="hidden sm:inline">{t('map.addScene')}</span>
            </Button>
          </Tooltip>

          <Tooltip content={t('map.sync')}>
            <Button
              variant={isSavedFeedback ? 'success' : 'secondary'}
              size="xs"
              icon={
                isSavedFeedback ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Save className="h-3 w-3 text-muted" />
                )
              }
              onClick={handleSync}
            >
              <span className="hidden sm:inline">
                {isSavedFeedback ? t('map.saved') : t('map.sync')}
              </span>
            </Button>
          </Tooltip>
        </div>
      </Card>

      {/* Portal Dropdown Menu for individual Scene Tabs */}
      {typeof document !== 'undefined' &&
        menuTargetScene &&
        menuPosition &&
        createPortal(
          <Card
            variant="elevated"
            className="fixed z-[var(--z-popover,40)] w-44 p-1.5 text-xs space-y-0.5"
            style={{ left: menuPosition.x, top: menuPosition.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="ghost"
              size="xs"
              className="w-full justify-start"
              icon={<Edit2 className="h-3.5 w-3.5 text-semantic-save" />}
              onClick={() => handleOpenRename(menuTargetScene)}
            >
              {t('map.renameScene')}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              className="w-full justify-start"
              icon={<Copy className="h-3.5 w-3.5 text-accent" />}
              onClick={() => {
                duplicateScene(menuTargetScene.id);
                setActiveMenuSceneId(null);
                setMenuPosition(null);
              }}
            >
              {t('map.duplicateScene')}
            </Button>
            <div className="h-px bg-hairline my-1" />
            <Button
              variant="danger"
              size="xs"
              className="w-full justify-start"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => {
                deleteScene(menuTargetScene.id);
                setActiveMenuSceneId(null);
                setMenuPosition(null);
              }}
            >
              {t('map.deleteScene')}
            </Button>
          </Card>,
          document.body
        )}

      {/* Modal: Create Scene */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        size="sm"
        title={t('map.newScene')}
        icon={<Film className="h-4 w-4" />}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setIsCreateModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form="create-scene-form" variant="primary" size="sm">
              {t('map.createScene')}
            </Button>
          </>
        }
      >
        <form id="create-scene-form" onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-secondary font-medium mb-1">{t('map.sceneName')}</label>
            <Input
              type="text"
              value={newSceneName}
              onChange={(e) => setNewSceneName(e.target.value)}
              placeholder={t('map.sceneNamePlaceholder')}
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-secondary font-medium mb-1">{t('map.sceneFolderLabel')}</label>
            <Input
              type="text"
              value={newSceneFolder}
              onChange={(e) => setNewSceneFolder(e.target.value)}
              placeholder={t('map.sceneFolderPlaceholder')}
              list="scene-folder-suggestions"
            />
            <datalist id="scene-folder-suggestions">
              <option value="Tavern" />
              <option value="Dungeons" />
              <option value="Wilderness" />
              <option value="Town" />
            </datalist>
          </div>

          <div>
            <label className="block text-secondary font-medium mb-1">
              {t('map.sceneMediaUrl')}
            </label>
            <Input
              type="text"
              value={newSceneImageUrl}
              onChange={(e) => setNewSceneImageUrl(e.target.value)}
              placeholder="https://... or data:image/..."
              className="font-mono"
            />
            <p className="text-[11px] text-muted mt-1">{t('map.sceneMediaUrlHint')}</p>
          </div>

          <div className="pt-1">
            <Switch
              size="sm"
              checked={newSceneIsVideo}
              onChange={setNewSceneIsVideo}
              label={t('map.liveVideoMap')}
            />
          </div>

          <Card variant="subtle" className="p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wand2 className="h-4 w-4 text-accent flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-primary truncate">
                  {t('map.proceduralGenerator')}
                </p>
                <p className="text-[11px] text-muted truncate">{t('map.proceduralDesc')}</p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => {
                setIsCreateModalOpen(false);
                useMapStore.getState().openProceduralModal();
              }}
            >
              {t('map.open')}
            </Button>
          </Card>
        </form>
      </Modal>

      {/* Modal: Rename Scene */}
      <Modal
        isOpen={Boolean(renameSceneTarget)}
        onClose={() => setRenameSceneTarget(null)}
        size="sm"
        title={t('map.renameScene')}
        icon={<Edit2 className="h-4 w-4" />}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setRenameSceneTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form="rename-scene-form" variant="primary" size="sm">
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form id="rename-scene-form" onSubmit={handleRenameSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-secondary font-medium mb-1">{t('map.newName')}</label>
            <Input
              type="text"
              value={renameText}
              onChange={(e) => setRenameText(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-secondary font-medium mb-1">{t('map.sceneFolderLabel')}</label>
            <Input
              type="text"
              value={renameFolder}
              onChange={(e) => setRenameFolder(e.target.value)}
              placeholder={t('map.sceneFolderPlaceholder')}
              list="scene-folder-suggestions"
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
