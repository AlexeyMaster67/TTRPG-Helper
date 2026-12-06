import React, { useState, useEffect, useRef } from 'react';
import clsx from 'clsx';
import {
  X,
  Sliders,
  Download,
  Upload,
  Database,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Package,
  Layers,
  HardDrive,
  FileText,
  Dices,
  Monitor,
  Keyboard,
  Blocks,
  Check,
  Palette,
  Globe,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useSettingsStore, resolveEffectiveTheme } from '../../store/settingsStore';
import {
  campaignPackService,
  CampaignPack,
  CampaignImportSummary,
} from '../../services/campaignPackService';
import { backupService, BackupEntry } from '../../services/backupService';
import { SystemSelectionPanel } from './SystemSelectionPanel';
import { useTranslation } from '../../i18n';
import { openExternal } from '../../utils/openExternal';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import {
  CURRENT_APP_VERSION,
  fetchLatestRelease,
  isAutoCheckEnabled,
  setAutoCheckEnabled,
  UpdateInfo,
  ignoreVersion,
} from '../../services/updateService';
import { UpdateNotificationModal } from '../common/UpdateNotificationModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  RangeSlider,
  SectionHeader,
  Switch,
  Tabs,
  TabItem,
} from '../ui';

export type SettingsTabId = 'system' | 'general' | 'interface' | 'hotkeys' | 'plugins';

export interface SettingsModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

function DiscordIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { t, language, setLanguage } = useTranslation();
  const {
    uiScale,
    isModalOpen: storeModalOpen,
    currentSystemId,
    themeBySystem,
    fallbackTheme,
    setUiScale,
    resetUiScale,
    setThemeBySystem,
    setFallbackTheme,
    closeModal: storeCloseModal,
  } = useSettingsStore();

  const isModalOpen = isOpen !== undefined ? isOpen : storeModalOpen;
  const closeModal = onClose || storeCloseModal;

  const [activeTab, setActiveTab] = useState<SettingsTabId>('system');
  const [campaignName, setCampaignName] = useState(() => t('settings.defaultCampaignName'));
  const [isExporting, setIsExporting] = useState(false);
  const [importPendingPack, setImportPendingPack] = useState<CampaignPack | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<CampaignImportSummary | null>(null);

  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupStatusMessage, setBackupStatusMessage] = useState<string | null>(null);

  const isOnline = useNetworkStatus();
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<'idle' | 'checking' | 'latest' | 'available' | 'error'>('idle');
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [isModalNotificationOpen, setIsModalNotificationOpen] = useState(false);
  const [autoCheck, setAutoCheck] = useState<boolean>(() => isAutoCheckEnabled());

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isModalOpen) {
      loadBackupsList();
    }
  }, [isModalOpen]);

  const loadBackupsList = async () => {
    try {
      const list = await backupService.listBackups();
      setBackups(list);
    } catch (e) {
      console.warn('Failed to load backup list:', e);
    }
  };

  if (!isModalOpen) return null;

  const handleCheckUpdatesManual = async () => {
    setIsCheckingUpdate(true);
    setUpdateCheckStatus('checking');
    try {
      const res = await fetchLatestRelease({ force: true });
      if (!res.success) {
        setUpdateCheckStatus('error');
      } else if (res.info?.hasUpdate) {
        setUpdateInfo(res.info);
        setUpdateCheckStatus('available');
      } else {
        setUpdateCheckStatus('latest');
      }
    } catch {
      setUpdateCheckStatus('error');
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleToggleAutoCheck = (enabled: boolean) => {
    setAutoCheck(enabled);
    setAutoCheckEnabled(enabled);
  };

  const handleDownloadUpdate = () => {
    if (updateInfo?.downloadUrl) {
      openExternal(updateInfo.downloadUrl);
    }
    setIsModalNotificationOpen(false);
  };

  const handleSkipVersion = () => {
    if (updateInfo?.latestVersion) {
      ignoreVersion(updateInfo.latestVersion);
    }
    setIsModalNotificationOpen(false);
  };

  const handleExportPack = async () => {
    setIsExporting(true);
    try {
      await campaignPackService.downloadCampaignPack(campaignName);
    } catch (e) {
      console.error('Export pack error:', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    try {
      const text = await file.text();
      const validation = campaignPackService.validateCampaignPack(text);
      if (!validation.valid || !validation.pack) {
        setImportError(validation.error || t('settings.invalidPackFormat'));
        setImportPendingPack(null);
      } else {
        setImportPendingPack(validation.pack);
      }
    } catch (err) {
      setImportError(
        t('settings.fileReadError', {
          message: err instanceof Error ? err.message : String(err),
        })
      );
    }
    e.target.value = '';
  };

  const executeImport = async (mode: 'merge' | 'replace') => {
    if (!importPendingPack) return;
    try {
      const summary = await campaignPackService.importCampaignPack(importPendingPack, mode);
      setImportSuccess(summary);
      setImportPendingPack(null);
    } catch (err) {
      setImportError(
        t('settings.importError', {
          message: err instanceof Error ? err.message : String(err),
        })
      );
    }
  };

  const handleCreateManualBackup = async () => {
    setIsCreatingBackup(true);
    setBackupStatusMessage(null);
    try {
      await backupService.createBackup(true);
      setBackupStatusMessage(t('toasts.backupCreated'));
      await loadBackupsList();
    } catch {
      setBackupStatusMessage(t('settings.backupError'));
    } finally {
      setIsCreatingBackup(false);
    }
  };

  const scalePresets = [80, 90, 100, 110, 125, 150];
  const effectiveTheme = resolveEffectiveTheme(currentSystemId, themeBySystem, fallbackTheme);

  const navItems: TabItem<SettingsTabId>[] = [
    {
      id: 'general',
      label: t('settings.generalTab'),
      icon: <Sliders className="w-4 h-4" />,
    },
    {
      id: 'system',
      label: t('settings.systemTabNav'),
      icon: <Dices className="w-4 h-4" />,
    },
    {
      id: 'interface',
      label: t('settings.interfaceTab'),
      icon: <Monitor className="w-4 h-4" />,
    },
    {
      id: 'hotkeys',
      label: t('settings.hotkeysTab'),
      icon: <Keyboard className="w-4 h-4" />,
    },
    {
      id: 'plugins',
      label: t('settings.pluginsTabLabel'),
      icon: <Blocks className="w-4 h-4" />,
      badge: t('settings.soonBadge'),
    },
  ];

  const themeOptions = [
    { id: 'dnd5e', name: t('settings.themeDnd5e'), swatchColor: '#e5b84b' },
    { id: 'cyberpunk-red', name: t('settings.themeCyberpunk'), swatchColor: '#f2df0a' },
    { id: 'pathfinder2e', name: t('settings.themePf2e'), swatchColor: '#c28f47' },
  ];

  const hotkeyRows = [
    { label: t('settings.hotkeyNextTurn'), keyLabel: t('settings.hotkeySpaceKey') },
    { label: t('settings.hotkeySearch'), keyLabel: 'Ctrl + K' },
    { label: t('settings.hotkeyUndo'), keyLabel: 'Ctrl + Z' },
    { label: t('settings.hotkeyRedo'), keyLabel: 'Ctrl + Y' },
    { label: t('settings.hotkeyNumpad'), keyLabel: 'Num 1-9', wide: true },
  ];

  return (
    <Modal
      isOpen={isModalOpen}
      onClose={closeModal}
      size="2xl"
      hideHeader
      bodyClassName="p-0 flex flex-col md:flex-row overflow-hidden"
      className="h-[88vh] max-h-[820px]"
    >
      {/* Left Sidebar Navigation */}
      <aside
        aria-label={t('settings.sectionsAriaLabel')}
        className="w-full md:w-[230px] md:flex-shrink-0 p-3 md:p-4 bg-canvas border-b md:border-b-0 md:border-r border-hairline flex flex-col gap-3"
      >
        <div className="flex items-center justify-between px-2 py-1">
          <span className="font-heading font-semibold text-base text-primary tracking-tight">
            {t('settings.title')}
          </span>
          <Button
            variant="icon"
            size="sm"
            onClick={closeModal}
            title={t('ui.closeModal')}
            aria-label={t('ui.closeModal')}
            className="md:hidden"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <Tabs
          variant="vertical"
          activeId={activeTab}
          onChange={setActiveTab}
          items={navItems}
        />

        {/* Sidebar Footer Metadata */}
        <div className="hidden md:flex flex-col mt-auto pt-3 border-t border-hairline text-xs text-muted px-2 space-y-2">
          <div>
            <span className="text-[10px] text-dim uppercase tracking-wider font-semibold block">
              {t('settings.currentThemeLabel')}
            </span>
            <div className="flex items-center gap-1.5 text-secondary font-mono text-xs mt-0.5">
              <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
              <span className="truncate">{effectiveTheme}</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-dim">
            <span>{t('settings.versionLabel')}</span>
            <span className="text-secondary">{`v${CURRENT_APP_VERSION}`}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 max-w-full overflow-y-auto p-5 sm:p-7 bg-surface relative flex flex-col min-w-0">
        {/* Desktop Top-Right Close Button */}
        <Button
          variant="icon"
          size="sm"
          onClick={closeModal}
          title={t('ui.closeModal')}
          aria-label={t('ui.closeModal')}
          className="hidden md:inline-flex absolute top-4 right-4 z-10"
        >
          <X className="w-4 h-4" />
        </Button>

        {/* TAB: TTRPG SYSTEM */}
        {activeTab === 'system' && (
          <SystemSelectionPanel
            onSave={() => {
              // Keep modal open to show feedback banner
            }}
            onCancel={closeModal}
            showFooter={true}
          />
        )}

        {/* TAB: GENERAL */}
        {activeTab === 'general' && (
          <div className="space-y-5">
            <div className="pr-8">
              <h1 className="text-xl sm:text-2xl font-heading font-semibold tracking-tight text-primary m-0">
                {t('settings.generalTitle')}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed max-w-2xl m-0">
                {t('settings.generalDesc')}
              </p>
            </div>

            {/* Language Selection */}
            <Card variant="surface" className="p-5 space-y-3.5">
              <SectionHeader
                title={t('settings.languageSectionTitle')}
                icon={<Globe className="w-4 h-4 text-accent" />}
                action={
                  <Badge variant="accent" size="sm" className="font-mono">
                    {language === 'ru'
                      ? t('settings.languageBadgeRu')
                      : t('settings.languageBadgeEn')}
                  </Badge>
                }
                className="mb-1"
              />

              <p className="text-xs text-muted leading-relaxed m-0">
                {t('settings.languageDesc')}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <Card
                  variant="interactive"
                  active={language === 'en'}
                  role="button"
                  tabIndex={0}
                  aria-pressed={language === 'en'}
                  onClick={() => setLanguage('en')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLanguage('en');
                    }
                  }}
                  className="p-3.5 flex items-center justify-between gap-3 text-left outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-primary">
                        {t('settings.english')}
                      </span>
                      <Badge variant="accent" size="sm" className="font-mono">
                        {t('settings.defaultBadge')}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted mt-1">{t('settings.englishDesc')}</div>
                  </div>
                  {language === 'en' && <Check className="w-4 h-4 text-accent shrink-0" />}
                </Card>

                <Card
                  variant="interactive"
                  active={language === 'ru'}
                  role="button"
                  tabIndex={0}
                  aria-pressed={language === 'ru'}
                  onClick={() => setLanguage('ru')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLanguage('ru');
                    }
                  }}
                  className="p-3.5 flex items-center justify-between gap-3 text-left outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-primary">
                        {t('settings.russian')}
                      </span>
                    </div>
                    <div className="text-xs text-muted mt-1">{t('settings.russianDesc')}</div>
                  </div>
                  {language === 'ru' && <Check className="w-4 h-4 text-accent shrink-0" />}
                </Card>
              </div>
            </Card>

            {/* UI Scaling */}
            <Card variant="surface" className="p-5 space-y-3.5">
              <SectionHeader
                title={t('settings.uiScale')}
                icon={<Sliders className="w-4 h-4 text-accent" />}
                action={
                  <div className="flex items-center gap-2">
                    <Badge variant="accent" size="sm" className="font-mono">
                      {uiScale}%
                    </Badge>
                    {uiScale !== 100 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={resetUiScale}
                        title={t('settings.resetScaleTitle')}
                        icon={<RotateCcw className="w-3 h-3" />}
                      >
                        100%
                      </Button>
                    )}
                  </div>
                }
                className="mb-1"
              />

              <p className="text-xs text-muted leading-relaxed m-0">
                {t('settings.uiScaleDesc')}
              </p>

              <div className="space-y-1.5 pt-1">
                <RangeSlider
                  min={80}
                  max={150}
                  step={1}
                  value={uiScale}
                  aria-label={t('settings.uiScaleAria')}
                  onChange={(e) => setUiScale(Number(e.target.value))}
                />
                <div className="flex justify-between text-[10px] font-mono text-dim">
                  <span>{t('settings.scaleCompact')}</span>
                  <span>{t('settings.scaleStandard')}</span>
                  <span>{t('settings.scaleLarge')}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-muted font-medium mr-1">
                  {t('settings.scalePresets')}
                </span>
                {scalePresets.map((scale) => (
                  <Button
                    key={scale}
                    variant={uiScale === scale ? 'primary' : 'secondary'}
                    size="xs"
                    onClick={() => setUiScale(scale)}
                    className="font-mono"
                  >
                    {scale}%
                  </Button>
                ))}
              </div>
            </Card>

            {/* Campaign Pack */}
            <Card variant="surface" className="p-5 space-y-4">
              <SectionHeader
                title={t('settings.campaignPack')}
                icon={<Package className="w-4 h-4 text-semantic-heal" />}
                action={
                  <Badge variant="heal" size="sm" className="font-mono">
                    {t('settings.fullTransferBadge')}
                  </Badge>
                }
                className="mb-1"
              />

              <p className="text-xs text-muted leading-relaxed m-0">
                {t('settings.campaignPackDesc')}
              </p>

              {importError && (
                <Card
                  variant="surface"
                  className="p-3 border-semantic-damage/40 bg-semantic-damage/10 flex items-start gap-2.5 text-xs text-semantic-damage"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold">{importError}</span>
                  </div>
                  <Button
                    variant="icon"
                    size="xs"
                    onClick={() => setImportError(null)}
                    aria-label={t('ui.closeNotification')}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </Card>
              )}

              {importSuccess && (
                <Card
                  variant="surface"
                  className="p-3 border-semantic-heal/40 bg-semantic-heal/10 flex items-start gap-2.5 text-xs text-semantic-heal"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold mb-0.5">{t('settings.importSuccessTitle')}</div>
                    <p className="text-secondary m-0">{importSuccess.message}</p>
                  </div>
                  <Button
                    variant="icon"
                    size="xs"
                    onClick={() => setImportSuccess(null)}
                    aria-label={t('ui.closeNotification')}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </Card>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <Card variant="subtle" className="p-3.5 space-y-2.5">
                  <span className="text-xs font-semibold text-primary block">
                    {t('settings.exportCampaignLabel')}
                  </span>
                  <Input
                    type="text"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder={t('settings.campaignNamePlaceholder')}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleExportPack}
                    disabled={isExporting}
                    icon={<Download className="w-3.5 h-3.5" />}
                    className="w-full"
                  >
                    {isExporting ? t('settings.savingPack') : t('settings.downloadPack')}
                  </Button>
                </Card>

                <Card variant="subtle" className="p-3.5 flex flex-col justify-between space-y-2.5">
                  <div>
                    <span className="text-xs font-semibold text-primary block mb-1">
                      {t('settings.importCampaignLabel')}
                    </span>
                    <p className="text-[11px] text-muted m-0">
                      {t('settings.importCampaignDesc')}
                    </p>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".ait-pack,.json"
                      onChange={handleFileSelected}
                      className="hidden"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      icon={<Upload className="w-3.5 h-3.5 text-accent" />}
                      className="w-full"
                    >
                      {t('settings.chooseCampaignFile')}
                    </Button>
                  </div>
                </Card>
              </div>
            </Card>

            {/* Database Auto-Backup */}
            <Card variant="surface" className="p-5 space-y-3.5">
              <SectionHeader
                title={t('settings.autoBackup')}
                icon={<Database className="w-4 h-4 text-semantic-save" />}
                action={
                  <Badge variant="info" size="sm" className="font-mono">
                    {t('settings.backupRotationBadge')}
                  </Badge>
                }
                className="mb-1"
              />

              <p className="text-xs text-muted leading-relaxed m-0">
                {t('settings.autoBackupDesc')}
              </p>

              {backupStatusMessage && (
                <Card
                  variant="surface"
                  className="p-2.5 border-semantic-save/30 bg-semantic-save/10 text-xs text-semantic-save flex items-center justify-between"
                >
                  <span>{backupStatusMessage}</span>
                  <Button
                    variant="icon"
                    size="xs"
                    onClick={() => setBackupStatusMessage(null)}
                    aria-label={t('ui.closeNotification')}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </Card>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="text-xs text-secondary">
                  {t('settings.backupsOnDisk')}:{' '}
                  <span className="font-mono font-semibold text-primary">{backups.length}</span>
                </div>
                <Button
                  variant="info"
                  size="sm"
                  onClick={handleCreateManualBackup}
                  disabled={isCreatingBackup}
                  icon={<HardDrive className="w-3.5 h-3.5" />}
                >
                  {isCreatingBackup ? t('settings.creatingBackup') : t('settings.createBackupNow')}
                </Button>
              </div>

              {backups.length > 0 && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {backups.map((b) => (
                    <Card
                      key={b.path}
                      variant="subtle"
                      className="px-3 py-1.5 flex items-center justify-between text-xs font-mono"
                    >
                      <div className="flex items-center gap-2 truncate pr-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-semantic-heal shrink-0" />
                        <span className="text-secondary truncate">{b.name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-muted shrink-0 text-[11px]">
                        <span>
                          {(b.size_bytes / (1024 * 1024)).toFixed(2)} {t('settings.sizeMb')}
                        </span>
                        <span>
                          {new Date(b.modified_ms).toLocaleDateString(
                            language === 'ru' ? 'ru-RU' : 'en-US'
                          )}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </Card>

            {/* About & Community (Discord + App Updates) */}
            <Card variant="surface" className="p-5 space-y-4">
              <SectionHeader
                title={t('settings.aboutSectionTitle')}
                icon={<RefreshCw className={clsx('w-4 h-4 text-accent', isCheckingUpdate && 'animate-spin')} />}
                action={
                  <Badge variant="heal" size="sm" className="font-mono">
                    {`v${CURRENT_APP_VERSION}`}
                  </Badge>
                }
                className="mb-1"
              />

              {/* Updates Block */}
              <div className="space-y-3">
                <p className="text-xs text-muted leading-relaxed m-0">
                  {t('settings.updatesDesc')}
                </p>

                <div className="py-2 border-y border-hairline">
                  <Switch
                    checked={autoCheck}
                    onChange={handleToggleAutoCheck}
                    label={t('updates.autoCheckLabel')}
                    description={t('settings.autoCheckInterval')}
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={isCheckingUpdate || !isOnline}
                    onClick={handleCheckUpdatesManual}
                    title={!isOnline ? t('updates.offlineTooltip') : undefined}
                    icon={
                      <RefreshCw
                        className={clsx('w-3.5 h-3.5', isCheckingUpdate && 'animate-spin')}
                      />
                    }
                  >
                    {isCheckingUpdate ? t('updates.statusChecking') : t('updates.btnCheckManual')}
                  </Button>

                  {updateCheckStatus === 'latest' && (
                    <div className="flex items-center gap-2 text-xs font-medium text-semantic-heal">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{t('updates.statusLatest')}</span>
                    </div>
                  )}

                  {updateCheckStatus === 'available' && updateInfo && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-semantic-warning">
                        {t('updates.statusNewAvailable', { version: updateInfo.latestVersion })}
                      </span>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setIsModalNotificationOpen(true)}
                      >
                        {t('settings.updateDetails')}
                      </Button>
                    </div>
                  )}

                  {updateCheckStatus === 'error' && (
                    <div className="flex items-center gap-2 text-xs font-medium text-semantic-damage">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{t('updates.statusServerError')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Community / Discord Block */}
              <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <DiscordIcon className="w-4 h-4 text-accent shrink-0" />
                    <span className="text-xs font-semibold text-primary">
                      {t('settings.discordTitle')}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted leading-relaxed m-0">
                    {t('settings.discordDesc')}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={!isOnline}
                  onClick={() => {
                    if (!isOnline) return;
                    openExternal('https://discord.gg/MGnjS3ceEh');
                  }}
                  title={!isOnline ? t('updates.offlineTooltip') : t('settings.discordTitle')}
                  icon={<DiscordIcon className="w-3.5 h-3.5 text-accent" />}
                  className="shrink-0"
                >
                  <span>{t('settings.openDiscord')}</span>
                  <ExternalLink className="w-3 h-3 text-muted" />
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* TAB: INTERFACE */}
        {activeTab === 'interface' && (
          <div className="space-y-5">
            <div className="pr-8">
              <h1 className="text-xl sm:text-2xl font-heading font-semibold tracking-tight text-primary m-0">
                {t('settings.interfaceTitle')}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed max-w-2xl m-0">
                {t('settings.interfaceDesc')}
              </p>
            </div>

            <Card variant="surface" className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Palette className="w-4 h-4 text-accent shrink-0" />
                  <h3 className="text-sm font-semibold text-primary m-0 truncate">
                    {t('settings.themeBySystem')}
                  </h3>
                </div>
                <Switch
                  checked={themeBySystem}
                  aria-label={t('settings.themeBySystem')}
                  onChange={(val) => {
                    setThemeBySystem(val);
                    const nextTheme = resolveEffectiveTheme(currentSystemId, val, fallbackTheme);
                    if (typeof document !== 'undefined') {
                      document.documentElement.setAttribute('data-system', nextTheme);
                    }
                  }}
                />
              </div>

              <p className="text-xs text-muted leading-relaxed m-0">
                {t('settings.themeBySystemDesc')}
              </p>

              <div className="pt-3 border-t border-hairline space-y-2.5">
                <label className="text-xs font-medium text-secondary block">
                  {themeBySystem ? t('settings.fallbackTheme') : t('settings.fixedTheme')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {themeOptions.map((th) => {
                    const isSelected =
                      (!themeBySystem && effectiveTheme === th.id) ||
                      (themeBySystem && fallbackTheme === th.id);
                    return (
                      <Card
                        key={th.id}
                        variant="interactive"
                        active={isSelected}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setFallbackTheme(th.id);
                          if (!themeBySystem && typeof document !== 'undefined') {
                            document.documentElement.setAttribute('data-system', th.id);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setFallbackTheme(th.id);
                            if (!themeBySystem && typeof document !== 'undefined') {
                              document.documentElement.setAttribute('data-system', th.id);
                            }
                          }
                        }}
                        className="p-3 flex items-center justify-between gap-2 text-left outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: th.swatchColor }}
                          />
                          <span className="text-xs font-medium text-primary truncate">
                            {th.name}
                          </span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                      </Card>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* TAB: HOTKEYS */}
        {activeTab === 'hotkeys' && (
          <div className="space-y-5">
            <div className="pr-8">
              <h1 className="text-xl sm:text-2xl font-heading font-semibold tracking-tight text-primary m-0">
                {t('settings.hotkeysTitle')}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed max-w-2xl m-0">
                {t('settings.hotkeysDesc')}
              </p>
            </div>

            <Card variant="surface" className="p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {hotkeyRows.map((hk) => (
                  <Card
                    key={hk.keyLabel}
                    variant="subtle"
                    className={clsx(
                      'p-3 flex items-center justify-between gap-3',
                      hk.wide && 'sm:col-span-2'
                    )}
                  >
                    <span className="text-secondary">{hk.label}</span>
                    <kbd className="px-2 py-1 rounded-xs bg-elevated border border-hairline font-mono font-semibold text-accent shrink-0">
                      {hk.keyLabel}
                    </kbd>
                  </Card>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* TAB: PLUGINS */}
        {activeTab === 'plugins' && (
          <div className="space-y-5">
            <div className="pr-8">
              <h1 className="text-xl sm:text-2xl font-heading font-semibold tracking-tight text-primary m-0">
                {t('settings.pluginsTitle')}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed max-w-2xl m-0">
                {t('settings.pluginsDesc')}
              </p>
            </div>

            <Card variant="surface" className="p-6">
              <EmptyState
                icon={<Blocks className="w-5 h-5 text-accent" />}
                title={t('settings.pluginsDevTitle')}
                description={t('settings.pluginsDevDesc')}
              />
            </Card>
          </div>
        )}
      </main>

      {/* Campaign Pack Import Confirmation Modal */}
      <Modal
        isOpen={Boolean(importPendingPack)}
        onClose={() => setImportPendingPack(null)}
        size="sm"
        zIndexClassName="z-[var(--z-overlay,80)]"
        icon={<FileText className="w-4 h-4" />}
        title={t('settings.importConfirmTitle')}
        subtitle={
          importPendingPack
            ? t('settings.importFileLabel', { name: importPendingPack.metadata.campaignName })
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setImportPendingPack(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => executeImport('replace')}
              icon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              {t('settings.importReplace')}
            </Button>
            <Button
              variant="success"
              size="sm"
              onClick={() => executeImport('merge')}
              icon={<Layers className="w-3.5 h-3.5" />}
            >
              {t('settings.importMerge')}
            </Button>
          </>
        }
      >
        {importPendingPack && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Card variant="subtle" className="p-2.5">
                <span className="text-muted block text-[10px]">{t('settings.importHeroes')}</span>
                <span className="font-mono font-semibold text-primary text-sm">
                  {importPendingPack.metadata.counts.partyMembers}
                </span>
              </Card>
              <Card variant="subtle" className="p-2.5">
                <span className="text-muted block text-[10px]">{t('settings.importMonsters')}</span>
                <span className="font-mono font-semibold text-primary text-sm">
                  {importPendingPack.metadata.counts.customMonsters}
                </span>
              </Card>
              <Card variant="subtle" className="p-2.5">
                <span className="text-muted block text-[10px]">{t('settings.importEncounters')}</span>
                <span className="font-mono font-semibold text-primary text-sm">
                  {importPendingPack.metadata.counts.encounters}
                </span>
              </Card>
              <Card variant="subtle" className="p-2.5">
                <span className="text-muted block text-[10px]">{t('settings.importPins')}</span>
                <span className="font-mono font-semibold text-primary text-sm">
                  {importPendingPack.metadata.counts.pins}
                </span>
              </Card>
            </div>
          </div>
        )}
      </Modal>

      {/* Program Update Notification Modal */}
      <UpdateNotificationModal
        isOpen={isModalNotificationOpen}
        updateInfo={updateInfo}
        onClose={() => setIsModalNotificationOpen(false)}
        onDownload={handleDownloadUpdate}
        onSkipVersion={handleSkipVersion}
        zIndexClassName="z-[var(--z-overlay,80)]"
      />
    </Modal>
  );
};
