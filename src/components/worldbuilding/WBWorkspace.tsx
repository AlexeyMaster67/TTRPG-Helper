import React, { useEffect, useState } from 'react';
import {
  FileText,
  Network,
  Map as MapIcon,
  Columns,
  Eye,
  Edit3,
  Sparkles,
  Send,
  PanelLeftClose,
  PanelLeft,
  PanelRightClose,
  PanelRight,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useWBStore } from '../../store/wbStore';
import { WBFileTree } from './WBFileTree';
import { WBEditor } from './WBEditor';
import { WBPreview } from './WBPreview';
import { WBInfobox } from './WBInfobox';
import { WBGraphView } from './WBGraphView';
import { WBMapPinboard } from './WBMapPinboard';
import { WBTemplateModal } from './WBTemplateModal';
import { wbBroadcastBridge } from '../../services/wbBroadcastBridge';
import {
  STARTER_CAMPAIGN_FILES,
  STARTER_CAMPAIGN_FILES_EN,
} from '../../services/wbStorageService';
import { usePartyStore } from '../../store/partyStore';
import { Button, EmptyState, Tabs } from '../ui';

export const WBWorkspace: React.FC = () => {
  const { t, language } = useTranslation();
  const initVault = useWBStore((s) => s.initVault);
  const vaultPath = useWBStore((s) => s.vaultPath);
  const viewMode = useWBStore((s) => s.viewMode);
  const setViewMode = useWBStore((s) => s.setViewMode);
  const editorMode = useWBStore((s) => s.editorMode);
  const setEditorMode = useWBStore((s) => s.setEditorMode);
  const activeNoteId = useWBStore((s) => s.activeNoteId);
  const notes = useWBStore((s) => s.notes);

  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const isZenMode = !showLeftSidebar && !showRightSidebar;

  const toggleZenMode = () => {
    if (isZenMode) {
      setShowLeftSidebar(true);
      setShowRightSidebar(true);
    } else {
      setShowLeftSidebar(false);
      setShowRightSidebar(false);
    }
  };

  useEffect(() => {
    if (!vaultPath) {
      initVault();
      return;
    }

    if (vaultPath.startsWith('virtual:')) {
      const noteKeys = Object.keys(notes);
      const hasEnStarter = noteKeys.some((k) => k.startsWith('00_Codex/'));
      const hasRuStarter = noteKeys.some((k) => k.startsWith('00_Кодекс/'));

      if (
        language === 'ru' &&
        hasEnStarter &&
        !hasRuStarter &&
        noteKeys.length <= STARTER_CAMPAIGN_FILES_EN.length
      ) {
        useWBStore.getState().restoreRussianStarterNotes();
      } else if (
        language === 'en' &&
        hasRuStarter &&
        !hasEnStarter &&
        noteKeys.length <= STARTER_CAMPAIGN_FILES.length
      ) {
        useWBStore.getState().restoreEnglishStarterNotes();
      }
    }
  }, [vaultPath, initVault, notes, language]);

  const activeNote = activeNoteId ? notes[activeNoteId] : null;

  const handleBroadcast = () => {
    if (!activeNote) return;
    const result = wbBroadcastBridge.broadcastNoteToPlayerDisplay(activeNote);
    if (result.success) {
      usePartyStore.getState().showToast(
        t('wb.broadcastSuccess', {
          title: result.title,
          count: result.removedSecretsCount,
        })
      );
    }
  };

  const viewTabItems = [
    {
      id: 'workspace' as const,
      label: t('wb.notes'),
      icon: <FileText className="w-3.5 h-3.5" />,
    },
    {
      id: 'graph' as const,
      label: t('wb.worldGraph'),
      icon: <Network className="w-3.5 h-3.5" />,
    },
    {
      id: 'pinboard' as const,
      label: t('wb.regionMap'),
      icon: <MapIcon className="w-3.5 h-3.5" />,
    },
  ];

  const editorTabItems = [
    {
      id: 'edit' as const,
      label: '',
      title: t('wb.editorOnly'),
      icon: <Edit3 className="w-3.5 h-3.5" />,
    },
    {
      id: 'split' as const,
      label: '',
      title: t('wb.splitView'),
      icon: <Columns className="w-3.5 h-3.5" />,
    },
    {
      id: 'preview' as const,
      label: '',
      title: t('wb.previewOnly'),
      icon: <Eye className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="flex flex-col h-full w-full bg-canvas text-primary overflow-hidden select-none">
      {/* Top Header Controls */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-hairline bg-surface z-[var(--z-sticky,20)] gap-2">
        {/* Left Side: Sidebar Toggle & View Mode Tabs */}
        <div className="flex items-center gap-2">
          {viewMode === 'workspace' && (
            <Button
              variant="icon"
              size="sm"
              onClick={() => setShowLeftSidebar((v) => !v)}
              title={showLeftSidebar ? t('wb.hideFileList') : t('wb.showFileList')}
              aria-label={showLeftSidebar ? t('wb.hideFileList') : t('wb.showFileList')}
            >
              {showLeftSidebar ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeft className="w-4 h-4" />
              )}
            </Button>
          )}

          <Tabs
            items={viewTabItems}
            activeId={viewMode}
            onChange={setViewMode}
            variant="segmented"
            size="sm"
          />
        </div>

        {/* Center: Active Note Title / Breadcrumbs */}
        {viewMode === 'workspace' && activeNote && (
          <div className="hidden md:flex items-center gap-2 text-xs text-muted font-medium truncate max-w-sm">
            <span className="text-dim truncate font-mono">{activeNote.id}</span>
            <span className="text-dim">/</span>
            <span className="font-semibold text-accent truncate">{activeNote.title}</span>
          </div>
        )}

        {/* Right Side: Editor Mode, Zen, Templates, Broadcast */}
        <div className="flex items-center gap-1.5">
          {viewMode === 'workspace' && (
            <>
              <Tabs
                items={editorTabItems}
                activeId={editorMode}
                onChange={setEditorMode}
                variant="segmented"
                size="xs"
              />

              <Button
                variant="secondary"
                size="sm"
                active={isZenMode}
                onClick={toggleZenMode}
                title={isZenMode ? t('wb.exitZenMode') : t('wb.zenMode')}
                icon={
                  isZenMode ? (
                    <Minimize2 className="w-3.5 h-3.5 text-accent" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5 text-muted" />
                  )
                }
              >
                <span className="hidden sm:inline">{t('wb.zen')}</span>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsTemplateModalOpen(true)}
                icon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
              >
                <span className="hidden sm:inline">{t('wb.templates')}</span>
              </Button>

              <Button
                variant="success"
                size="sm"
                onClick={handleBroadcast}
                disabled={!activeNote}
                title={t('wb.broadcastToPlayers')}
                icon={<Send className="w-3.5 h-3.5" />}
              >
                <span className="hidden lg:inline">{t('wb.toPlayers')}</span>
              </Button>

              <Button
                variant="icon"
                size="sm"
                onClick={() => setShowRightSidebar((v) => !v)}
                title={showRightSidebar ? t('wb.hideInfobox') : t('wb.showInfobox')}
                aria-label={showRightSidebar ? t('wb.hideInfobox') : t('wb.showInfobox')}
              >
                {showRightSidebar ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRight className="w-4 h-4" />
                )}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main Viewport Content */}
      <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
        {viewMode === 'graph' ? (
          <WBGraphView />
        ) : viewMode === 'pinboard' ? (
          <WBMapPinboard />
        ) : (
          <>
            {showLeftSidebar && <WBFileTree />}

            <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden relative bg-canvas">
              {activeNote ? (
                <>
                  {editorMode === 'edit' && (
                    <div className="w-full min-w-0 h-full overflow-hidden">
                      <WBEditor />
                    </div>
                  )}

                  {editorMode === 'preview' && (
                    <div className="w-full min-w-0 h-full overflow-y-auto overflow-x-hidden p-6 md:p-8 bg-canvas">
                      <div className="max-w-3xl mx-auto min-w-0 break-words">
                        <WBPreview />
                      </div>
                    </div>
                  )}

                  {editorMode === 'split' && (
                    <div className="flex w-full min-w-0 h-full divide-x divide-hairline">
                      <div className="w-1/2 min-w-0 h-full overflow-hidden">
                        <WBEditor />
                      </div>
                      <div className="w-1/2 min-w-0 h-full overflow-y-auto overflow-x-hidden p-5 bg-surface/40">
                        <div className="max-w-2xl mx-auto min-w-0 break-words">
                          <WBPreview />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-center w-full h-full">
                  <EmptyState
                    icon={<FileText className="w-5 h-5" />}
                    title={t('wb.noNoteSelected')}
                  />
                </div>
              )}
            </div>

            {showRightSidebar && activeNote && <WBInfobox />}
          </>
        )}
      </div>

      <WBTemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
      />
    </div>
  );
};
