import { useState } from 'react';
import clsx from 'clsx';
import {
  CheckCircle2,
  Copy,
  ShieldAlert,
  Sparkles,
  X,
  AlertTriangle,
  Lightbulb,
} from 'lucide-react';
import { useSettingsStore, resolveEffectiveTheme } from '../../store/settingsStore';
import { useCombatStore } from '../../store/combatStore';
import { SYSTEM_REGISTRY, getAllSystems } from '../../systems/registry';
import { SystemMetadata, SystemFamily, SystemStatus } from '../../types/system';
import { useTranslation } from '../../i18n';
import {
  Badge,
  BadgeVariant,
  Button,
  Card,
  Modal,
  Select,
  Tabs,
  TabItem,
} from '../ui';

export interface SystemSelectionPanelProps {
  onSave?: (systemId: string) => void;
  onCancel?: () => void;
  showFooter?: boolean;
}

const STATUS_META: Record<
  SystemStatus,
  { labelKey: string; isSelectable: boolean; badgeVariant: BadgeVariant }
> = {
  stable: { labelKey: 'settings.statusReady', isSelectable: true, badgeVariant: 'heal' },
  beta: { labelKey: 'settings.statusBeta', isSelectable: true, badgeVariant: 'accent' },
  wip: { labelKey: 'settings.statusWip', isSelectable: true, badgeVariant: 'damage' },
  planned: { labelKey: 'settings.statusPlanned', isSelectable: false, badgeVariant: 'neutral' },
};

const FAMILY_LABEL_KEYS: Record<SystemFamily, string> = {
  dnd5e: 'settings.familyDnd5e',
  pathfinder: 'settings.familyPathfinder',
  cyberpunk: 'settings.familyCyberpunk',
  custom: 'settings.familyCustom',
};

const SYS_DESC_KEYS: Record<string, string> = {
  srd_5_2_1: 'settings.sysDescSrd521',
  pathfinder2e: 'settings.sysDescPf2e',
  pathfinder1e: 'settings.sysDescPf1e',
  cyberpunk_red: 'settings.sysDescCyberpunk',
  custom_system: 'settings.sysDescCustom',
};

