import { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Wind,
  Bed,
  AlertCircle,
  Shield,
  Sword,
  Flame,
  Skull,
  Users,
  Layers,
  Crosshair,
  Blocks,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { usePluginStore } from '../../store/pluginStore';
import {
  CategoryTab,
  CONDITIONS_2024,
  ACTIONS_2024,
  WEAPON_MASTERIES_2024,
  CLASSES_2024,
  SPECIES_2024,
  REST_DAMAGE_2024,
} from '../../data/rulesCheatSheetData';
import { Modal } from '../ui/Modal';
import { Tabs, TabItem } from '../ui/Tabs';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export {
  type CategoryTab,
  CONDITIONS_2024,
  ACTIONS_2024,
  WEAPON_MASTERIES_2024,
  CLASSES_2024,
  SPECIES_2024,
  REST_DAMAGE_2024,
};

interface RulesCheatSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesCheatSheetModal({ isOpen, onClose }: RulesCheatSheetModalProps) {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';
  const plugins = usePluginStore((s) => s.plugins);
  const [activeTab, setActiveTab] = useState<CategoryTab | 'plugins'>('conditions');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();

  const pluginRules = useMemo(() => {
    const out: Array<{ pluginName: string; title: string; summary: string }> = [];
    for (const p of plugins) {
      if (p.enabled && Array.isArray(p.rulesNotes)) {
        for (const r of p.rulesNotes) {
          out.push({ pluginName: p.name, title: r.title, summary: r.summary });
        }
      }
    }
    if (!q) return out;
    return out.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.pluginName.toLowerCase().includes(q)
    );
  }, [plugins, q]);

  const filteredConditions = useMemo(() => {
    if (!q) return CONDITIONS_2024;
    return CONDITIONS_2024.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q) ||
        c.descEn.toLowerCase().includes(q) ||
        c.effects.some((e) => e.toLowerCase().includes(q)) ||
        c.effectsEn.some((e) => e.toLowerCase().includes(q))
    );
  }, [q]);

  const filteredActions = useMemo(() => {
    if (!q) return ACTIONS_2024;
    return ACTIONS_2024.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.nameEn.toLowerCase().includes(q) ||
        a.desc.toLowerCase().includes(q) ||
        a.descEn.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q) ||
        a.details.some((d) => d.toLowerCase().includes(q)) ||
        a.detailsEn.some((d) => d.toLowerCase().includes(q)) ||
        (a.rule2024Note && a.rule2024Note.toLowerCase().includes(q)) ||
        (a.rule2024NoteEn && a.rule2024NoteEn.toLowerCase().includes(q))
    );
  }, [q]);

  const filteredMasteries = useMemo(() => {
    if (!q) return WEAPON_MASTERIES_2024;
    return WEAPON_MASTERIES_2024.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.weapons.toLowerCase().includes(q) ||
        m.weaponsEn.toLowerCase().includes(q) ||
        m.mechanics.toLowerCase().includes(q) ||
        m.mechanicsEn.toLowerCase().includes(q) ||
        m.tactics.toLowerCase().includes(q) ||
        m.tacticsEn.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredClasses = useMemo(() => {
    if (!q) return CLASSES_2024;
    return CLASSES_2024.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.primaryStat.toLowerCase().includes(q) ||
        c.primaryStatEn.toLowerCase().includes(q) ||
        c.saves.toLowerCase().includes(q) ||
        c.savesEn.toLowerCase().includes(q) ||
        c.spellcaster.toLowerCase().includes(q) ||
        c.spellcasterEn.toLowerCase().includes(q) ||
        c.highlights.some((h) => h.toLowerCase().includes(q)) ||
        c.highlightsEn.some((h) => h.toLowerCase().includes(q))
    );
  }, [q]);

  const filteredSpecies = useMemo(() => {
    if (!q) return SPECIES_2024;
    return SPECIES_2024.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.size.toLowerCase().includes(q) ||
        s.sizeEn.toLowerCase().includes(q) ||
        s.speed.toLowerCase().includes(q) ||
        s.speedEn.toLowerCase().includes(q) ||
        s.traits.some(
          (tr) =>
            tr.title.toLowerCase().includes(q) ||
            tr.titleEn.toLowerCase().includes(q) ||
            tr.desc.toLowerCase().includes(q) ||
            tr.descEn.toLowerCase().includes(q)
        )
    );
  }, [q]);

  const filteredRestDamage = useMemo(() => {
    if (!q) return REST_DAMAGE_2024;
    return REST_DAMAGE_2024.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.titleEn.toLowerCase().includes(q) ||
        r.desc.toLowerCase().includes(q) ||
        r.descEn.toLowerCase().includes(q) ||
        r.bullets.some((b) => b.toLowerCase().includes(q)) ||
        r.bulletsEn.some((b) => b.toLowerCase().includes(q))
    );
  }, [q]);

  const counts: Record<CategoryTab | 'plugins', number> = {
    conditions: filteredConditions.length,
    actions: filteredActions.length,
    mastery: filteredMasteries.length,
    classes: filteredClasses.length,
    species: filteredSpecies.length,
    rest_damage: filteredRestDamage.length,
    plugins: pluginRules.length,
  };

  const totalMatches =
    counts.conditions +
    counts.actions +
    counts.mastery +
    counts.classes +
    counts.species +
    counts.rest_damage +
    counts.plugins;

  const tabItems: TabItem<CategoryTab | 'plugins'>[] = [
    {
      id: 'conditions',
      label: t('rulesCheatSheet.tabConditions'),
      icon: <AlertCircle className="h-3.5 w-3.5" />,
      badge: q ? counts.conditions : undefined,
      title: t('rulesCheatSheet.tabConditions'),
    },
    {
      id: 'actions',
      label: t('rulesCheatSheet.tabActions'),
      icon: <Sword className="h-3.5 w-3.5" />,
      badge: q ? counts.actions : undefined,
      title: t('rulesCheatSheet.tabActions'),
    },
    {
      id: 'mastery',
      label: t('rulesCheatSheet.tabMastery'),
      icon: <Crosshair className="h-3.5 w-3.5" />,
      badge: q ? counts.mastery : undefined,
      title: t('rulesCheatSheet.tabMastery'),
    },
    {
      id: 'classes',
      label: t('rulesCheatSheet.tabClasses'),
      icon: <Shield className="h-3.5 w-3.5" />,
      badge: q ? counts.classes : undefined,
      title: t('rulesCheatSheet.tabClasses'),
    },
    {
      id: 'species',
      label: t('rulesCheatSheet.tabSpecies'),
      icon: <Users className="h-3.5 w-3.5" />,
      badge: q ? counts.species : undefined,
      title: t('rulesCheatSheet.tabSpecies'),
    },
    {
      id: 'rest_damage',
      label: t('rulesCheatSheet.tabRestDamage'),
      icon: <Bed className="h-3.5 w-3.5" />,
      badge: q ? counts.rest_damage : undefined,
      title: t('rulesCheatSheet.tabRestDamage'),
    },
    ...(pluginRules.length > 0
      ? [
          {
            id: 'plugins' as const,
            label: t('settings.pluginsTabLabel'),
            icon: <Blocks className="h-3.5 w-3.5" />,
            badge: pluginRules.length,
            title: t('settings.pluginsTitle'),
          },
        ]
      : []),
  ];

  const getRestDamageIcon = (category: string) => {
    switch (category) {
      case 'rest':
        return <Bed className="h-4 w-4 text-semantic-heal" />;
      case 'death':
        return <Skull className="h-4 w-4 text-semantic-damage" />;
      case 'damage_types':
        return <Flame className="h-4 w-4 text-semantic-warning" />;
      case 'defenses':
        return <Shield className="h-4 w-4 text-semantic-save" />;
      case 'cover':
        return <Layers className="h-4 w-4 text-accent" />;
      default:
        return <Wind className="h-4 w-4 text-semantic-magic" />;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      icon={<BookOpen className="h-4 w-4" />}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>{t('rulesCheatSheet.modalTitle')}</span>
          <Badge variant="accent" size="sm" className="font-mono">
            {t('rulesCheatSheet.offlineBadge')}
          </Badge>
        </div>
      }
      subtitle={t('rulesCheatSheet.modalSubtitle')}
      bodyClassName="p-0 flex flex-col overflow-hidden"
      footer={
        <div className="w-full flex items-center justify-between text-xs text-muted gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-semantic-heal shrink-0" />
            <span className="truncate">{t('rulesCheatSheet.footerOfflineNote')}</span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            title={t('rulesCheatSheet.closeTooltip')}
          >
            {t('common.close')}
          </Button>
        </div>
      }
    >
      {/* Navigation + Search */}
      <div className="p-3 border-b border-hairline bg-elevated/60 flex items-center justify-between gap-3 flex-wrap shrink-0">
        <Tabs
          items={tabItems}
          activeId={activeTab}
          onChange={setActiveTab}
          variant="segmented"
          size="xs"
        />

        <div className="min-w-[220px] max-w-xs flex-1">
          <Input
            icon={<Search className="h-3.5 w-3.5" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            placeholder={t('rulesCheatSheet.searchPlaceholder')}
          />
        </div>
      </div>

      {q && (
        <div className="px-5 py-1.5 bg-active border-b border-border-accent/40 flex items-center justify-between text-[11px] text-accent shrink-0">
          <span>
            {t('rulesCheatSheet.foundMatchesPrefix')}
            <strong className="font-mono tabular-nums">{totalMatches}</strong>{' '}
            {t('rulesCheatSheet.foundMatchesSuffix')}
          </span>
          {counts[activeTab] === 0 && totalMatches > 0 && (
            <span className="font-medium">{t('rulesCheatSheet.noMatchesInTab')}</span>
          )}
        </div>
      )}

      {/* Scrollable Content */}
      <div className="p-4 sm:p-5 overflow-y-auto flex-1 font-sans text-xs text-primary space-y-4">
        {activeTab === 'conditions' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredConditions.map((cond) => (
              <Card
                key={cond.nameEn}
                variant="subtle"
                className="p-3.5 space-y-2 hover:border-border-accent transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-accent flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{isRu ? cond.name : cond.nameEn}</span>
                  </h3>
                  <span className="text-[11px] text-muted font-mono">
                    ({isRu ? cond.nameEn : cond.name})
                  </span>
                </div>
                <p className="text-secondary text-[11px] leading-relaxed">
                  {isRu ? cond.desc : cond.descEn}
                </p>
                <ul className="space-y-1 pt-1.5 border-t border-hairline">
                  {(isRu ? cond.effects : cond.effectsEn).map((eff, i) => (
                    <li key={i} className="text-muted flex items-start gap-1.5 text-[11px]">
                      <span className="text-accent font-bold mt-0.5">•</span>
                      <span>{eff}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
            {filteredConditions.length === 0 && (
              <EmptyState
                compact
                title={t('rulesCheatSheet.emptyConditions', { query: search })}
                className="col-span-full"
              />
            )}
          </div>
        )}

        {activeTab === 'actions' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredActions.map((action) => {
                const badgeVariant =
                  action.type === 'Action'
                    ? 'accent'
                    : action.type === 'Bonus Action'
                    ? 'info'
                    : 'magic';
                const typeLabel =
                  action.type === 'Action'
                    ? t('rulesCheatSheet.actionTypeAction')
                    : action.type === 'Bonus Action'
                    ? t('rulesCheatSheet.actionTypeBonus')
                    : action.type === 'Reaction'
                    ? t('rulesCheatSheet.actionTypeReaction')
                    : t('rulesCheatSheet.actionTypeMovement');

                return (
                  <Card
                    key={action.nameEn}
                    variant="subtle"
                    className="p-3.5 space-y-2 hover:border-border-accent transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Sword className="h-4 w-4 text-accent shrink-0" />
                        <span className="font-semibold text-sm text-primary truncate">
                          {isRu ? action.name : action.nameEn}
                        </span>
                        <span className="text-[11px] text-muted font-mono shrink-0">
                          ({isRu ? action.nameEn : action.name})
                        </span>
                      </div>
                      <Badge variant={badgeVariant} size="sm" className="font-mono shrink-0">
                        {typeLabel}
                      </Badge>
                    </div>
                    <p className="text-secondary text-[11px] leading-relaxed">
                      {isRu ? action.desc : action.descEn}
                    </p>
                    <ul className="space-y-1 pt-1.5 border-t border-hairline">
                      {(isRu ? action.details : action.detailsEn).map((det, i) => (
                        <li key={i} className="text-muted flex items-start gap-1.5 text-[11px]">
                          <span className="text-accent font-bold mt-0.5">•</span>
                          <span>{det}</span>
                        </li>
                      ))}
                    </ul>
                    {action.rule2024Note && (
                      <div className="p-2 rounded bg-elevated border border-border-accent/40 text-[11px] text-secondary">
                        <strong className="text-accent">{t('rulesCheatSheet.update2024Colon')}</strong>{' '}
                        {isRu ? action.rule2024Note : (action.rule2024NoteEn || action.rule2024Note)}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
            {filteredActions.length === 0 && (
              <EmptyState
                compact
                title={t('rulesCheatSheet.emptyActions', { query: search })}
              />
            )}
          </div>
        )}

        {activeTab === 'mastery' && (
          <div className="space-y-3">
            <Card variant="subtle" className="p-3 border-border-accent/40 text-secondary text-[11px] flex items-center gap-2">
              <Crosshair className="h-4 w-4 text-accent shrink-0" />
              <span>
                <strong className="text-accent">{t('rulesCheatSheet.masteryBannerTitle')}</strong>{' '}
                {t('rulesCheatSheet.masteryBannerDesc')}
              </span>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredMasteries.map((wm) => (
                <Card
                  key={wm.nameEn}
                  variant="subtle"
                  className="p-3.5 space-y-2 hover:border-border-accent transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm text-accent flex items-center gap-1.5">
                      <Sword className="h-4 w-4 shrink-0" />
                      <span>{isRu ? wm.name : wm.nameEn}</span>
                      <span className="text-[11px] text-muted font-mono">
                        ({isRu ? wm.nameEn : wm.name})
                      </span>
                    </h3>
                    {wm.saveDC && (
                      <Badge variant="damage" size="sm" className="font-mono">
                        {isRu ? wm.saveDC : (wm.saveDCEn || wm.saveDC)}
                      </Badge>
                    )}
                  </div>
                  <div className="text-[11px] text-muted font-mono bg-elevated border border-hairline px-2 py-1 rounded">
                    <strong>{t('rulesCheatSheet.weaponsColon')}</strong>{' '}
                    {isRu ? wm.weapons : wm.weaponsEn}
                  </div>
                  <div className="space-y-1 text-[11px] text-secondary leading-relaxed">
                    <p>
                      <strong className="text-primary">{t('rulesCheatSheet.mechanicsColon')}</strong>{' '}
                      {isRu ? wm.mechanics : wm.mechanicsEn}
                    </p>
                    <p className="text-muted">
                      <strong className="text-accent">{t('rulesCheatSheet.tacticsColon')}</strong>{' '}
                      {isRu ? wm.tactics : wm.tacticsEn}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
            {filteredMasteries.length === 0 && (
              <EmptyState
                compact
                title={t('rulesCheatSheet.emptyMasteries', { query: search })}
              />
            )}
          </div>
        )}

        {activeTab === 'classes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredClasses.map((cls) => (
              <Card
                key={cls.nameEn}
                variant="subtle"
                className="p-3.5 space-y-2 hover:border-border-accent transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-accent flex items-center gap-1.5">
                    <Shield className="h-4 w-4 shrink-0" />
                    <span>{isRu ? cls.name : cls.nameEn}</span>
                    <span className="text-[11px] text-muted font-mono">
                      ({isRu ? cls.nameEn : cls.name})
                    </span>
                  </h3>
                  <Badge variant="accent" size="sm" className="font-mono">
                    {t('rulesCheatSheet.hitDieColon')} {cls.hitDie}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-secondary bg-elevated border border-hairline p-2 rounded">
                  <div>
                    <span className="text-muted">{t('rulesCheatSheet.primaryStatColon')}</span>{' '}
                    <strong>{isRu ? cls.primaryStat : cls.primaryStatEn}</strong>
                  </div>
                  <div>
                    <span className="text-muted">{t('rulesCheatSheet.savesColon')}</span>{' '}
                    <strong>{isRu ? cls.saves : cls.savesEn}</strong>
                  </div>
                  <div>
                    <span className="text-muted">{t('rulesCheatSheet.spellcastingColon')}</span>{' '}
                    <strong>{isRu ? cls.spellcaster : cls.spellcasterEn}</strong>
                  </div>
                  <div>
                    <span className="text-muted">{t('rulesCheatSheet.masteriesColon')}</span>{' '}
                    <strong>{isRu ? cls.masteries : cls.masteriesEn}</strong>
                  </div>
                </div>

                <ul className="space-y-1 pt-1 border-t border-hairline">
                  {(isRu ? cls.highlights : cls.highlightsEn).map((hl, i) => (
                    <li key={i} className="text-muted flex items-start gap-1.5 text-[11px]">
                      <span className="text-accent font-bold mt-0.5">•</span>
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
            {filteredClasses.length === 0 && (
              <EmptyState
                compact
                title={t('rulesCheatSheet.emptyClasses', { query: search })}
                className="col-span-full"
              />
            )}
          </div>
        )}

        {activeTab === 'species' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSpecies.map((sp) => (
              <Card
                key={sp.nameEn}
                variant="subtle"
                className="p-3.5 space-y-2 hover:border-border-accent transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-accent flex items-center gap-1.5">
                    <Users className="h-4 w-4 shrink-0" />
                    <span>{isRu ? sp.name : sp.nameEn}</span>
                    <span className="text-[11px] text-muted font-mono">
                      ({isRu ? sp.nameEn : sp.name})
                    </span>
                  </h3>
                  <Badge variant="neutral" size="sm" className="font-mono">
                    {isRu ? sp.speed : sp.speedEn}
                  </Badge>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-muted bg-elevated border border-hairline px-2 py-1 rounded flex-wrap">
                  <div>
                    {t('rulesCheatSheet.sizeColon')}{' '}
                    <strong className="text-primary">{isRu ? sp.size : sp.sizeEn}</strong>
                  </div>
                  <div>
                    {t('rulesCheatSheet.darkvisionColon')}{' '}
                    <strong className="text-primary">{isRu ? sp.darkvision : sp.darkvisionEn}</strong>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-hairline">
                  {sp.traits.map((tr, i) => (
                    <div key={i} className="text-[11px]">
                      <strong className="text-accent">{isRu ? tr.title : tr.titleEn}:</strong>{' '}
                      <span className="text-muted">{isRu ? tr.desc : tr.descEn}</span>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
            {filteredSpecies.length === 0 && (
              <EmptyState
                compact
                title={t('rulesCheatSheet.emptySpecies', { query: search })}
                className="col-span-full"
              />
            )}
          </div>
        )}

        {activeTab === 'rest_damage' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredRestDamage.map((item, idx) => (
                <Card
                  key={idx}
                  variant="subtle"
                  className="p-3.5 space-y-2 hover:border-border-accent transition-colors"
                >
                  <h3 className="font-semibold text-sm text-primary flex items-center gap-1.5">
                    {getRestDamageIcon(item.category)}
                    <span>{isRu ? item.title : item.titleEn}</span>
                  </h3>
                  <p className="text-secondary text-[11px] leading-relaxed">
                    {isRu ? item.desc : item.descEn}
                  </p>
                  <ul className="space-y-1 pt-1.5 border-t border-hairline">
                    {(isRu ? item.bullets : item.bulletsEn).map((b, i) => (
                      <li key={i} className="text-muted flex items-start gap-1.5 text-[11px]">
                        <span className="text-accent font-bold mt-0.5">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
            {filteredRestDamage.length === 0 && (
              <EmptyState
                compact
                title={t('rulesCheatSheet.emptyRestDamage', { query: search })}
              />
            )}
          </div>
        )}

        {activeTab === 'plugins' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pluginRules.map((rule, idx) => (
              <Card
                key={`${rule.pluginName}-${idx}`}
                variant="subtle"
                className="p-3.5 space-y-2 hover:border-border-accent transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-primary m-0">{rule.title}</h3>
                  <Badge variant="neutral" size="sm" value={rule.pluginName} />
                </div>
                <p className="text-secondary text-xs leading-relaxed m-0">{rule.summary}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
