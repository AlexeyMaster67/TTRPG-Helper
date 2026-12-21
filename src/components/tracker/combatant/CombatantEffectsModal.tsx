import React, { useState, useMemo } from 'react';
import clsx from 'clsx';
import {
  Sparkles,
  Shield,
  Zap,
  Trash2,
  Plus,
  Radio,
  EyeOff,
  Lock,
  Moon,
  ShieldAlert,
  ShieldCheck,
  ZapOff,
} from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { useCombatStore } from '../../../store/combatStore';
import { usePluginStore } from '../../../store/pluginStore';
import { pluginService } from '../../../services/pluginService';
import {
  ActiveEffectModifier,
  DND_2024_EFFECT_PRESETS,
  createEffectFromPreset,
  calculateEffectiveStats,
} from '../../../engine/effectStackEngine';
import { cleanRussianText, localizeMonsterName } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Switch,
  Tabs,
  TabItem,
} from '../../ui';

export interface CombatantEffectsModalProps {
  combatant: Combatant;
  isOpen: boolean;
  onClose: () => void;
}

type EffectsTab = 'active' | 'presets' | 'custom';

const PRESET_ICONS: Record<string, React.ElementType> = {
  Shield,
  Sparkles,
  Zap,
  ShieldAlert,
  ShieldCheck,
  ZapOff,
  EyeOff,
  Lock,
  Moon,
};

