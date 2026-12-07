import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import clsx from 'clsx';
import {
  Sword,
  Map,
  Radio,
  Users,
  Layout,
  Search,
  AlertTriangle,
  BookOpen,
  Wrench,
  BookMarked,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { useCombatStore } from './store/combatStore';
import { useSpaceHotkey } from './hooks/useSpaceHotkey';
import {
  BestiaryLibrary,
  CombatRoster,
  StatblockInspector,
  ConcentrationAlertModal,
} from './components/tracker';
import { QuickDiceBar } from './components/dice/QuickDiceBar';
import { Badge, Button, Modal, Tabs, TabItem, ToastNotification } from './components/ui';
import { usePartyStore } from './store/partyStore';
import { useEncounterStore } from './store/encounterStore';
import { useMapStore } from './store/mapStore';
import { broadcastService } from './services/broadcastService';
import { useCombatNumpadHotkeys } from './hooks/useCombatNumpadHotkeys';
import { useTokenForgeStore } from './store/tokenForgeStore';
import { usePluginStore } from './store/pluginStore';
import { useSettingsStore, resolveEffectiveTheme } from './store/settingsStore';
import { backupService } from './services/backupService';
import { BrandLogo } from './components/brand/BrandLogo';
import { SystemMenuPopover } from './components/navigation/SystemMenuPopover';
import { WorkshopView } from './components/navigation/WorkshopView';
import { runAppDataMigration } from './services/appMigrationService';
import { runSaveMigration } from './services/saveMigrationService';
import { importCharacterFromTtrpgh } from './services/ttrpghFormat';
import { useTranslation } from './i18n';
import { openExternal } from './utils/openExternal';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import {
  UpdateInfo,
  fetchLatestRelease,
  isAutoCheckEnabled,
  isVersionIgnored,
  ignoreVersion,
} from './services/updateService';

const TargetedAttackModal = lazy(() =>
  import('./components/combat/TargetedAttackModal').then((m) => ({ default: m.TargetedAttackModal }))
);
const TacticalBattleMap = lazy(() =>
  import('./components/map/TacticalBattleMap').then((m) => ({ default: m.TacticalBattleMap }))
);
const PlayerDisplayView = lazy(() =>
  import('./components/player/PlayerDisplayView').then((m) => ({ default: m.PlayerDisplayView }))
);
const PartyManagerModal = lazy(() =>
  import('./components/party/PartyManagerModal').then((m) => ({ default: m.PartyManagerModal }))
);
const LootGeneratorModal = lazy(() =>
  import('./components/loot/LootGeneratorModal').then((m) => ({ default: m.LootGeneratorModal }))
);
const EncounterManagerModal = lazy(() =>
  import('./components/encounters/EncounterManagerModal').then((m) => ({
    default: m.EncounterManagerModal,
  }))
);
const CharacterSheetModal = lazy(() =>
  import('./components/party/CharacterSheetModal').then((m) => ({ default: m.CharacterSheetModal }))
);
const CharacterBuilderModal = lazy(() =>
  import('./components/party/CharacterBuilderModal').then((m) => ({
    default: m.CharacterBuilderModal,
  }))
);
const ShortRestModal = lazy(() =>
  import('./components/party/ShortRestModal').then((m) => ({ default: m.ShortRestModal }))
);
const SoundboardDrawer = lazy(() =>
  import('./components/audio/SoundboardDrawer').then((m) => ({ default: m.SoundboardDrawer }))
);
const SpotlightSearchModal = lazy(() =>
  import('./components/search/SpotlightSearchModal').then((m) => ({
    default: m.SpotlightSearchModal,
  }))
);
const HandoutsModal = lazy(() =>
  import('./components/handouts/HandoutsModal').then((m) => ({ default: m.HandoutsModal }))
);
const CombatLogDrawer = lazy(() =>
  import('./components/combat/CombatLogDrawer').then((m) => ({ default: m.CombatLogDrawer }))
);
const MobCombatModal = lazy(() =>
  import('./components/combat/MobCombatModal').then((m) => ({ default: m.MobCombatModal }))
);
const SettingsModal = lazy(() =>
  import('./components/settings/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const NpcGeneratorModal = lazy(() =>
  import('./components/tools/NpcGeneratorModal').then((m) => ({ default: m.NpcGeneratorModal }))
);
const RulesCheatSheetModal = lazy(() =>
  import('./components/tools/RulesCheatSheetModal').then((m) => ({
    default: m.RulesCheatSheetModal,
  }))
);
const TokenForgeModal = lazy(() =>
  import('./components/tokens/TokenForgeModal').then((m) => ({ default: m.TokenForgeModal }))
);
const ProceduralMapModal = lazy(() =>
  import('./components/map/ProceduralMapModal').then((m) => ({ default: m.ProceduralMapModal }))
);
const WBWorkspace = lazy(() =>
  import('./components/worldbuilding/WBWorkspace').then((m) => ({ default: m.WBWorkspace }))
);
const UpdateNotificationModal = lazy(() =>
  import('./components/common/UpdateNotificationModal').then((m) => ({
    default: m.UpdateNotificationModal,
  }))
);

// Early synchronization of system theme attribute before first paint
if (typeof document !== 'undefined') {
  const initialTheme = useSettingsStore.getState().getEffectiveTheme();
  document.documentElement.setAttribute('data-system', initialTheme);
}

type WorkspaceMode = 'scene' | 'world' | 'workshop';
type SceneLayoutMode = 'map' | 'split' | 'tracker';

function MainApp() {
  const [isBestiaryOpen, setIsBestiaryOpen] = useState(false);
  const [isStatblockOpen, setIsStatblockOpen] = useState(false);
  const { t } = useTranslation();

  useSpaceHotkey();
  useCombatNumpadHotkeys();

  const uiScale = useSettingsStore((s) => s.uiScale);
  const openSettingsModal = useSettingsStore((s) => s.openModal);
  const [isNpcModalOpen, setIsNpcModalOpen] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);

  const isOnline = useNetworkStatus();
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  // Background check for updates with 3.5s delay
  useEffect(() => {
    if (!isAutoCheckEnabled() || !isOnline) return;

    const timer = setTimeout(async () => {
      try {
        const result = await fetchLatestRelease({ force: false });
        if (result.success && result.info?.hasUpdate) {
          if (!isVersionIgnored(result.info.latestVersion)) {
            setUpdateInfo(result.info);
            setIsUpdateModalOpen(true);
          }
        }
      } catch {
        // Silent exit
      }
    }, 3500);

    return () => clearTimeout(timer);
  }, [isOnline]);

  const handleDownloadUpdate = () => {
    if (updateInfo?.downloadUrl) {
      openExternal(updateInfo.downloadUrl);
    }
    setIsUpdateModalOpen(false);
  };

  const handleSkipUpdateVersion = () => {
    if (updateInfo?.latestVersion) {
      ignoreVersion(updateInfo.latestVersion);
    }
    setIsUpdateModalOpen(false);
  };

  useEffect(() => {
    backupService.initAutoBackup();
  }, []);

  const hasSavedSessionPrompt = useCombatStore((s) => s.hasSavedSessionPrompt);
  const savedSessionData = useCombatStore((s) => s.savedSessionData);
  const checkForSavedSession = useCombatStore((s) => s.checkForSavedSession);
  const restoreSavedSession = useCombatStore((s) => s.restoreSavedSession);
  const dismissSavedSession = useCombatStore((s) => s.dismissSavedSession);

  const [activeTab, setActiveTab] = useState<WorkspaceMode>('scene');
  const [sceneLayout, setSceneLayout] = useState<SceneLayoutMode>('split');
  const [isLootOpen, setIsLootOpen] = useState(false);

  useEffect(() => {
    const handleSwitchTab = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (!detail) return;
      if (detail === 'map' || detail === 'split') {
        setActiveTab('scene');
        setSceneLayout(detail);
      } else if (detail === 'combat' || detail === 'tracker') {
        setActiveTab('scene');
        setSceneLayout('tracker');
      } else if (detail === 'worldbuilding' || detail === 'world') {
        setActiveTab('world');
      } else if (detail === 'scene' || detail === 'workshop') {
        setActiveTab(detail);
      }
    };
    const handleOpenStatblock = () => {
      setActiveTab('scene');
      setIsStatblockOpen(true);
    };
    window.addEventListener('ttrpg:switch-tab', handleSwitchTab);
    window.addEventListener('ttrpg:open-statblock', handleOpenStatblock);
    return () => {
      window.removeEventListener('ttrpg:switch-tab', handleSwitchTab);
      window.removeEventListener('ttrpg:open-statblock', handleOpenStatblock);
    };
  }, []);
  const [isSoundboardOpen, setIsSoundboardOpen] = useState(false);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isHandoutsOpen, setIsHandoutsOpen] = useState(false);

  // Global Ctrl+K / Ctrl+B / Ctrl+1..3 / Escape shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSpotlightOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsSoundboardOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        e.preventDefault();
        setActiveTab('scene');
      } else if ((e.ctrlKey || e.metaKey) && e.key === '2') {
        e.preventDefault();
        setActiveTab('world');
      } else if ((e.ctrlKey || e.metaKey) && e.key === '3') {
        e.preventDefault();
        setActiveTab('workshop');
      } else if (e.key === 'Escape') {
        setIsBestiaryOpen(false);
        setIsStatblockOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Global Drag & Drop handler for .ttrpgh files
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleDrop = (e: DragEvent) => {
      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.name.toLowerCase().endsWith('.ttrpgh')) {
          e.preventDefault();
          const reader = new FileReader();
          reader.onload = (ev) => {
            try {
              const text = ev.target?.result as string;
              const member = importCharacterFromTtrpgh(text);
              usePartyStore.getState().addMember(member);
              usePartyStore
                .getState()
                .showToast(t('toasts.ttrpghImported', { name: member.name }));
            } catch (err) {
              console.error('[App] Failed to import .ttrpgh file:', err);
            }
          };
          reader.readAsText(file);
        }
      }
    };

    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [t]);

  const openPartyModal = usePartyStore((s) => s.openModal);
  const partyMembers = usePartyStore((s) => s.members);
  const loadParty = usePartyStore((s) => s.loadParty);

  const openEncounterModal = useEncounterStore((s) => s.openModal);
  const loadEncounters = useEncounterStore((s) => s.loadEncounters);

  const exportSession = useCombatStore((s) => s.exportCombatSessionJson);
  const importSession = useCombatStore((s) => s.importCombatSessionJson);
  const sessionFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    runAppDataMigration()
      .then(() => runSaveMigration())
      .catch(console.error);
    checkForSavedSession();
    loadParty();
    loadEncounters();
    usePluginStore.getState().load();
  }, [checkForSavedSession, loadParty, loadEncounters]);

  // Player screen live connection status
  const [isPlayerScreenActive, setIsPlayerScreenActive] = useState(false);
  const playerHeartbeatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const markScreenActive = () => {
      setIsPlayerScreenActive(true);
      if (playerHeartbeatTimeoutRef.current) {
        clearTimeout(playerHeartbeatTimeoutRef.current);
      }
      playerHeartbeatTimeoutRef.current = setTimeout(() => {
        setIsPlayerScreenActive(false);
      }, 7000);
    };

    const unsubscribe = broadcastService.subscribe((msg) => {
      if (msg.type === 'REQUEST_SYNC') {
        useCombatStore.getState().broadcastCurrentState();
        useMapStore.getState().broadcastMapState();
        markScreenActive();
      } else if (msg.type === 'PLAYER_DISPLAY_PONG') {
        markScreenActive();
      } else if (msg.type === 'PLAYER_DISPLAY_CLOSED') {
        setIsPlayerScreenActive(false);
        if (playerHeartbeatTimeoutRef.current) {
          clearTimeout(playerHeartbeatTimeoutRef.current);
        }
      }
    });

    broadcastService.send({ type: 'PLAYER_DISPLAY_PING' });

    return () => {
      unsubscribe();
      if (playerHeartbeatTimeoutRef.current) {
        clearTimeout(playerHeartbeatTimeoutRef.current);
      }
    };
  }, []);

  const handleExportSession = () => {
    const json = exportSession();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ttrpg_combat_session_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSession = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    try {
      const text = await file.text();
      importSession(text);
    } catch (err) {
      console.error('Error importing session:', err);
    }
    e.target.value = '';
  };

  const handleOpenPlayerDisplay = async () => {
    setIsPlayerScreenActive(true);
    if (playerHeartbeatTimeoutRef.current) {
      clearTimeout(playerHeartbeatTimeoutRef.current);
    }
    playerHeartbeatTimeoutRef.current = setTimeout(() => {
      setIsPlayerScreenActive(false);
    }, 8000);

    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('open_player_window');
    } catch (e) {
      console.log('[App] Fallback opening player display in new window/tab:', e);
      window.open('?view=player', 'PlayerDisplay', 'width=1280,height=800');
    }
  };

  const workspaceTabs: TabItem<WorkspaceMode>[] = [
    {
      id: 'scene',
      label: t('header.scene'),
      icon: <Sword className="h-3.5 w-3.5" />,
      title: `${t('header.scene')} (Ctrl+1)`,
    },
    {
      id: 'world',
      label: t('header.world'),
      icon: <BookOpen className="h-3.5 w-3.5" />,
      title: `${t('header.world')} (Ctrl+2)`,
    },
    {
      id: 'workshop',
      label: t('header.workshop'),
      icon: <Wrench className="h-3.5 w-3.5" />,
      title: `${t('header.workshop')} (Ctrl+3)`,
    },
  ];

  const sceneLayoutTabs: TabItem<SceneLayoutMode>[] = [
    {
      id: 'map',
      label: t('header.layoutMap'),
      icon: <Map className="h-3 w-3" />,
    },
    {
      id: 'split',
      label: t('header.layoutSplit'),
      icon: <Layout className="h-3 w-3" />,
    },
    {
      id: 'tracker',
      label: t('header.layoutTracker'),
      icon: <Sword className="h-3 w-3" />,
    },
  ];

  const isRecoveryModalOpen =
    hasSavedSessionPrompt &&
    Boolean(savedSessionData) &&
    Array.isArray(savedSessionData?.combatants) &&
    (savedSessionData?.combatants.length ?? 0) > 0;

  return (
    <div
      style={{ zoom: `${uiScale}%` }}
      className="flex h-screen w-screen flex-col bg-canvas text-primary font-sans overflow-hidden select-none"
    >
      {/* Top Matte Header (h-12) */}
      <header className="relative z-40 h-12 bg-surface border-b border-hairline px-3 sm:px-4 flex items-center justify-between gap-2 flex-shrink-0 select-none">
        {/* Left: Brand & Mode Switcher */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0 min-w-0">
          <BrandLogo />
          <div className="h-5 w-px bg-hairline hidden md:block" />
          <div aria-label={t('header.modesAriaLabel')} className="overflow-x-auto no-scrollbar">
            <Tabs
              variant="segmented"
              size="sm"
              activeId={activeTab}
              onChange={setActiveTab}
              items={workspaceTabs}
            />
          </div>
        </div>

        {/* Center: Search Trigger (xl+) */}
        <div className="hidden xl:flex flex-1 max-w-[260px] min-w-[120px] mx-2 shrink">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSpotlightOpen(true)}
            title={t('header.searchPlaceholder')}
            aria-label={t('header.searchPlaceholder')}
            className="w-full justify-between bg-canvas hover:bg-hover border-hairline text-muted"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="h-3.5 w-3.5 text-accent shrink-0" />
              <span className="truncate font-normal">{t('header.searchPlaceholder')}</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded-xs bg-elevated border border-hairline font-mono text-[10px] text-dim shrink-0">
              Ctrl+K
            </kbd>
          </Button>
        </div>

        {/* Right: Party, Tools, Language, Settings, Player Display */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
          <Button
            variant="icon"
            size="sm"
            onClick={() => setIsSpotlightOpen(true)}
            title={t('header.searchPlaceholder')}
            aria-label={t('header.searchPlaceholder')}
            className="xl:hidden"
          >
            <Search className="h-3.5 w-3.5 text-accent" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={openPartyModal}
            title={t('header.party')}
            aria-label={t('header.party')}
            icon={<Users className="h-3.5 w-3.5 text-semantic-heal" />}
          >
            <span className="hidden md:inline">{t('header.party')}</span>
            {partyMembers.length > 0 && (
              <Badge variant="heal" size="sm" value={partyMembers.length} />
            )}
          </Button>

          <Button
            variant={isPlayerScreenActive ? 'success' : 'ghost'}
            size="sm"
            onClick={handleOpenPlayerDisplay}
            title={
              isPlayerScreenActive
                ? `${t('header.playerDisplay')} (${t('header.broadcasting')})`
                : `${t('header.playerDisplay')} (${t('header.off')})`
            }
            aria-label={t('header.playerDisplay')}
            icon={
              <Radio
                className={clsx(
                  'h-3.5 w-3.5',
                  isPlayerScreenActive ? 'text-semantic-heal' : 'text-muted'
                )}
              />
            }
            className="whitespace-nowrap"
          >
            <span className="hidden 2xl:inline">{t('header.playerDisplay')}</span>
            {isPlayerScreenActive ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-semantic-heal">
                <span className="w-1.5 h-1.5 rounded-full bg-semantic-heal" />
                {t('header.broadcasting')}
              </span>
            ) : (
              <span className="hidden sm:inline text-[10px] font-mono text-dim">
                {t('header.off')}
              </span>
            )}
          </Button>

          <SystemMenuPopover
            onOpenSettings={openSettingsModal}
            onOpenSoundboard={() => setIsSoundboardOpen(true)}
            onOpenRules={() => setIsRulesModalOpen(true)}
            onExportSession={handleExportSession}
            onImportSession={() => sessionFileRef.current?.click()}
          />
          <input
            ref={sessionFileRef}
            type="file"
            accept=".json"
            onChange={handleImportSession}
            className="hidden"
          />
        </div>
      </header>

      {/* Main Seamless Workspace */}
      {activeTab === 'scene' ? (
        <div className="relative flex flex-1 flex-col min-h-0 overflow-hidden bg-canvas">
          {/* Scene Layout & Drawer Bar */}
          <div className="h-9 border-b border-hairline bg-surface/60 px-3 flex items-center justify-between gap-2 flex-shrink-0">
            <Tabs
              variant="segmented"
              size="xs"
              activeId={sceneLayout}
              onChange={setSceneLayout}
              items={sceneLayoutTabs}
            />

            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="xs"
                active={isBestiaryOpen}
                icon={<BookMarked className="h-3.5 w-3.5 text-muted" />}
                onClick={() => setIsBestiaryOpen((v) => !v)}
              >
                <span>{t('header.openBestiary')}</span>
              </Button>
              <Button
                variant="ghost"
                size="xs"
                active={isStatblockOpen}
                icon={<FileSpreadsheet className="h-3.5 w-3.5 text-muted" />}
                onClick={() => setIsStatblockOpen((v) => !v)}
              >
                <span>{t('header.openStatblock')}</span>
              </Button>
            </div>
          </div>

          {/* Active Scene Body */}
          <div className="relative flex flex-1 min-h-0 overflow-hidden">
            {sceneLayout === 'tracker' && (
              <div className="flex-1 h-full flex flex-col min-w-0 overflow-hidden bg-canvas">
                <CombatRoster />
              </div>
            )}

            {sceneLayout === 'map' && (
              <div className="flex-1 min-w-0 h-full overflow-hidden bg-canvas">
                <Suspense fallback={null}>
                  <TacticalBattleMap isMasterView={true} />
                </Suspense>
              </div>
            )}

            {sceneLayout === 'split' && (
              <div className="flex flex-1 min-h-0 overflow-hidden divide-x divide-hairline">
                <div className="w-[460px] min-w-[380px] max-w-[46vw] h-full flex flex-col flex-shrink-0 bg-surface overflow-hidden">
                  <CombatRoster />
                </div>
                <div className="flex-1 min-w-0 h-full overflow-hidden bg-canvas">
                  <Suspense fallback={null}>
                    <TacticalBattleMap isMasterView={true} />
                  </Suspense>
                </div>
              </div>
            )}

            {/* Slide-over Drawer: Bestiary (Left) */}
            {isBestiaryOpen && (
              <>
                <div
                  className="absolute inset-0 bg-black/40 z-[var(--z-popover,40)]"
                  onClick={() => setIsBestiaryOpen(false)}
                />
                <aside className="absolute inset-y-0 left-0 w-80 sm:w-[360px] max-w-[90vw] bg-surface border-r border-border-strong shadow-panel z-[var(--z-drawer,50)] flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-hairline bg-elevated/50 shrink-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      {t('header.openBestiary')}
                    </span>
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => setIsBestiaryOpen(false)}
                      title={t('header.closeDrawer')}
                      aria-label={t('header.closeDrawer')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                    <BestiaryLibrary />
                  </div>
                </aside>
              </>
            )}

            {/* Slide-over Drawer: Statblock Inspector (Right) */}
            {isStatblockOpen && (
              <>
                <div
                  className="absolute inset-0 bg-black/40 z-[var(--z-popover,40)]"
                  onClick={() => setIsStatblockOpen(false)}
                />
                <aside className="absolute inset-y-0 right-0 w-[420px] max-w-[92vw] bg-surface border-l border-border-strong shadow-panel z-[var(--z-drawer,50)] flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-hairline bg-elevated/50 shrink-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      {t('header.openStatblock')}
                    </span>
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => setIsStatblockOpen(false)}
                      title={t('header.closeDrawer')}
                      aria-label={t('header.closeDrawer')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                    <StatblockInspector />
                  </div>
                </aside>
              </>
            )}
          </div>
        </div>
      ) : activeTab === 'world' ? (
        <div className="flex flex-1 min-h-0 overflow-hidden bg-canvas">
          <Suspense fallback={null}>
            <WBWorkspace />
          </Suspense>
        </div>
      ) : (
        <WorkshopView
          onOpenEncounters={openEncounterModal}
          onOpenTokenForge={() => useTokenForgeStore.getState().openForge()}
          onOpenProceduralMap={() => useMapStore.getState().openProceduralModal()}
          onOpenHandouts={() => setIsHandoutsOpen(true)}
          onOpenNpcGenerator={() => setIsNpcModalOpen(true)}
          onOpenLoot={() => setIsLootOpen(true)}
          onOpenSoundboard={() => setIsSoundboardOpen(true)}
          onOpenRules={() => setIsRulesModalOpen(true)}
        />
      )}

      {/* Combat Session Recovery Modal */}
      <Modal
        isOpen={isRecoveryModalOpen}
        onClose={dismissSavedSession}
        size="sm"
        icon={<AlertTriangle className="h-4 w-4" />}
        title={t('combat.sessionRecoveryTitle')}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={dismissSavedSession}>
              {t('combat.startFresh')}
            </Button>
            <Button variant="primary" size="sm" onClick={restoreSavedSession}>
              {t('combat.restoreCombat')}
            </Button>
          </>
        }
      >
        <p className="text-xs text-secondary leading-relaxed m-0">
          {t('combat.sessionRecoveryDesc')} (
          {t('header.sessionSummary', {
            count: savedSessionData?.combatants?.length || 0,
            round: savedSessionData?.roundCounter || 1,
          })}
          )
        </p>
      </Modal>

      {/* Modals & Drawers */}
      <Suspense fallback={null}>
        <TargetedAttackModal />
        <PartyManagerModal />
        <CharacterBuilderModal />
        <CharacterSheetModal />
        <ShortRestModal />
        <SoundboardDrawer isOpen={isSoundboardOpen} onClose={() => setIsSoundboardOpen(false)} />
        <LootGeneratorModal isOpen={isLootOpen} onClose={() => setIsLootOpen(false)} />
        <EncounterManagerModal />
        <SpotlightSearchModal isOpen={isSpotlightOpen} onClose={() => setIsSpotlightOpen(false)} />
        <HandoutsModal isOpen={isHandoutsOpen} onClose={() => setIsHandoutsOpen(false)} />
        <MobCombatModal />
        <CombatLogDrawer />
        <SettingsModal />
        <NpcGeneratorModal isOpen={isNpcModalOpen} onClose={() => setIsNpcModalOpen(false)} />
        <RulesCheatSheetModal isOpen={isRulesModalOpen} onClose={() => setIsRulesModalOpen(false)} />
        <TokenForgeModal />
        <ProceduralMapModal />
        <UpdateNotificationModal
          isOpen={isUpdateModalOpen}
          updateInfo={updateInfo}
          onClose={() => setIsUpdateModalOpen(false)}
          onDownload={handleDownloadUpdate}
          onSkipVersion={handleSkipUpdateVersion}
        />
      </Suspense>
      <ConcentrationAlertModal />
      {activeTab === 'scene' && (sceneLayout === 'tracker' || sceneLayout === 'split') && (
        <QuickDiceBar
          defaultExpanded={false}
          defaultAnchorClass={sceneLayout === 'split' ? 'bottom-16 left-3' : 'bottom-3 right-4'}
        />
      )}
      <ToastNotification />
    </div>
  );
}

export function App() {
  const currentSystemId = useSettingsStore((s) => s.currentSystemId);
  const themeBySystem = useSettingsStore((s) => s.themeBySystem);
  const fallbackTheme = useSettingsStore((s) => s.fallbackTheme);

  useEffect(() => {
    const effectiveTheme = resolveEffectiveTheme(currentSystemId, themeBySystem, fallbackTheme);
    document.documentElement.setAttribute('data-system', effectiveTheme);
  }, [currentSystemId, themeBySystem, fallbackTheme]);

  const isPlayerView =
    typeof window !== 'undefined' && window.location.search.includes('view=player');

  if (isPlayerView) {
    return (
      <Suspense fallback={null}>
        <PlayerDisplayView />
      </Suspense>
    );
  }

  return <MainApp />;
}

export default App;
