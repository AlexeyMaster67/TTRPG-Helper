import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Shield,
  Heart,
  Zap,
  Sparkles,
  Swords,
  Image as ImageIcon,
  Footprints,
  AlertTriangle,
} from 'lucide-react';
import { CreatureSize, CREATURE_SIZE_SCALE } from '../../types/dnd5e';
import { MonsterAction, ParsedMonster } from '../../types/database';
import { useCombatStore } from '../../store/combatStore';
import { getTranslation, useTranslation } from '../../i18n';
import { localizeCreatureType } from '../../utils/textUtils';
import { homebrewService, getProficiencyBonusByCr } from '../../services/homebrewService';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SectionHeader,
  Select,
  Tabs,
  TabItem,
} from '../ui';

interface HomebrewMonsterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (monster: ParsedMonster) => void;
  initialData?: Partial<ParsedMonster>;
}

type HomebrewTab = 'basics' | 'stats' | 'actions';

const CREATURE_TYPE_KEYS = [
  'humanoid',
  'undead',
  'monstrosity',
  'dragon',
  'beast',
  'fiend',
  'aberration',
  'elemental',
  'giant',
  'fey',
  'construct',
  'celestial',
  'ooze',
  'plant',
] as const;

const SIZE_IDS: CreatureSize[] = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];

const CR_OPTIONS = [
  '0', '1/8', '1/4', '1/2', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23',
  '24', '25', '26', '27', '28', '29', '30',
];

const DAMAGE_TYPE_KEYS = [
  'Slashing',
  'Piercing',
  'Bludgeoning',
  'Fire',
  'Cold',
  'Lightning',
  'Poison',
  'Acid',
  'Psychic',
  'Necrotic',
  'Radiant',
  'Force',
  'Thunder',
] as const;

function calcMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

function formatMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

function estimateHpFromFormula(formula: string): number | null {
  const clean = formula.trim().replace(/\s+/g, '');
  const match = clean.match(/^(\d+)d(\d+)(?:([+-])(\d+))?$/i);
  if (!match) return null;
  const count = parseInt(match[1], 10);
  const die = parseInt(match[2], 10);
  const sign = match[3] === '-' ? -1 : 1;
  const bonus = match[4] ? parseInt(match[4], 10) * sign : 0;
  const avgPerDie = (die + 1) / 2;
  return Math.floor(count * avgPerDie + bonus);
}

function normalizeCreatureTypeKey(raw?: string | null): string {
  if (!raw) return 'monstrosity';
  const enLower = localizeCreatureType(raw, 'en').toLowerCase().trim();
  const found = CREATURE_TYPE_KEYS.find((k) => enLower.includes(k));
  return found || 'monstrosity';
}