export function CombatantEffectsModal({
  combatant,
  isOpen,
  onClose,
}: CombatantEffectsModalProps) {
  const { t, language } = useTranslation();

  const activeEffects = useCombatStore((s) => s.activeEffects[combatant.id]) || [];
  const { addEffectToCombatant, removeEffectFromCombatant, clearCombatantEffects } =
    useCombatStore();
  const plugins = usePluginStore((s) => s.plugins);

  const allPresets = useMemo(
    () => [...DND_2024_EFFECT_PRESETS, ...pluginService.getActiveEffects(plugins)],
    [plugins]
  );

  const [activeTab, setActiveTab] = useState<EffectsTab>('presets');

  const [customName, setCustomName] = useState('');
  const [customDurationType, setCustomDurationType] = useState<'rounds' | 'permanent'>('rounds');
  const [customDurationRounds, setCustomDurationRounds] = useState(10);
  const [customAcBonus, setCustomAcBonus] = useState<number>(0);
  const [customSpeedBonus, setCustomSpeedBonus] = useState<number>(0);
  const [customAttackBonus, setCustomAttackBonus] = useState('');
  const [customSaveBonus, setCustomSaveBonus] = useState('');
  const [customAdvantage, setCustomAdvantage] = useState(false);
  const [customDisadvantage, setCustomDisadvantage] = useState(false);

  const [auraEnabled, setAuraEnabled] = useState(false);
  const [auraRadiusFeet, setAuraRadiusFeet] = useState(10);
  const [auraColor, setAuraColor] = useState('#3B82F6');

  const effectiveStats = calculateEffectiveStats(
    { ac: combatant.ac, speed: combatant.speed },
    activeEffects
  );

  const displayName =
    language === 'en'
      ? combatant.name && !/[а-яА-ЯёЁ]/.test(combatant.name)
        ? combatant.name
        : localizeMonsterName(combatant.nameRu || combatant.name, 'en') || combatant.name || ''
      : cleanRussianText(combatant.nameRu || combatant.name);

  const auraColors = useMemo(
    () => [
      { label: t('combatEffects.colorBlue'), color: '#3B82F6' },
      { label: t('combatEffects.colorGold'), color: '#F59E0B' },
      { label: t('combatEffects.colorEmerald'), color: '#10B981' },
      { label: t('combatEffects.colorPurple'), color: '#8B5CF6' },
      { label: t('combatEffects.colorRed'), color: '#EF4444' },
      { label: t('combatEffects.colorCyan'), color: '#06B6D4' },
    ],
    [t]
  );

  const tabItems: TabItem<EffectsTab>[] = useMemo(
    () => [
      {
        id: 'active',
        label: t('combatEffects.tabActive'),
        badge: activeEffects.length,
      },
      {
        id: 'presets',
        label: t('combatEffects.presetsTabLabel'),
      },
      {
        id: 'custom',
        label: t('combatEffects.customTabLabel'),
      },
    ],
    [t, activeEffects.length]
  );

  const durationOptions = useMemo(
    () => [
      { value: 'rounds', label: t('combatEffects.durationTypeRounds') },
      { value: 'permanent', label: t('combatEffects.permanent') },
    ],
    [t]
  );

  const handleApplyPreset = (preset: ActiveEffectModifier) => {
    const isBuiltIn = DND_2024_EFFECT_PRESETS.some((p) => p.id === preset.id);
    if (isBuiltIn) {
      addEffectToCombatant(combatant.id, createEffectFromPreset(preset.id));
      return;
    }
    const randomSuffix = Math.random().toString(36).substring(2, 7);
    const effect: ActiveEffectModifier = {
      ...preset,
      id: `effect_${preset.id}_${Date.now()}_${randomSuffix}`,
      modifiers: preset.modifiers ? { ...preset.modifiers } : undefined,
      aura: preset.aura ? { ...preset.aura } : undefined,
    };
    addEffectToCombatant(combatant.id, effect);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim() || t('combatEffects.customNameDefault');
    const durText =
      customDurationType === 'permanent'
        ? t('combatEffects.permanent')
        : t('combatEffects.roundsLeft', { rounds: customDurationRounds });

    const effect: ActiveEffectModifier = {
      id: `effect_custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name,
      name_en: name,
      iconTag: auraEnabled ? 'Radio' : customAcBonus !== 0 ? 'Shield' : 'Sparkles',
      description: t('combatEffects.customDescTemplate', { dur: durText }),
      durationRounds:
        customDurationType === 'permanent' ? 'permanent' : Math.max(1, customDurationRounds),
      modifiers: {
        acBonus: customAcBonus !== 0 ? customAcBonus : undefined,
        speedBonus: customSpeedBonus !== 0 ? customSpeedBonus : undefined,
        attackBonus: customAttackBonus.trim() || undefined,
        saveBonus: customSaveBonus.trim() || undefined,
        advantageAttacks: customAdvantage || undefined,
        disadvantageAttacks: customDisadvantage || undefined,
      },
      aura: auraEnabled
        ? {
            enabled: true,
            radiusFeet: Math.max(5, auraRadiusFeet),
            color: auraColor,
            opacity: 0.22,
            pulsing: true,
          }
        : undefined,
    };

    addEffectToCombatant(combatant.id, effect);
    setCustomName('');
    setCustomAcBonus(0);
    setCustomSpeedBonus(0);
    setCustomAttackBonus('');
    setCustomSaveBonus('');
    setCustomAdvantage(false);
    setCustomDisadvantage(false);
    setAuraEnabled(false);
    setActiveTab('active');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      icon={<Sparkles className="h-4 w-4 text-semantic-magic" />}
      title={t('combatEffects.headerTitle', { name: displayName })}
      subtitle={
        <div className="flex items-center gap-3 text-[11px] text-muted">
          <span>
            {t('combatEffects.baseAcLabel')}{' '}
            <strong className="font-mono text-primary">{combatant.ac}</strong>
          </span>
          <span>
            {t('combatEffects.effectiveAcLabel')}{' '}
            <strong
              className={clsx(
                'font-mono',
                effectiveStats.acBonus > 0
                  ? 'text-semantic-heal'
                  : effectiveStats.acBonus < 0
                  ? 'text-semantic-damage'
                  : 'text-primary'
              )}
            >
              {effectiveStats.effectiveAc}
            </strong>
            {effectiveStats.acBonus !== 0 && (
              <span className="ml-1 font-mono text-[10px] text-muted">
                ({effectiveStats.acBonus > 0 ? `+${effectiveStats.acBonus}` : effectiveStats.acBonus})
              </span>
            )}
          </span>
        </div>
      }
    >
      <div className="flex flex-col gap-4 text-xs">
        <Tabs variant="underline" items={tabItems} activeId={activeTab} onChange={setActiveTab} />

        {activeTab === 'active' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                {t('combatEffects.activeEffectsHeading', { count: activeEffects.length })}
              </span>
              {activeEffects.length > 0 && (
                <Button
                  variant="danger"
                  size="xs"
                  icon={<Trash2 className="h-3 w-3" />}
                  onClick={() => clearCombatantEffects(combatant.id)}
                >
                  {t('combatEffects.clearAllBtn')}
                </Button>
              )}
            </div>

            {activeEffects.length === 0 ? (
              <EmptyState
                compact
                icon={<Sparkles className="h-6 w-6 text-muted" />}
                title={t('combatEffects.noActiveEffects')}
                description={t('combatEffects.noModifiersDesc')}
              />
            ) : (
              <div className="space-y-1.5">
                {activeEffects.map((eff) => {
                  const Icon = PRESET_ICONS[eff.iconTag || ''] || Sparkles;
                  const effDisplayName = language === 'en' ? eff.name_en || eff.name : eff.name;
                  return (
                    <Card key={eff.id} variant="elevated" className="p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="shrink-0 rounded border border-semantic-magic/40 bg-semantic-magic/15 p-1.5 text-semantic-magic">
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-bold text-primary">
                                {effDisplayName}
                              </span>
                              <Badge variant="neutral" size="sm" className="font-mono">
                                {eff.durationRounds === 'permanent'
                                  ? t('combatEffects.permanent')
                                  : t('combatEffects.roundsLeft', { rounds: eff.durationRounds })}
                              </Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                              {eff.modifiers?.acBonus !== undefined && (
                                <span className="font-mono font-bold text-semantic-heal">
                                  {eff.modifiers.acBonus > 0
                                    ? `+${eff.modifiers.acBonus}`
                                    : eff.modifiers.acBonus}{' '}
                                  {t('combat.ac')}
                                </span>
                              )}
                              {eff.modifiers?.speedBonus !== undefined && (
                                <span className="font-mono text-semantic-save">
                                  {eff.modifiers.speedBonus > 0
                                    ? `+${eff.modifiers.speedBonus}`
                                    : eff.modifiers.speedBonus}{' '}
                                  {t('combatEffects.ftSpd')}
                                </span>
                              )}
                              {eff.modifiers?.attackBonus && (
                                <span className="font-mono text-accent">
                                  {eff.modifiers.attackBonus} {t('combatEffects.atkShort')}
                                </span>
                              )}
                              {eff.modifiers?.saveBonus && (
                                <span className="font-mono text-semantic-save">
                                  {eff.modifiers.saveBonus} {t('combatEffects.saveShort')}
                                </span>
                              )}
                              {eff.modifiers?.advantageAttacks && (
                                <span className="text-semantic-heal">
                                  {t('combatEffects.advantageOn')}
                                </span>
                              )}
                              {eff.modifiers?.disadvantageAttacks && (
                                <span className="text-semantic-damage">
                                  {t('combatEffects.disadvantageOn')}
                                </span>
                              )}
                              {eff.aura?.enabled && (
                                <Badge variant="accent" size="sm" className="font-mono">
                                  {t('combat.auraFt', { ft: eff.aura.radiusFeet })}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <Button
                          variant="icon"
                          size="xs"
                          onClick={() => removeEffectFromCombatant(combatant.id, eff.id)}
                          title={t('combat.removeEffectTitle')}
                          className="text-muted hover:text-semantic-damage"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'presets' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {allPresets.map((p) => {
              const Icon = PRESET_ICONS[p.iconTag || ''] || Sparkles;
              const presetName = language === 'en' ? p.name_en || p.name : p.name;
              const presetDesc =
                language === 'en' ? p.description_en || p.description : p.description;
              return (
                <Card
                  key={p.id}
                  variant="interactive"
                  onClick={() => handleApplyPreset(p)}
                  className="p-2.5"
                >
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="truncate font-bold text-primary">{presetName}</span>
                    </div>
                    <Badge variant="neutral" size="sm" className="shrink-0 font-mono">
                      {p.durationRounds === 'permanent'
                        ? t('combatEffects.permanent')
                        : t('combatEffects.roundsLeft', { rounds: p.durationRounds })}
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-[11px] leading-snug text-muted">{presetDesc}</p>
                </Card>
              );
            })}
          </div>
        )}

        {activeTab === 'custom' && (
          <form onSubmit={handleCreateCustom}>
            <Card variant="subtle" className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    {t('combatEffects.effectName')}
                  </label>
                  <Input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={t('combatEffects.customNamePlaceholder')}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    {t('combatEffects.durationRounds')}
                  </label>
                  <div className="flex gap-1">
                    <Select
                      value={customDurationType}
                      onChange={(e) => setCustomDurationType(e.target.value as any)}
                      options={durationOptions}
                    />
                    {customDurationType === 'rounds' && (
                      <Input
                        type="number"
                        numeric
                        min={1}
                        max={999}
                        value={customDurationRounds}
                        onChange={(e) =>
                          setCustomDurationRounds(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-16 text-center"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    {t('combatEffects.acBonus')}
                  </label>
                  <Input
                    type="number"
                    numeric
                    value={customAcBonus}
                    onChange={(e) => setCustomAcBonus(Number(e.target.value) || 0)}
                    placeholder="+2"
                    className="text-center"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    {t('combatEffects.speedBonusLabel')}
                  </label>
                  <Input
                    type="number"
                    numeric
                    step={5}
                    value={customSpeedBonus}
                    onChange={(e) => setCustomSpeedBonus(Number(e.target.value) || 0)}
                    placeholder="+10"
                    className="text-center"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    {t('combatEffects.attackBonus')}
                  </label>
                  <Input
                    type="text"
                    value={customAttackBonus}
                    onChange={(e) => setCustomAttackBonus(e.target.value)}
                    placeholder={t('combatEffects.bonusHintPlaceholder')}
                    className="text-center font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-muted">
                    {t('combatEffects.saveBonus')}
                  </label>
                  <Input
                    type="text"
                    value={customSaveBonus}
                    onChange={(e) => setCustomSaveBonus(e.target.value)}
                    placeholder={t('combatEffects.saveBonusHintPlaceholder')}
                    className="text-center font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Switch
                  size="sm"
                  checked={customAdvantage}
                  onChange={setCustomAdvantage}
                  label={t('combatEffects.advantageAttacksLabel')}
                />
                <Switch
                  size="sm"
                  checked={customDisadvantage}
                  onChange={setCustomDisadvantage}
                  label={t('combatEffects.disadvantageAttacksLabel')}
                />
              </div>

              <div className="space-y-2 border-t border-hairline pt-2.5">
                <div className="flex items-center gap-2">
                  <Switch
                    size="sm"
                    checked={auraEnabled}
                    onChange={setAuraEnabled}
                    label={
                      <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                        <Radio className="h-3.5 w-3.5 text-semantic-save" />
                        <span>{t('combatEffects.enableAuraLabel')}</span>
                      </span>
                    }
                  />
                </div>

                {auraEnabled && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[10px] text-muted">
                        {t('combatEffects.auraRadiusLabel')}
                      </label>
                      <div className="flex items-center gap-1">
                        {[10, 20, 30, 60].map((ft) => (
                          <Button
                            key={ft}
                            variant={auraRadiusFeet === ft ? 'primary' : 'secondary'}
                            size="xs"
                            active={auraRadiusFeet === ft}
                            onClick={() => setAuraRadiusFeet(ft)}
                            className="flex-1 font-mono"
                          >
                            {t('combatEffects.ftUnit', { ft })}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] text-muted">
                        {t('combatEffects.auraColorLabel')}
                      </label>
                      <div className="flex items-center gap-1.5">
                        {auraColors.map((item) => (
                          <Button
                            key={item.color}
                            variant="ghost"
                            size="xs"
                            onClick={() => setAuraColor(item.color)}
                            title={item.label}
                            className={clsx(
                              'h-7 w-7 rounded-full p-0',
                              auraColor === item.color && 'ring-2 ring-accent ring-offset-1 ring-offset-canvas'
                            )}
                          >
                            <span
                              className="h-5 w-5 rounded-full border border-hairline"
                              style={{ backgroundColor: item.color }}
                            />
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                icon={<Plus className="h-4 w-4" />}
                className="w-full"
              >
                {t('combatEffects.addEffect')}
              </Button>
            </Card>
          </form>
        )}
      </div>
    </Modal>
  );
}
