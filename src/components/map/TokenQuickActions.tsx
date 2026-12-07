import { useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Heart,
  Minus,
  Plus,
  Radio,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { Combatant } from '../../types/combat';
import { ConditionType } from '../../types/dnd5e';
import { StandaloneToken, getTokenScale } from '../../types/map';
import { useCombatStore } from '../../store/combatStore';
import { useMapStore } from '../../store/mapStore';
import { useTokenForgeStore } from '../../store/tokenForgeStore';
import { getLocalizedName, useTranslation } from '../../i18n';
import { Badge, Button, Card, Input, Popover, Switch, Tooltip } from '../ui';

interface TokenQuickActionsProps {
  combatant?: Combatant | null;
  standaloneToken?: StandaloneToken | null;
  scale: number;
  panX: number;
  panY: number;
  gridCellSize: number;
  containerWidth: number;
  containerHeight: number;
  onClose: () => void;
  onSendToCombat?: (tokenId: string) => void;
}

const COMMON_CONDITIONS: {
  type: ConditionType;
  key:
    | 'map.condProne'
    | 'map.condBlinded'
    | 'map.condUnconscious'
    | 'map.condRestrained'
    | 'map.condParalyzed'
    | 'map.condPoisoned'
    | 'map.condDazed'
    | 'map.condFrightened'
    | 'map.condCharmed'
    | 'map.condInvisible'
    | 'map.condGrappled'
    | 'map.condIncapacitated'
    | 'map.condDeafened'
    | 'map.condPetrified';
  nameRu: string;
  nameEn: string;
  color: string;
}[] = [
  { type: 'Prone', key: 'map.condProne', nameRu: 'Сбит с ног', nameEn: 'Prone', color: '#B45309' },
  { type: 'Blinded', key: 'map.condBlinded', nameRu: 'Ослеплён', nameEn: 'Blinded', color: '#6B7280' },
  { type: 'Unconscious', key: 'map.condUnconscious', nameRu: 'Без сознания', nameEn: 'Unconscious', color: '#DC2626' },
  { type: 'Restrained', key: 'map.condRestrained', nameRu: 'Опутан', nameEn: 'Restrained', color: '#9333EA' },
  { type: 'Paralyzed', key: 'map.condParalyzed', nameRu: 'Парализован', nameEn: 'Paralyzed', color: '#E11D48' },
  { type: 'Poisoned', key: 'map.condPoisoned', nameRu: 'Отравлен', nameEn: 'Poisoned', color: '#16A34A' },
  { type: 'Dazed', key: 'map.condDazed', nameRu: 'Ошеломлён', nameEn: 'Dazed', color: '#8B5CF6' },
  { type: 'Frightened', key: 'map.condFrightened', nameRu: 'Испуган', nameEn: 'Frightened', color: '#D97706' },
  { type: 'Charmed', key: 'map.condCharmed', nameRu: 'Очарован', nameEn: 'Charmed', color: '#F43F5E' },
  { type: 'Invisible', key: 'map.condInvisible', nameRu: 'Невидимый', nameEn: 'Invisible', color: '#0EA5E9' },
  { type: 'Grappled', key: 'map.condGrappled', nameRu: 'Захвачен', nameEn: 'Grappled', color: '#EA580C' },
  { type: 'Incapacitated', key: 'map.condIncapacitated', nameRu: 'Недееспособен', nameEn: 'Incapacitated', color: '#991B1B' },
  { type: 'Deafened', key: 'map.condDeafened', nameRu: 'Оглохший', nameEn: 'Deafened', color: '#4B5563' },
  { type: 'Petrified', key: 'map.condPetrified', nameRu: 'Окаменевший', nameEn: 'Petrified', color: '#78716C' },
];

const AURA_COLORS = [
  { hex: '#3B82F6', key: 'map.colorBlue' as const },
  { hex: '#F59E0B', key: 'map.colorGold' as const },
  { hex: '#10B981', key: 'map.colorGreen' as const },
  { hex: '#8B5CF6', key: 'map.colorPurple' as const },
  { hex: '#EF4444', key: 'map.colorRed' as const },
  { hex: '#06B6D4', key: 'map.colorCyan' as const },
];

export function TokenQuickActions({
  combatant,
  standaloneToken,
  scale,
  panX,
  panY,
  gridCellSize,
  containerWidth,
  containerHeight,
  onClose,
  onSendToCombat,
}: TokenQuickActionsProps) {
  const { t, language } = useTranslation();

  const applyDamage = useCombatStore((s) => s.applyDamage);
  const applyHealing = useCombatStore((s) => s.applyHealing);
  const applyTempHp = useCombatStore((s) => s.applyTempHp);
  const addCondition = useCombatStore((s) => s.addCondition);
  const removeCondition = useCombatStore((s) => s.removeCondition);
  const updateCombatant = useCombatStore((s) => s.updateCombatant);
  const removeCombatant = useCombatStore((s) => s.removeCombatant);
  const activeEffects = useCombatStore((s) => s.activeEffects);
  const addEffectToCombatant = useCombatStore((s) => s.addEffectToCombatant);
  const removeEffectFromCombatant = useCombatStore((s) => s.removeEffectFromCombatant);

  const updateMapToken = useMapStore((s) => s.updateMapToken);
  const removeMapToken = useMapStore((s) => s.removeMapToken);
  const sendTokenToCombat = useMapStore((s) => s.sendTokenToCombat);

  const [activePopover, setActivePopover] = useState<'hp' | 'condition' | 'aura' | null>(null);
  const [hpAmount, setHpAmount] = useState<number>(5);

  const isStandalone = !!standaloneToken;
  const target = standaloneToken || combatant;
  if (!target) return null;

  const scaleMod = getTokenScale(target);
  const tokenRadiusScreen = (gridCellSize / 2) * scaleMod * scale;
  const tokenX = isStandalone ? standaloneToken!.x : combatant!.tokenX ?? 100;
  const tokenY = isStandalone ? standaloneToken!.y : combatant!.tokenY ?? 100;
  const screenX = tokenX * scale + panX;
  const screenY = tokenY * scale + panY;

  const pillY = screenY - tokenRadiusScreen - 12;
  const isNearTop = pillY < 180;

  const halfPillWidth = Math.min(230, Math.max(120, containerWidth / 2 - 16));
  const minX = halfPillWidth + 12;
  const maxX = Math.max(minX, containerWidth - halfPillWidth - 12);
  const clampedX = Math.max(minX, Math.min(maxX, screenX));

  const rawY = isNearTop ? screenY + tokenRadiusScreen + 24 : pillY;
  const clampedY = Math.max(40, Math.min(containerHeight - 60, rawY));

  const isHidden = isStandalone
    ? !standaloneToken!.isVisibleToPlayers
    : combatant!.tokenVisibleToPlayers === false;
  const activeConditionCount =
    !isStandalone && combatant?.conditions ? combatant.conditions.length : 0;

  const combatantEffects =
    !isStandalone && combatant ? activeEffects[combatant.id] || [] : [];
  const auraEffect = combatantEffects.find((e) => e.aura && e.aura.enabled);
  const currentAura = isStandalone
    ? standaloneToken?.aura || { enabled: false, radiusFeet: 10, color: '#3B82F6' }
    : auraEffect?.aura || { enabled: false, radiusFeet: 10, color: '#3B82F6' };
  const isAuraActive = isStandalone ? !!standaloneToken?.aura?.enabled : !!auraEffect;

  const handleToggleAura = (nextEnabled?: boolean) => {
    const targetEnabled = nextEnabled !== undefined ? nextEnabled : !isAuraActive;
    if (isStandalone && standaloneToken) {
      updateMapToken(standaloneToken.id, {
        aura: {
          enabled: targetEnabled,
          radiusFeet: standaloneToken.aura?.radiusFeet || 10,
          color: standaloneToken.aura?.color || '#3B82F6',
          opacity: 0.22,
          pulsing: true,
        },
      });
    } else if (combatant) {
      if (!targetEnabled && auraEffect) {
        removeEffectFromCombatant(combatant.id, auraEffect.id);
      } else if (targetEnabled && !auraEffect) {
        addEffectToCombatant(combatant.id, {
          id: `aura_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: t('map.tokenAuraNamePattern', { radius: currentAura.radiusFeet || 10 }),
          iconTag: 'Radio',
          durationRounds: 'permanent',
          aura: {
            enabled: true,
            radiusFeet: currentAura.radiusFeet || 10,
            color: currentAura.color || '#3B82F6',
            opacity: 0.22,
            pulsing: true,
          },
        });
      }
    }
  };

  const handleSetAuraRadius = (radiusFeet: number) => {
    if (isStandalone && standaloneToken) {
      updateMapToken(standaloneToken.id, {
        aura: {
          enabled: true,
          radiusFeet,
          color: standaloneToken.aura?.color || '#3B82F6',
          opacity: 0.22,
          pulsing: true,
        },
      });
    } else if (combatant) {
      const color = auraEffect?.aura?.color || currentAura.color || '#3B82F6';
      if (auraEffect) {
        removeEffectFromCombatant(combatant.id, auraEffect.id);
      }
      addEffectToCombatant(combatant.id, {
        id: `aura_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: t('map.tokenAuraNamePattern', { radius: radiusFeet }),
        iconTag: 'Radio',
        durationRounds: 'permanent',
        aura: {
          enabled: true,
          radiusFeet,
          color,
          opacity: 0.22,
          pulsing: true,
        },
      });
    }
  };

  const handleSetAuraColor = (color: string) => {
    if (isStandalone && standaloneToken) {
      updateMapToken(standaloneToken.id, {
        aura: {
          enabled: true,
          radiusFeet: standaloneToken.aura?.radiusFeet || 10,
          color,
          opacity: 0.22,
          pulsing: true,
        },
      });
    } else if (combatant) {
      const radiusFeet = auraEffect?.aura?.radiusFeet || currentAura.radiusFeet || 10;
      if (auraEffect) {
        removeEffectFromCombatant(combatant.id, auraEffect.id);
      }
      addEffectToCombatant(combatant.id, {
        id: `aura_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: t('map.tokenAuraNamePattern', { radius: radiusFeet }),
        iconTag: 'Radio',
        durationRounds: 'permanent',
        aura: {
          enabled: true,
          radiusFeet,
          color,
          opacity: 0.22,
          pulsing: true,
        },
      });
    }
  };

  const handleToggleCondition = (type: ConditionType) => {
    if (isStandalone || !combatant) return;
    const isAlreadyActive = combatant.conditions?.some((c) => c.type === type);
    if (isAlreadyActive) {
      removeCondition(combatant.id, type);
    } else {
      addCondition(combatant.id, { type });
    }
  };

  const handleDamage = () => {
    if (hpAmount <= 0) return;
    if (isStandalone) {
      const curHp = standaloneToken?.hp ?? 10;
      updateMapToken(standaloneToken!.id, { hp: Math.max(0, curHp - hpAmount) });
      setActivePopover(null);
    } else if (combatant) {
      applyDamage(combatant.id, hpAmount);
      setActivePopover(null);
    }
  };

  const handleHeal = () => {
    if (hpAmount <= 0) return;
    if (isStandalone) {
      const curHp = standaloneToken?.hp ?? 10;
      const maxHp = standaloneToken?.maxHp ?? curHp;
      updateMapToken(standaloneToken!.id, { hp: Math.min(maxHp, curHp + hpAmount) });
      setActivePopover(null);
    } else if (combatant) {
      applyHealing(combatant.id, hpAmount);
      setActivePopover(null);
    }
  };

  const handleTempHp = () => {
    if (hpAmount <= 0) return;
    if (!isStandalone && combatant) {
      applyTempHp(combatant.id, hpAmount);
      setActivePopover(null);
    }
  };

  const handleToggleHidden = () => {
    if (isStandalone) {
      updateMapToken(standaloneToken!.id, {
        isVisibleToPlayers: !standaloneToken!.isVisibleToPlayers,
      });
    } else if (combatant) {
      updateCombatant(combatant.id, {
        tokenVisibleToPlayers: isHidden ? true : false,
      });
    }
  };

  const handleDelete = () => {
    if (isStandalone) {
      removeMapToken(standaloneToken!.id);
      onClose();
    } else if (combatant) {
      removeCombatant(combatant.id);
      onClose();
    }
  };

  const handleSendToCombatAction = () => {
    if (!isStandalone) return;
    if (onSendToCombat) {
      onSendToCombat(standaloneToken!.id);
    } else {
      sendTokenToCombat(standaloneToken!.id);
    }
    onClose();
  };

  const displayName = getLocalizedName(target, language) || t('map.tokenDefaultName');
  const popoverPlacement = isNearTop ? 'bottom' : 'top';

  return (
    <div
      className="absolute z-[var(--z-popover,40)] select-none"
      style={{
        left: clampedX,
        top: clampedY,
        transform: isNearTop ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <Card
        variant="elevated"
        className="flex items-center gap-1 rounded-pill px-2 py-1 whitespace-nowrap"
      >
        {isStandalone && <Badge variant="info">{t('map.tokenOutOfCombat')}</Badge>}

        <span
          className="text-xs font-semibold text-accent px-1.5 truncate max-w-[150px]"
          title={displayName}
        >
          {displayName}
        </span>

        <div className="h-3.5 w-px bg-hairline" />

        {isStandalone && (
          <Tooltip content={t('map.tokenToCombatTip')}>
            <Button
              variant="primary"
              size="xs"
              className="rounded-pill"
              icon={<Swords className="h-3.5 w-3.5" />}
              onClick={handleSendToCombatAction}
            >
              {t('map.tokenToCombat')}
            </Button>
          </Tooltip>
        )}

        {/* 1. Quick Damage / Heal Popover */}
        {(!isStandalone || standaloneToken?.hp !== undefined) && (
          <Popover
            open={activePopover === 'hp'}
            onOpenChange={(open) => setActivePopover(open ? 'hp' : null)}
            placement={popoverPlacement}
            align="center"
            panelClassName="w-60 p-2.5 space-y-2 text-xs"
            trigger={
              <Tooltip content={t('map.tokenHpBtnTip')}>
                <Button
                  variant="secondary"
                  size="xs"
                  active={activePopover === 'hp'}
                  className="rounded-pill whitespace-nowrap shrink-0"
                  icon={<Heart className="h-3 w-3 text-semantic-damage" />}
                >
                  {t('map.tokenHpBtn')}
                </Button>
              </Tooltip>
            }
          >
            <div className="flex items-center justify-between border-b border-hairline pb-1.5">
              <span className="font-semibold text-primary flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 text-semantic-damage" />
                <span className="font-mono">
                  {t('map.tokenHpStatus')}{' '}
                  {isStandalone ? standaloneToken?.hp ?? 10 : combatant?.hp}/
                  {isStandalone
                    ? standaloneToken?.maxHp ?? standaloneToken?.hp ?? 10
                    : combatant?.maxHp}
                </span>
              </span>
              {!isStandalone && combatant?.tempHp ? (
                <Badge variant="info" value={`+${combatant.tempHp}`} />
              ) : null}
              <Button
                variant="icon"
                size="xs"
                aria-label={t('common.close')}
                onClick={() => setActivePopover(null)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>

            <div className="flex items-center gap-1 justify-between">
              {[1, 5, 10, 15, 20, 30].map((val) => (
                <Button
                  key={val}
                  variant={hpAmount === val ? 'primary' : 'secondary'}
                  size="xs"
                  className="flex-1 px-0 font-mono"
                  onClick={() => setHpAmount(val)}
                >
                  {val}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-muted text-[11px] shrink-0">{t('map.tokenAmountLabel')}</span>
              <Input
                type="number"
                numeric
                min={1}
                max={999}
                value={hpAmount}
                onChange={(e) => setHpAmount(Math.max(1, Number(e.target.value) || 1))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleDamage();
                }}
                className="text-center"
                autoFocus
              />
            </div>

            <div className={`grid ${isStandalone ? 'grid-cols-2' : 'grid-cols-3'} gap-1 pt-1`}>
              <Button
                variant="danger"
                size="xs"
                icon={<Minus className="h-3 w-3" />}
                onClick={handleDamage}
              >
                {t('map.tokenDamage')}
              </Button>
              <Button
                variant="success"
                size="xs"
                icon={<Plus className="h-3 w-3" />}
                onClick={handleHeal}
              >
                {t('map.tokenHeal')}
              </Button>
              {!isStandalone && (
                <Button
                  variant="info"
                  size="xs"
                  icon={<Shield className="h-3 w-3" />}
                  onClick={handleTempHp}
                >
                  {t('map.tokenTempHp')}
                </Button>
              )}
            </div>
          </Popover>
        )}

        {/* 2. Quick Condition Toggler Popover */}
        {!isStandalone && combatant && (
          <Popover
            open={activePopover === 'condition'}
            onOpenChange={(open) => setActivePopover(open ? 'condition' : null)}
            placement={popoverPlacement}
            align="center"
            panelClassName="w-72 p-2.5 space-y-2 text-xs"
            trigger={
              <Tooltip content={t('map.tokenConditionTip')}>
                <Button
                  variant="secondary"
                  size="xs"
                  active={activePopover === 'condition' || activeConditionCount > 0}
                  className="rounded-pill"
                  icon={<Zap className="h-3 w-3 text-semantic-warning" />}
                >
                  <span>{t('map.tokenConditionBtn')}</span>
                  {activeConditionCount > 0 && (
                    <Badge variant="warning" value={activeConditionCount} />
                  )}
                </Button>
              </Tooltip>
            }
          >
            <div className="flex items-center justify-between border-b border-hairline pb-1.5">
              <span className="font-semibold text-accent flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-semantic-warning" />
                <span>{t('map.tokenConditionsTitle')}</span>
              </span>
              <Button
                variant="icon"
                size="xs"
                aria-label={t('common.close')}
                onClick={() => setActivePopover(null)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-1 max-h-52 overflow-y-auto pr-0.5">
              {COMMON_CONDITIONS.map((cond) => {
                const isActive = combatant.conditions?.some((c) => c.type === cond.type);
                return (
                  <Button
                    key={cond.type}
                    variant={isActive ? 'secondary' : 'ghost'}
                    size="xs"
                    active={Boolean(isActive)}
                    className="justify-between px-2"
                    onClick={() => handleToggleCondition(cond.type)}
                  >
                    <span className="truncate">{t(cond.key)}</span>
                    {isActive && <Check className="h-3 w-3 text-accent flex-shrink-0" />}
                  </Button>
                );
              })}
            </div>
          </Popover>
        )}

        {/* 3. Quick Aura Popover */}
        <Popover
          open={activePopover === 'aura'}
          onOpenChange={(open) => setActivePopover(open ? 'aura' : null)}
          placement={popoverPlacement}
          align="center"
          panelClassName="w-64 p-2.5 space-y-2.5 text-xs"
          trigger={
            <Tooltip content={t('map.tokenAuraTip')}>
              <Button
                variant="secondary"
                size="xs"
                active={activePopover === 'aura' || isAuraActive}
                className="rounded-pill"
                icon={<Radio className="h-3 w-3 text-semantic-save" />}
              >
                <span>{t('map.tokenAuraBtn')}</span>
                {isAuraActive && (
                  <Badge
                    variant="info"
                    value={`${currentAura.radiusFeet || 10} ${t('map.feetUnit')}`}
                  />
                )}
              </Button>
            </Tooltip>
          }
        >
          <div className="flex items-center justify-between border-b border-hairline pb-1.5">
            <span className="font-semibold text-primary flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5 text-semantic-save" />
              <span>{t('map.tokenAuraTitle')}</span>
            </span>
            <Button
              variant="icon"
              size="xs"
              aria-label={t('common.close')}
              onClick={() => setActivePopover(null)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <Switch
              size="sm"
              checked={isAuraActive}
              onChange={(checked) => handleToggleAura(checked)}
              label={isAuraActive ? t('map.auraEnabledLabel') : t('map.auraDisabledLabel')}
            />
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-muted block">{t('map.tokenAuraRadius')}</span>
            <div className="grid grid-cols-4 gap-1">
              {[10, 20, 30, 60].map((ft) => (
                <Button
                  key={ft}
                  variant={(currentAura.radiusFeet || 10) === ft && isAuraActive ? 'primary' : 'secondary'}
                  size="xs"
                  className="font-mono px-1"
                  onClick={() => handleSetAuraRadius(ft)}
                >
                  {ft} {t('map.feetUnit')}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-muted block">{t('map.tokenAuraColor')}</span>
            <div className="flex items-center justify-between gap-1 pt-0.5">
              {AURA_COLORS.map((c) => {
                const colorName = t(c.key);
                return (
                  <Button
                    key={c.hex}
                    variant="icon"
                    size="xs"
                    active={(currentAura.color || '#3B82F6') === c.hex}
                    title={colorName}
                    aria-label={colorName}
                    className="rounded-full p-0.5"
                    onClick={() => handleSetAuraColor(c.hex)}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-border-strong"
                      style={{ backgroundColor: c.hex }}
                    />
                  </Button>
                );
              })}
            </div>
          </div>
        </Popover>

        {/* 4. Quick Hide / Reveal */}
        <Tooltip content={isHidden ? t('map.tokenHiddenTip') : t('map.tokenVisibleTip')}>
          <Button
            variant={isHidden ? 'outline' : 'secondary'}
            size="xs"
            active={isHidden}
            className="rounded-pill"
            icon={
              isHidden ? (
                <EyeOff className="h-3 w-3 text-semantic-warning" />
              ) : (
                <Eye className="h-3 w-3 text-semantic-heal" />
              )
            }
            onClick={handleToggleHidden}
          >
            {isHidden ? t('map.tokenHidden') : t('map.tokenVisible')}
          </Button>
        </Tooltip>

        {/* 5. Token Forge */}
        <Tooltip content={t('map.tokenForgeTip')}>
          <Button
            variant="secondary"
            size="xs"
            className="rounded-pill"
            icon={<Sparkles className="h-3 w-3 text-accent" />}
            onClick={() => {
              const img = isStandalone
                ? standaloneToken?.avatarUrl || standaloneToken?.tokenUrl || null
                : combatant?.avatarUrl || combatant?.tokenUrl || null;
              const targetName = isStandalone
                ? getLocalizedName(standaloneToken, language) || t('map.tokenDefaultName')
                : getLocalizedName(combatant, language) || t('map.combatantDefaultName');
              const faction = isStandalone
                ? 'none'
                : combatant?.isPlayer
                ? 'ally-blue'
                : 'enemy';

              useTokenForgeStore.getState().openForge({
                initialImage: img,
                name: targetName,
                targetCombatantId: !isStandalone && combatant ? combatant.id : null,
                targetTokenId: isStandalone && standaloneToken ? standaloneToken.id : null,
                faction,
              });
            }}
          >
            {t('map.toolForge')}
          </Button>
        </Tooltip>

        {/* 6. Delete Token */}
        <Tooltip content={t('map.tokenDeleteTip')}>
          <Button
            variant="icon"
            size="xs"
            className="rounded-pill"
            aria-label={t('map.tokenDeleteTip')}
            onClick={handleDelete}
          >
            <Trash2 className="h-3 w-3 text-semantic-damage" />
          </Button>
        </Tooltip>

        {/* 7. Deselect / Close */}
        <Tooltip content={t('map.tokenDeselectTip')}>
          <Button
            variant="icon"
            size="xs"
            className="rounded-pill"
            aria-label={t('map.tokenDeselectTip')}
            onClick={onClose}
          >
            <X className="h-3 w-3" />
          </Button>
        </Tooltip>
      </Card>
    </div>
  );
}