export function SystemSelectionPanel({
  onSave,
  onCancel,
  showFooter = true,
}: SystemSelectionPanelProps) {
  const { t } = useTranslation();
  const currentSystemId = useSettingsStore((s) => s.currentSystemId);
  const themeBySystem = useSettingsStore((s) => s.themeBySystem);
  const fallbackTheme = useSettingsStore((s) => s.fallbackTheme);
  const setCurrentSystemId = useSettingsStore((s) => s.setCurrentSystemId);

  const combatSystemId = useCombatStore((s) => s.systemId);
  const combatants = useCombatStore((s) => s.combatants);
  const setCombatSystemId = useCombatStore((s) => s.setSystemId);
  const duplicateCampaignInSystem = useCombatStore((s) => s.duplicateCampaignInSystem);

  const activeSavedSystemId = currentSystemId || combatSystemId || 'srd_5_2_1';

  const [selectedSystemId, setSelectedSystemId] = useState<string>(activeSavedSystemId);
  const [pendingConfirmSystem, setPendingConfirmSystem] = useState<SystemMetadata | null>(null);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  const [duplicateTargetSystemId, setDuplicateTargetSystemId] = useState<string>(activeSavedSystemId);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'warn'; text: string } | null>(null);
  const [selectedFamily, setSelectedFamily] = useState<string>('all');

  const allSystems = getAllSystems().filter((sys) => sys.id !== 'dnd5e_2014' && sys.id !== 'dnd5e_2024');
  const families: SystemFamily[] = ['dnd5e', 'pathfinder', 'cyberpunk', 'custom'];

  const getLocalizedSysName = (sys: SystemMetadata) => {
    if (sys.id === 'custom_system') return t('systemNames.custom');
    return sys.shortName || sys.name;
  };

  const getLocalizedSysDesc = (sys: SystemMetadata) => {
    const key = SYS_DESC_KEYS[sys.id];
    if (key) return t(key);
    return sys.shortDescription || sys.description;
  };

  const familyTabs: TabItem<string>[] = [
    { id: 'all', label: t('settings.allSystems') },
    ...families.map((fam) => ({
      id: fam,
      label: t(FAMILY_LABEL_KEYS[fam]),
    })),
  ];

  const handleCardClick = (sys: SystemMetadata) => {
    const statusMeta = STATUS_META[sys.status];
    if (!statusMeta.isSelectable || sys.id === selectedSystemId) return;

    if (sys.status === 'beta' || sys.status === 'wip') {
      setPendingConfirmSystem(sys);
      return;
    }

    setSelectedSystemId(sys.id);
  };

  const handleConfirmSystem = () => {
    if (pendingConfirmSystem) {
      setSelectedSystemId(pendingConfirmSystem.id);
      setPendingConfirmSystem(null);
    }
  };

  const handleCancelConfirm = () => {
    setPendingConfirmSystem(null);
  };

  const handleSave = () => {
    setCurrentSystemId(selectedSystemId);
    setCombatSystemId(selectedSystemId, true);

    const effectiveTheme = resolveEffectiveTheme(selectedSystemId, themeBySystem, fallbackTheme);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-system', effectiveTheme);
    }

    const savedSysMeta = SYSTEM_REGISTRY[selectedSystemId];
    setFeedbackMessage({
      type: 'success',
      text: t('settings.systemSwitchedFeedback', {
        name: savedSysMeta?.name || selectedSystemId,
      }),
    });

    onSave?.(selectedSystemId);
  };

  const handleCancel = () => {
    setSelectedSystemId(activeSavedSystemId);
    onCancel?.();
  };

  const handleExecuteDuplicate = () => {
    const result = duplicateCampaignInSystem(duplicateTargetSystemId);
    setCurrentSystemId(duplicateTargetSystemId);

    const effectiveTheme = resolveEffectiveTheme(duplicateTargetSystemId, themeBySystem, fallbackTheme);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-system', effectiveTheme);
    }

    setSelectedSystemId(duplicateTargetSystemId);
    setIsDuplicateModalOpen(false);

    setFeedbackMessage({
      type: 'success',
      text: result.warning,
    });
  };

  const selectableDuplicateOptions = allSystems
    .filter((sys) => sys.status !== 'planned')
    .map((sys) => ({
      value: sys.id,
      label: `${sys.name} [${t(STATUS_META[sys.status].labelKey)}]`,
    }));

  return (
    <div className="w-full flex flex-col font-sans text-primary space-y-5">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-xl sm:text-2xl font-heading font-semibold tracking-tight text-primary m-0">
          {t('settings.systemPanelTitle')}
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed max-w-2xl m-0">
          {t('settings.systemPanelDesc')}
        </p>
      </div>

      {/* Warning Banner */}
      <Card
        variant="surface"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 border-border-accent bg-accent-subtle text-xs leading-relaxed"
      >
        <div className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0">
          <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5 sm:mt-0" />
          <span className="text-secondary">
            <strong className="text-primary">{t('settings.systemLockStrong')}</strong>{' '}
            {t('settings.systemLockDesc')}
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setDuplicateTargetSystemId(selectedSystemId);
            setIsDuplicateModalOpen(true);
          }}
          icon={<Copy className="w-3.5 h-3.5 text-accent" />}
          className="shrink-0"
        >
          {t('settings.duplicateCampaign')}
        </Button>
      </Card>

      {/* Feedback Banner */}
      {feedbackMessage && (
        <Card
          variant="surface"
          className={clsx(
            'p-3 flex items-center justify-between text-xs',
            feedbackMessage.type === 'success'
              ? 'border-semantic-heal/40 bg-semantic-heal/10 text-semantic-heal'
              : 'border-semantic-warning/40 bg-semantic-warning/10 text-semantic-warning'
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{feedbackMessage.text}</span>
          </div>
          <Button
            variant="icon"
            size="xs"
            onClick={() => setFeedbackMessage(null)}
            aria-label={t('ui.closeNotification')}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </Card>
      )}

      {/* Family Filter Tabs */}
      <div className="overflow-x-auto no-scrollbar">
        <Tabs
          variant="segmented"
          size="sm"
          activeId={selectedFamily}
          onChange={setSelectedFamily}
          items={familyTabs}
        />
      </div>

      {/* Systems Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {allSystems
          .filter((sys) => selectedFamily === 'all' || sys.family === selectedFamily)
          .map((sys) => {
            const statusMeta = STATUS_META[sys.status];
            const isSelected = sys.id === selectedSystemId;
            const isSelectable = statusMeta.isSelectable;
            const familyTitle = t(FAMILY_LABEL_KEYS[sys.family]);

            return (
              <Card
                key={sys.id}
                variant="interactive"
                active={isSelected}
                role="button"
                tabIndex={isSelectable ? 0 : -1}
                aria-pressed={isSelected}
                aria-disabled={!isSelectable}
                onClick={() => handleCardClick(sys)}
                onKeyDown={(e) => {
                  if (!isSelectable) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardClick(sys);
                  }
                }}
                className={clsx(
                  'p-3.5 sm:p-4 flex flex-col justify-between gap-2 text-left outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]',
                  !isSelectable && 'opacity-45 cursor-not-allowed'
                )}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Badge variant="neutral" size="sm" className="font-mono uppercase shrink-0">
                      {familyTitle}
                    </Badge>
                    <span className="font-semibold text-sm text-primary tracking-tight flex items-center gap-1.5 truncate">
                      <span>{getLocalizedSysName(sys)}</span>
                      {isSelected && <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />}
                    </span>
                  </div>
                  <Badge variant={statusMeta.badgeVariant} size="sm" className="shrink-0">
                    {t(statusMeta.labelKey)}
                  </Badge>
                </div>

                <p className="m-0 text-xs text-muted leading-relaxed line-clamp-2">
                  {getLocalizedSysDesc(sys)}
                </p>
              </Card>
            );
          })}
      </div>

      {/* Footer Buttons */}
      {showFooter && (
        <div className="pt-4 border-t border-hairline flex items-center justify-end gap-2.5 flex-wrap">
          <Button variant="outline" size="md" onClick={handleCancel}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" size="md" onClick={handleSave}>
            {t('common.save')}
          </Button>
        </div>
      )}

      {/* Confirmation Modal for Beta / WIP systems */}
      <Modal
        isOpen={Boolean(pendingConfirmSystem)}
        onClose={handleCancelConfirm}
        size="sm"
        zIndexClassName="z-[var(--z-overlay,80)]"
        icon={
          <ShieldAlert
            className={clsx(
              'w-4 h-4',
              pendingConfirmSystem?.status === 'wip'
                ? 'text-semantic-damage'
                : 'text-semantic-warning'
            )}
          />
        }
        title={
          pendingConfirmSystem?.status === 'wip'
            ? t('settings.confirmWipTitle')
            : t('settings.confirmBetaTitle')
        }
        subtitle={
          pendingConfirmSystem
            ? `${pendingConfirmSystem.name} (${t(STATUS_META[pendingConfirmSystem.status].labelKey)})`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={handleCancelConfirm}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleConfirmSystem}>
              {pendingConfirmSystem
                ? t('settings.selectSystemBtn', {
                    name: pendingConfirmSystem.shortName || pendingConfirmSystem.name,
                  })
                : t('common.confirm')}
            </Button>
          </>
        }
      >
        {pendingConfirmSystem && (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-secondary leading-relaxed m-0">
              {pendingConfirmSystem.status === 'wip'
                ? t('settings.confirmWipDesc', { name: pendingConfirmSystem.name })
                : t('settings.confirmBetaDesc', { name: pendingConfirmSystem.name })}
            </p>
            <Card variant="subtle" className="p-3 text-xs text-muted flex items-center gap-2">
              <Lightbulb className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>{t('settings.confirmSwitchBackHint')}</span>
            </Card>
          </div>
        )}
      </Modal>

      {/* Duplicate Campaign Modal */}
      <Modal
        isOpen={isDuplicateModalOpen}
        onClose={() => setIsDuplicateModalOpen(false)}
        size="sm"
        zIndexClassName="z-[var(--z-overlay,80)]"
        icon={<Copy className="w-4 h-4" />}
        title={t('settings.duplicateModalTitle')}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setIsDuplicateModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleExecuteDuplicate}
              icon={<Copy className="w-3.5 h-3.5" />}
            >
              {t('settings.createCopy')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-secondary leading-relaxed m-0">
            {t('settings.duplicateModalDesc')}
          </p>

          {combatants.length > 0 && (
            <Card
              variant="surface"
              className="p-2.5 border-semantic-save/30 bg-semantic-save/10 text-xs text-semantic-save"
            >
              {t('settings.duplicateActiveCount', { count: combatants.length })}
            </Card>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary block">
              {t('settings.selectTargetSystem')}
            </label>
            <Select
              value={duplicateTargetSystemId}
              onChange={(e) => setDuplicateTargetSystemId(e.target.value)}
              options={selectableDuplicateOptions}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