export function HomebrewMonsterModal({
  isOpen,
  onClose,
  onCreated,
  initialData,
}: HomebrewMonsterModalProps) {
  const { t, language } = useTranslation();
  const addCombatant = useCombatStore((s) => s.addCombatant);

  const [activeTab, setActiveTab] = useState<HomebrewTab>('basics');

  const [nameRu, setNameRu] = useState(initialData?.name_ru || '');
  const [nameEn, setNameEn] = useState(initialData?.name_en || '');
  const [size, setSize] = useState<CreatureSize>((initialData?.size as CreatureSize) || 'Medium');
  const [creatureType, setCreatureType] = useState(
    normalizeCreatureTypeKey(initialData?.creature_type || initialData?.creature_type_ru)
  );
  const [alignment, setAlignment] = useState(
    initialData?.alignment || t('homebrewModal.defaultAlignment')
  );
  const [cr, setCr] = useState(initialData?.cr || '1');

  const [ac, setAc] = useState(initialData?.ac ?? 12);
  const [hpAverage, setHpAverage] = useState(initialData?.hp_average ?? 22);
  const [hpFormula, setHpFormula] = useState(initialData?.hp_formula || '4d8 + 4');
  const [speed, setSpeed] = useState(initialData?.speed || t('homebrewModal.defaultSpeed'));
  const [tokenUrl, setTokenUrl] = useState(
    (initialData as any)?.token_url || (initialData as any)?.avatarUrl || ''
  );

  const [str, setStr] = useState(initialData?.str ?? 10);
  const [dex, setDex] = useState(initialData?.dex ?? 10);
  const [con, setCon] = useState(initialData?.con ?? 10);
  const [intellect, setIntellect] = useState(initialData?.intellect ?? 10);
  const [wis, setWis] = useState(initialData?.wis ?? 10);
  const [cha, setCha] = useState(initialData?.cha ?? 10);

  const [actions, setActions] = useState<MonsterAction[]>(
    initialData?.actions && initialData.actions.length > 0
      ? initialData.actions
      : [
          {
            name: t('homebrewModal.defaultClawName'),
            attack_bonus: 4,
            damage_dice: '1d8 + 2',
            damage_bonus: 2,
            damage_type: 'Slashing',
            desc: t('homebrewModal.defaultClawDesc'),
          },
        ]
  );

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab('basics');
      setNameRu(initialData?.name_ru || '');
      setNameEn(initialData?.name_en || '');
      setSize((initialData?.size as CreatureSize) || 'Medium');
      setCreatureType(
        normalizeCreatureTypeKey(initialData?.creature_type || initialData?.creature_type_ru)
      );
      setAlignment(initialData?.alignment || t('homebrewModal.defaultAlignment'));
      setCr(initialData?.cr || '1');
      setAc(initialData?.ac ?? 12);
      setHpAverage(initialData?.hp_average ?? 22);
      setHpFormula(initialData?.hp_formula || '4d8 + 4');
      setSpeed(initialData?.speed || t('homebrewModal.defaultSpeed'));
      setTokenUrl((initialData as any)?.token_url || (initialData as any)?.avatarUrl || '');
      setStr(initialData?.str ?? 10);
      setDex(initialData?.dex ?? 10);
      setCon(initialData?.con ?? 10);
      setIntellect(initialData?.intellect ?? 10);
      setWis(initialData?.wis ?? 10);
      setCha(initialData?.cha ?? 10);
      setActions(
        initialData?.actions && initialData.actions.length > 0
          ? initialData.actions.map((a) => ({ ...a }))
          : [
              {
                name: t('homebrewModal.defaultClawName'),
                attack_bonus: 4,
                damage_dice: '1d8 + 2',
                damage_bonus: 2,
                damage_type: 'Slashing',
                desc: t('homebrewModal.defaultClawDesc'),
              },
            ]
      );
      setErrorMessage(null);
    }
  }, [isOpen, initialData, t]);

  const strMod = calcMod(str);
  const dexMod = calcMod(dex);
  const conMod = calcMod(con);
  const intMod = calcMod(intellect);
  const wisMod = calcMod(wis);
  const chaMod = calcMod(cha);
  const pb = getProficiencyBonusByCr(cr);

  const sizeOptions = useMemo(
    () =>
      SIZE_IDS.map((id) => ({
        value: id,
        label: t(`homebrewModal.size${id}`),
      })),
    [t]
  );

  const typeOptions = useMemo(
    () =>
      CREATURE_TYPE_KEYS.map((key) => ({
        value: key,
        label: localizeCreatureType(key, language),
      })),
    [language]
  );

  const crOptions = useMemo(
    () =>
      CR_OPTIONS.map((c) => ({
        value: c,
        label: t('homebrewModal.crOptionLabel', {
          cr: c,
          pb: getProficiencyBonusByCr(c),
        }),
      })),
    [t]
  );

  const damageTypeOptions = useMemo(
    () =>
      DAMAGE_TYPE_KEYS.map((d) => ({
        value: d,
        label: t(`homebrewModal.dmg${d}`),
      })),
    [t]
  );

  const tabItems: TabItem<HomebrewTab>[] = useMemo(
    () => [
      { id: 'basics', label: t('homebrewModal.tabBasics'), icon: <Sparkles className="h-3.5 w-3.5" /> },
      { id: 'stats', label: t('homebrewModal.tabStats'), icon: <Shield className="h-3.5 w-3.5" /> },
      {
        id: 'actions',
        label: t('homebrewModal.tabActions'),
        icon: <Swords className="h-3.5 w-3.5" />,
        badge: actions.length,
      },
    ],
    [t, actions.length]
  );

  const handleHpFormulaChange = (val: string) => {
    setHpFormula(val);
    const est = estimateHpFromFormula(val);
    if (est !== null && est > 0) {
      setHpAverage(est);
    }
  };

  const handleAddAction = () => {
    const defaultBonus = pb + Math.max(strMod, dexMod);
    const defaultDice = `1d8 + ${Math.max(1, Math.max(strMod, dexMod))}`;
    setActions((prev) => [
      ...prev,
      {
        name: t('homebrewModal.newAttackName', { index: prev.length + 1 }),
        attack_bonus: defaultBonus,
        damage_dice: defaultDice,
        damage_bonus: Math.max(strMod, dexMod),
        damage_type: 'Slashing',
        desc: t('homebrewModal.newAttackDesc', { bonus: defaultBonus, dice: defaultDice }),
      },
    ]);
  };

  const handleUpdateAction = (index: number, updates: Partial<MonsterAction>) => {
    setActions((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updates };
      return copy;
    });
  };

  const handleRemoveAction = (index: number) => {
    setActions((prev) => prev.filter((_, i) => i !== index));
  };

  const constructMonster = (): ParsedMonster => {
    const cleanRu = nameRu.trim() || nameEn.trim() || t('homebrewModal.unnamedCreature');
    const cleanEn = nameEn.trim() || cleanRu;
    const sizeRuLabel = getTranslation('ru', `homebrewModal.size${size}`).split(' ')[0] || size;
    const typeRuLabel = localizeCreatureType(creatureType, 'ru');

    const monsterId =
      initialData?.id && initialData.id.startsWith('custom-')
        ? initialData.id
        : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    return {
      id: monsterId,
      name_ru: cleanRu,
      name_en: cleanEn,
      size,
      size_ru: sizeRuLabel,
      creature_type: creatureType,
      creature_type_ru: typeRuLabel,
      alignment,
      ac: Number(ac) || 10,
      hp_average: Number(hpAverage) || 10,
      hp_formula: hpFormula.trim() || `${Number(hpAverage) || 10}`,
      speed: speed.trim() || t('homebrewModal.defaultSpeed'),
      init_bonus: dexMod,
      passive_init: 10 + dexMod,
      cr: String(cr),
      pb,
      str,
      dex,
      con,
      intellect,
      wis,
      cha,
      saves: initialData?.saves ? { ...initialData.saves } : {},
      skills: initialData?.skills ? { ...initialData.skills } : {},
      damage_vulnerabilities: initialData?.damage_vulnerabilities || '',
      damage_resistances: initialData?.damage_resistances || '',
      damage_immunities: initialData?.damage_immunities || '',
      condition_immunities: initialData?.condition_immunities || '',
      senses:
        initialData?.senses || t('homebrewModal.defaultSenses', { value: 10 + wisMod }),
      languages: initialData?.languages || t('homebrewModal.defaultLanguages'),
      traits: initialData?.traits ? initialData.traits.map((tr) => ({ ...tr })) : [],
      actions: actions.map((a) => ({
        ...a,
        attack_bonus: Number(a.attack_bonus) || 0,
        damage_dice: a.damage_dice || '1d8',
      })),
      bonus_actions: initialData?.bonus_actions
        ? initialData.bonus_actions.map((b) => ({ ...b }))
        : [],
      reactions: initialData?.reactions ? initialData.reactions.map((r) => ({ ...r })) : [],
      legendary_actions: initialData?.legendary_actions
        ? initialData.legendary_actions.map((l) => ({ ...l }))
        : [],
      spells: initialData?.spells ? [...initialData.spells] : [],
      source: t('homebrewModal.customSourceLabel'),
      is_srd: false,
      is_custom: true,
      token_url: tokenUrl.trim() || undefined,
    };
  };

  const handleSaveToBestiary = async () => {
    if (!nameRu.trim() && !nameEn.trim()) {
      setErrorMessage(t('homebrewModal.errorNameRequired'));
      setActiveTab('basics');
      return;
    }
    setErrorMessage(null);

    const monster = constructMonster();
    await homebrewService.saveCustomMonster(monster);
    if (onCreated) onCreated(monster);
    onClose();
  };

  const handleAddToCombatNow = async () => {
    if (!nameRu.trim() && !nameEn.trim()) {
      setErrorMessage(t('homebrewModal.errorNameRequired'));
      setActiveTab('basics');
      return;
    }
    setErrorMessage(null);

    const monster = constructMonster();
    await homebrewService.saveCustomMonster(monster);

    const d20 = Math.floor(Math.random() * 20) + 1;
    const rolledInit = d20 + dexMod;

    addCombatant({
      name: monster.name_en || monster.name_ru,
      nameRu: monster.name_ru || monster.name_en,
      cr: monster.cr,
      creatureType: localizeCreatureType(monster.creature_type || monster.creature_type_ru, language),
      size: monster.size as CreatureSize,
      tokenScale: CREATURE_SIZE_SCALE[monster.size as CreatureSize] || 1.0,
      tokenUrl: monster.token_url,
      avatarUrl: monster.token_url,
      hp: monster.hp_average,
      maxHp: monster.hp_average,
      ac: monster.ac,
      initiative: rolledInit,
      initBonus: dexMod,
      speed: monster.speed,
      color: '#C5A059',
      statblock: monster,
    });

    if (onCreated) onCreated(monster);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      icon={<Sparkles className="h-4 w-4 text-accent" />}
      title={
        <div className="flex items-center gap-2">
          <span>
            {initialData?.id ? t('homebrewModal.editTitle') : t('homebrewModal.createTitle')}
          </span>
          <Badge variant="accent" size="sm" className="font-mono">
            D&amp;D 2024
          </Badge>
        </div>
      }
      subtitle={t('homebrewModal.subtitle')}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t('homebrewModal.cancel')}
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleSaveToBestiary}>
              {t('homebrewModal.saveToBestiary')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Zap className="h-3.5 w-3.5" />}
              onClick={handleAddToCombatNow}
            >
              {t('homebrewModal.addToCombatNow')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4 text-xs">
        {errorMessage && (
          <div className="flex items-center gap-2 rounded-lg border border-semantic-damage/60 bg-semantic-damage/10 px-3 py-2 text-xs font-semibold text-semantic-damage">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <Tabs
          variant="underline"
          items={tabItems}
          activeId={activeTab}
          onChange={setActiveTab}
        />

        {activeTab === 'basics' && (
          <Card variant="subtle" className="space-y-4">
            <SectionHeader
              title={t('homebrewModal.basicInfo')}
              icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-secondary">
                  {t('homebrewModal.nameRuLabel')} <span className="text-semantic-damage">*</span>
                </label>
                <Input
                  type="text"
                  value={nameRu}
                  onChange={(e) => setNameRu(e.target.value)}
                  placeholder={t('homebrewModal.nameRuPlaceholder')}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-secondary">
                  {t('homebrewModal.nameEnLabel')}
                </label>
                <Input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder={t('homebrewModal.nameEnPlaceholder')}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {t('homebrewModal.size')}
                </label>
                <Select
                  value={size}
                  onChange={(e) => setSize(e.target.value as CreatureSize)}
                  options={sizeOptions}
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {t('homebrewModal.type')}
                </label>
                <Select
                  value={creatureType}
                  onChange={(e) => setCreatureType(e.target.value)}
                  options={typeOptions}
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {t('homebrewModal.cr')}
                </label>
                <Select
                  value={cr}
                  onChange={(e) => setCr(e.target.value)}
                  options={crOptions}
                  className="font-mono font-semibold text-accent"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {t('homebrewModal.alignment')}
                </label>
                <Input
                  type="text"
                  value={alignment}
                  onChange={(e) => setAlignment(e.target.value)}
                  placeholder={t('homebrewModal.defaultAlignment')}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-hairline bg-canvas">
                {tokenUrl ? (
                  <img
                    src={tokenUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <ImageIcon className="h-5 w-5 text-dim" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {t('homebrewModal.tokenUrlLabel')}
                </label>
                <Input
                  type="text"
                  value={tokenUrl}
                  onChange={(e) => setTokenUrl(e.target.value)}
                  placeholder={t('homebrewModal.tokenUrlPlaceholder')}
                />
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-4">
            <Card variant="subtle" className="space-y-3">
              <SectionHeader
                title={t('homebrewModal.combatStatsToken')}
                icon={<Shield className="h-3.5 w-3.5 text-accent" />}
              />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                    <Shield className="h-3 w-3 text-accent" />
                    <span>{t('homebrewModal.ac')}</span>
                  </label>
                  <Input
                    type="number"
                    numeric
                    min={1}
                    max={30}
                    value={ac}
                    onChange={(e) => setAc(parseInt(e.target.value, 10) || 10)}
                    className="font-bold"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                    <Heart className="h-3 w-3 text-semantic-damage" />
                    <span>{t('homebrewModal.hp')}</span>
                  </label>
                  <Input
                    type="number"
                    numeric
                    min={1}
                    value={hpAverage}
                    onChange={(e) => setHpAverage(parseInt(e.target.value, 10) || 10)}
                    className="font-bold text-semantic-heal"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                    {t('homebrewModal.hitDice')}
                  </label>
                  <Input
                    type="text"
                    value={hpFormula}
                    onChange={(e) => handleHpFormulaChange(e.target.value)}
                    placeholder="10d10 + 40"
                    className="font-mono text-accent"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                    <Footprints className="h-3 w-3 text-semantic-save" />
                    <span>{t('homebrewModal.speed')}</span>
                  </label>
                  <Input
                    type="text"
                    value={speed}
                    onChange={(e) => setSpeed(e.target.value)}
                    placeholder={t('homebrewModal.speedPlaceholder')}
                  />
                </div>
              </div>
            </Card>

            <Card variant="subtle" className="space-y-3">
              <SectionHeader
                title={t('homebrewModal.abilitiesModifiers')}
                icon={<Zap className="h-3.5 w-3.5 text-accent" />}
                action={
                  <div className="flex items-center gap-2 font-mono text-[11px] text-secondary">
                    <span>
                      {t('homebrewModal.initiativeShort')}{' '}
                      <strong className="text-accent">{formatMod(dexMod)}</strong>
                    </span>
                    <span className="text-dim">•</span>
                    <span>
                      {t('homebrewModal.pbShort')} <strong className="text-accent">+{pb}</strong>
                    </span>
                  </div>
                }
              />

              <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                {[
                  { label: t('statblock.str'), score: str, mod: strMod, set: setStr },
                  { label: t('statblock.dex'), score: dex, mod: dexMod, set: setDex },
                  { label: t('statblock.con'), score: con, mod: conMod, set: setCon },
                  { label: t('statblock.int'), score: intellect, mod: intMod, set: setIntellect },
                  { label: t('statblock.wis'), score: wis, mod: wisMod, set: setWis },
                  { label: t('statblock.cha'), score: cha, mod: chaMod, set: setCha },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="flex flex-col items-center gap-1.5 rounded-lg border border-hairline bg-canvas p-2.5"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      {s.label}
                    </span>
                    <Input
                      type="number"
                      numeric
                      min={1}
                      max={30}
                      value={s.score}
                      onChange={(e) => s.set(parseInt(e.target.value, 10) || 10)}
                      className="h-7 px-1 text-center font-bold"
                    />
                    <Badge variant="accent" size="sm" className="font-mono font-bold">
                      {formatMod(s.mod)}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'actions' && (
          <Card variant="subtle" className="space-y-3">
            <SectionHeader
              title={t('homebrewModal.actionsHeading', { count: actions.length })}
              icon={<Swords className="h-3.5 w-3.5 text-accent" />}
              action={
                <Button
                  variant="outline"
                  size="xs"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={handleAddAction}
                >
                  {t('homebrewModal.addAttackBtn')}
                </Button>
              }
            />

            {actions.length === 0 ? (
              <EmptyState
                compact
                icon={<Swords className="h-6 w-6 text-muted" />}
                title={t('homebrewModal.noActionsYet')}
              />
            ) : (
              <div className="space-y-2.5">
                {actions.map((act, idx) => (
                  <div
                    key={idx}
                    className="space-y-2.5 rounded-lg border border-hairline bg-canvas p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        type="text"
                        value={act.name}
                        onChange={(e) => handleUpdateAction(idx, { name: e.target.value })}
                        placeholder={t('homebrewModal.attackNamePlaceholder')}
                        className="font-semibold"
                      />
                      <Button
                        variant="icon"
                        size="sm"
                        onClick={() => handleRemoveAction(idx)}
                        title={t('homebrewModal.removeActionTitle')}
                        className="text-muted hover:text-semantic-damage"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                          {t('homebrewModal.attackBonusLabel')}
                        </label>
                        <Input
                          type="number"
                          numeric
                          value={act.attack_bonus ?? 0}
                          onChange={(e) =>
                            handleUpdateAction(idx, {
                              attack_bonus: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="font-bold text-accent"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                          {t('homebrewModal.damageDiceLabel')}
                        </label>
                        <Input
                          type="text"
                          value={act.damage_dice || '1d8'}
                          onChange={(e) =>
                            handleUpdateAction(idx, { damage_dice: e.target.value })
                          }
                          placeholder="2d8 + 4"
                          className="font-mono text-semantic-heal"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
                          {t('homebrewModal.damageTypeLabel')}
                        </label>
                        <Select
                          value={act.damage_type || 'Slashing'}
                          onChange={(e) =>
                            handleUpdateAction(idx, { damage_type: e.target.value })
                          }
                          options={damageTypeOptions}
                        />
                      </div>
                    </div>

                    <Input
                      type="text"
                      value={act.desc || ''}
                      onChange={(e) => handleUpdateAction(idx, { desc: e.target.value })}
                      placeholder={t('homebrewModal.actionDescPlaceholder')}
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </Modal>
  );
}
