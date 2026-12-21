import { useState } from 'react';
import {
  User,
  RefreshCw,
  Plus,
  Copy,
  Check,
  Shield,
  Heart,
  Swords,
} from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { useTranslation } from '../../i18n';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { SectionHeader } from '../ui/SectionHeader';

export interface LocalizedOption {
  id: string;
  ru: string;
  en: string;
}

export interface GeneratedNpc {
  nameRu: string;
  nameEn: string;
  raceRu: string;
  raceEn: string;
  raceId: string;
  occupationRu: string;
  occupationEn: string;
  occupationId: string;
  personalityRu: string;
  personalityEn: string;
  secretRu: string;
  secretEn: string;
  mannerismRu: string;
  mannerismEn: string;
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
  ac: number;
  hp: number;
  speedRu: string;
  speedEn: string;
  attackNameRu: string;
  attackNameEn: string;
  attackBonus: number;
  damageDice: string;
}

export const NPC_RACES: LocalizedOption[] = [
  { id: 'human', ru: 'Человек', en: 'Human' },
  { id: 'wood_elf', ru: 'Лесной эльф', en: 'Wood Elf' },
  { id: 'high_elf', ru: 'Высший эльф', en: 'High Elf' },
  { id: 'mountain_dwarf', ru: 'Горный дварф', en: 'Mountain Dwarf' },
  { id: 'hill_dwarf', ru: 'Холмовой дварф', en: 'Hill Dwarf' },
  { id: 'lightfoot_halfling', ru: 'Легконогий полурослик', en: 'Lightfoot Halfling' },
  { id: 'rock_gnome', ru: 'Скальный гном', en: 'Rock Gnome' },
  { id: 'tiefling', ru: 'Тифлинг', en: 'Tiefling' },
  { id: 'dragonborn', ru: 'Драконорождённый', en: 'Dragonborn' },
  { id: 'half_orc', ru: 'Полуорк', en: 'Half-Orc' },
];

export const NPC_OCCUPATIONS: LocalizedOption[] = [
  { id: 'innkeeper', ru: 'Трактирщик', en: 'Innkeeper' },
  { id: 'gate_guard', ru: 'Стражник ворот', en: 'Gate Guard' },
  { id: 'blacksmith', ru: 'Кузнец', en: 'Blacksmith' },
  { id: 'alchemist', ru: 'Алхимик', en: 'Alchemist' },
  { id: 'pickpocket', ru: 'Карманник', en: 'Pickpocket' },
  { id: 'mercenary', ru: 'Наёмник', en: 'Mercenary' },
  { id: 'priest', ru: 'Жрец местного храма', en: 'Temple Priest' },
  { id: 'merchant', ru: 'Странствующий купец', en: 'Traveling Merchant' },
  { id: 'town_crier', ru: 'Городской глашатай', en: 'Town Crier' },
  { id: 'fisherman', ru: 'Рыбак', en: 'Fisherman' },
  { id: 'librarian', ru: 'Библиотекарь', en: 'Librarian' },
  { id: 'smuggler', ru: 'Контрабандист', en: 'Smuggler' },
  { id: 'trapper', ru: 'Егерь', en: 'Trapper' },
  { id: 'healer', ru: 'Лекарь', en: 'Healer' },
  { id: 'weaver', ru: 'Ткач', en: 'Weaver' },
];

export const NPC_PERSONALITIES: { ru: string; en: string }[] = [
  {
    ru: 'Вечно подозрительный, прищуривается при разговоре',
    en: 'Always suspicious, constantly squints while talking',
  },
  {
    ru: 'Невероятно щедрый и добродушный, угощает всех элем',
    en: 'Incredibly generous and good-natured, offers ale to everyone',
  },
  {
    ru: 'Говорит быстро и постоянно перебивает собеседника',
    en: 'Speaks rapidly and frequently interrupts others',
  },
  {
    ru: 'Хладнокровный и немногословный, отвечает односложно',
    en: 'Cold-blooded and reserved, answers in monosyllables',
  },
  {
    ru: 'Хвастается былыми подвигами, приукрашивая правду',
    en: 'Boasts of past deeds, embellishing the truth',
  },
  {
    ru: 'Нервный, постоянно оглядывается по сторонам',
    en: 'Jumpy and nervous, constantly glancing around',
  },
  {
    ru: 'Философски относится к любым бедам: «Такова воля богов»',
    en: 'Philosophical about hardship: "Such is the will of the gods"',
  },
  {
    ru: 'Жадный до каждой медной монеты, торгуется до последнего',
    en: 'Penny-pincher down to every copper, haggles aggressively',
  },
  {
    ru: 'Искренне восхищается искателями приключений',
    en: 'Genuinely looks up to and admires adventurers',
  },
  {
    ru: 'Мрачный фаталист, уверенный в скором конце света',
    en: 'Grim fatalist, utterly convinced the world is ending soon',
  },
];

export const NPC_SECRETS: { ru: string; en: string }[] = [
  {
    ru: 'Тайно работает осведомителем местной гильдии воров',
    en: 'Secretly works as an informant for the local thieves guild',
  },
  {
    ru: 'Задолжал крупную сумму жестокому ростовщику',
    en: 'Owes a staggering debt to a ruthless moneylender',
  },
  {
    ru: 'Хранит под половицей старинный проклятый амулет',
    en: 'Hides an ancient cursed amulet beneath the floorboards',
  },
  {
    ru: 'Сбежавший дворянин, скрывающийся под чужим именем',
    en: 'A runaway noble living under a false alias',
  },
  {
    ru: 'Знает тайный проход в городскую канализацию под таверной',
    en: 'Knows a hidden passageway to the city sewers under the cellar',
  },
  {
    ru: 'Видел прошлой ночью подозрительных культистов у руин',
    en: 'Spotted suspicious cultists near the ruined chapel last night',
  },
  {
    ru: 'Отравил своего бывшего партнёра из-за золота',
    en: 'Poisoned a former business partner over a stash of gold',
  },
  {
    ru: 'Ищет пропавшего брата, ушедшего в подземелье',
    en: 'Searching desperately for a brother lost in the dungeon depths',
  },
  {
    ru: 'Является тайным культистом, но мечтает порвать с сектой',
    en: 'Secret cult initiate yearning to break free from the sect',
  },
  {
    ru: 'Прячет в подвале раненого дезертира',
    en: 'Harboring an injured army deserter in the basement',
  },
];

export const NPC_MANNERISMS: { ru: string; en: string }[] = [
  {
    ru: 'Хриплый прокуренный бас',
    en: 'Gruff, raspy gravelly voice',
  },
  {
    ru: 'Говорит полушёпотом, словно выдаёт великую тайну',
    en: 'Speaks in a conspiratorial half-whisper as if sharing secrets',
  },
  {
    ru: 'Часто покашливает в кулак перед тем, как ответить',
    en: 'Clears throat into a fist before answering any question',
  },
  {
    ru: 'Потирает шрам на подбородке во время раздумий',
    en: 'Absentmindedly rubs a scar on the chin while thinking',
  },
  {
    ru: 'Постоянно крутит в пальцах медную монетку',
    en: 'Constantly flips a copper coin through nimble fingers',
  },
  {
    ru: 'Улыбается не к месту широкой и жутковатой улыбкой',
    en: 'Smiles with an unsettlingly wide, misplaced grin',
  },
  {
    ru: 'Заикается на сложных словах',
    en: 'Stutters whenever reaching multisyllable words',
  },
  {
    ru: 'Часто отвлекается и переспрашивает: «А? Что вы сказали?»',
    en: 'Easily distracted, asks: "Eh? What did you just say?"',
  },
];

export const FIRST_NAMES_RU = [
  'Варрин', 'Элдрин', 'Торин', 'Балин', 'Мило', 'Брандон', 'Родерик',
  'Аларик', 'Корвус', 'Освальд', 'Герард', 'Фабиан', 'Дастин', 'Берен',
  'Лира', 'Мирабель', 'Элиза', 'Сильвия', 'Бринн', 'Каэла', 'Талия',
  'Морвенна', 'Астрид', 'Изольда', 'Гвендолин', 'Фрея', 'Юдифь',
];

export const FIRST_NAMES_EN = [
  'Varrin', 'Eldrin', 'Thorin', 'Balin', 'Milo', 'Brandon', 'Roderic',
  'Alaric', 'Corvus', 'Oswald', 'Gerard', 'Fabian', 'Dustin', 'Beren',
  'Lyra', 'Mirabelle', 'Eliza', 'Silvia', 'Brynn', 'Kaela', 'Thalia',
  'Morwenna', 'Astrid', 'Isolde', 'Gwendolyn', 'Freya', 'Judith',
];

export const LAST_NAMES_RU = [
  'Чернодрев', 'Ясноглаз', 'Железнорук', 'Камнелом', 'Быстроног',
  'Седоус', 'Ветрокрыл', 'Горнощит', 'Янтарь', 'Холодносерд',
  'Златогрив', 'Топорист', 'Дубокорыч', 'Тиховей', 'Стрелок',
];

export const LAST_NAMES_EN = [
  'Blackwood', 'Brighteye', 'Ironhand', 'Stonebreaker', 'Swiftfoot',
  'Greybeard', 'Windwing', 'Mountainshield', 'Amberfall', 'Coldheart',
  'Goldmane', 'Axebreaker', 'Oakhaven', 'Whisperwind', 'Truearrow',
];

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function rollStat(): number {
  return 8 + Math.floor(Math.random() * 7);
}

export function generateRandomNpc(raceId?: string, occupationId?: string): GeneratedNpc {
  const chosenRace =
    raceId && raceId !== 'any'
      ? NPC_RACES.find((r) => r.id === raceId) ?? randomChoice(NPC_RACES)
      : randomChoice(NPC_RACES);

  const chosenOcc =
    occupationId && occupationId !== 'any'
      ? NPC_OCCUPATIONS.find((o) => o.id === occupationId) ?? randomChoice(NPC_OCCUPATIONS)
      : randomChoice(NPC_OCCUPATIONS);

  const firstIdx = Math.floor(Math.random() * FIRST_NAMES_RU.length);
  const lastIdx = Math.floor(Math.random() * LAST_NAMES_RU.length);

  const nameRu = `${FIRST_NAMES_RU[firstIdx]} ${LAST_NAMES_RU[lastIdx]}`;
  const nameEn = `${FIRST_NAMES_EN[firstIdx]} ${LAST_NAMES_EN[lastIdx]}`;

  const pers = randomChoice(NPC_PERSONALITIES);
  const sec = randomChoice(NPC_SECRETS);
  const man = randomChoice(NPC_MANNERISMS);

  const str = rollStat();
  const dex = rollStat();
  const con = rollStat();
  const int = rollStat();
  const wis = rollStat();
  const cha = rollStat();

  const ac = 10 + Math.floor((dex - 10) / 2);
  const hp = 8 + Math.floor((con - 10) / 2) * 2;

  return {
    nameRu,
    nameEn,
    raceRu: chosenRace.ru,
    raceEn: chosenRace.en,
    raceId: chosenRace.id,
    occupationRu: chosenOcc.ru,
    occupationEn: chosenOcc.en,
    occupationId: chosenOcc.id,
    personalityRu: pers.ru,
    personalityEn: pers.en,
    secretRu: sec.ru,
    secretEn: sec.en,
    mannerismRu: man.ru,
    mannerismEn: man.en,
    str,
    dex,
    con,
    int,
    wis,
    cha,
    ac: Math.max(10, ac),
    hp: Math.max(4, hp),
    speedRu: '30 фт.',
    speedEn: '30 ft.',
    attackNameRu: 'Кинжал / Дубинка',
    attackNameEn: 'Dagger / Club',
    attackBonus: Math.max(1, 2 + Math.floor((Math.max(str, dex) - 10) / 2)),
    damageDice: '1d4 + 1',
  };
}

interface NpcGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NpcGeneratorModal({ isOpen, onClose }: NpcGeneratorModalProps) {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';
  const addCombatant = useCombatStore((s) => s.addCombatant);

  const [selectedRace, setSelectedRace] = useState<string>('any');
  const [selectedOccupation, setSelectedOccupation] = useState<string>('any');
  const [npc, setNpc] = useState<GeneratedNpc>(() => generateRandomNpc());
  const [copied, setCopied] = useState(false);
  const [addedNotice, setAddedNotice] = useState(false);

  const handleGenerate = (raceId = selectedRace, occId = selectedOccupation) => {
    setNpc(generateRandomNpc(raceId, occId));
    setAddedNotice(false);
  };

  const handleRaceChange = (newRace: string) => {
    setSelectedRace(newRace);
    handleGenerate(newRace, selectedOccupation);
  };

  const handleOccupationChange = (newOcc: string) => {
    setSelectedOccupation(newOcc);
    handleGenerate(selectedRace, newOcc);
  };

  const handleAddToCombat = () => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const dexMod = Math.floor((npc.dex - 10) / 2);

    addCombatant({
      name: `${isRu ? npc.nameRu : npc.nameEn} (${isRu ? npc.occupationRu : npc.occupationEn})`,
      nameRu: `${npc.nameRu} (${npc.occupationRu})`,
      cr: '1/8',
      isPlayer: false,
      hp: npc.hp,
      maxHp: npc.hp,
      ac: npc.ac,
      initiative: d20 + dexMod,
      initBonus: dexMod,
      speed: isRu ? npc.speedRu : npc.speedEn,
      color: '#4B7BEC',
      tokenScale: 1.0,
      statblock: {
        id: `npc-${Date.now()}`,
        name_ru: npc.nameRu,
        name_en: npc.nameEn,
        size: 'Medium',
        size_ru: t('party.defaultSize'),
        creature_type: 'humanoid',
        creature_type_ru: t('party.defaultSubType'),
        alignment: t('npcGenerator.neutralAlignment'),
        ac: npc.ac,
        hp_average: npc.hp,
        hp_formula: `${npc.hp}`,
        speed: isRu ? npc.speedRu : npc.speedEn,
        init_bonus: dexMod,
        passive_init: 10 + dexMod,
        cr: '1/8',
        pb: 2,
        str: npc.str,
        dex: npc.dex,
        con: npc.con,
        intellect: npc.int,
        wis: npc.wis,
        cha: npc.cha,
        saves: {},
        skills: {},
        damage_vulnerabilities: '',
        damage_resistances: '',
        damage_immunities: '',
        condition_immunities: '',
        senses: t('party.passivePerceptionPrefix', {
          val: 10 + Math.floor((npc.wis - 10) / 2),
        }),
        languages: t('npcGenerator.commonLanguage'),
        traits: [
          {
            name: t('npcGenerator.occupationLabel'),
            desc: isRu ? npc.occupationRu : npc.occupationEn,
          },
          {
            name: t('npcGenerator.personalityColon').replace(':', ''),
            desc: isRu ? npc.personalityRu : npc.personalityEn,
          },
          {
            name: t('npcGenerator.secret'),
            desc: isRu ? npc.secretRu : npc.secretEn,
          },
        ],
        actions: [
          {
            name: isRu ? npc.attackNameRu : npc.attackNameEn,
            attack_bonus: npc.attackBonus,
            damage_dice: npc.damageDice,
            damage_type: t('npcGenerator.bludgeoning'),
            desc: t('npcGenerator.meleeAttackDesc', {
              bonus: npc.attackBonus,
              dice: npc.damageDice,
            }),
          },
        ],
        bonus_actions: [],
        reactions: [],
        legendary_actions: [],
        spells: [],
        source: t('npcGenerator.sourceRandomNpc'),
        is_srd: false,
        is_custom: true,
      },
    });

    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2500);
  };

  const handleCopyText = async () => {
    const name = isRu ? npc.nameRu : npc.nameEn;
    const race = isRu ? npc.raceRu : npc.raceEn;
    const occupation = isRu ? npc.occupationRu : npc.occupationEn;
    const personality = isRu ? npc.personalityRu : npc.personalityEn;
    const mannerism = isRu ? npc.mannerismRu : npc.mannerismEn;
    const secret = isRu ? npc.secretRu : npc.secretEn;
    const speed = isRu ? npc.speedRu : npc.speedEn;

    const text = [
      `${name} — ${race}, ${occupation}`,
      `${t('npcGenerator.personalityColon')} ${personality}`,
      `${t('npcGenerator.mannerismColon')} ${mannerism}`,
      `${t('npcGenerator.secretHookColon')} ${secret}`,
      `${t('npcGenerator.acShort')} ${npc.ac}, ${npc.hp} ${t('npcGenerator.hpShort')}, ${t('npcGenerator.speedColon')}${speed}`,
      `${t('npcGenerator.statStr')} ${npc.str} | ${t('npcGenerator.statDex')} ${npc.dex} | ${t('npcGenerator.statCon')} ${npc.con} | ${t('npcGenerator.statInt')} ${npc.int} | ${t('npcGenerator.statWis')} ${npc.wis} | ${t('npcGenerator.statCha')} ${npc.cha}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const getMod = (val: number) => {
    const m = Math.floor((val - 10) / 2);
    return m >= 0 ? `+${m}` : `${m}`;
  };

  const name = isRu ? npc.nameRu : npc.nameEn;
  const race = isRu ? npc.raceRu : npc.raceEn;
  const occupation = isRu ? npc.occupationRu : npc.occupationEn;
  const personality = isRu ? npc.personalityRu : npc.personalityEn;
  const mannerism = isRu ? npc.mannerismRu : npc.mannerismEn;
  const secret = isRu ? npc.secretRu : npc.secretEn;
  const attackName = isRu ? npc.attackNameRu : npc.attackNameEn;
  const speed = isRu ? npc.speedRu : npc.speedEn;

  const raceOptions = [
    { value: 'any', label: t('npcGenerator.anyRace') },
    ...NPC_RACES.map((r) => ({ value: r.id, label: isRu ? r.ru : r.en })),
  ];

  const occOptions = [
    { value: 'any', label: t('npcGenerator.anyOccupation') },
    ...NPC_OCCUPATIONS.map((o) => ({ value: o.id, label: isRu ? o.ru : o.en })),
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      icon={<User className="h-4 w-4" />}
      title={
        <div className="flex items-center gap-2">
          <span>{t('npcGenerator.modalTitle')}</span>
          <Badge variant="info" size="sm" className="font-mono">
            {t('npcGenerator.offlineBadge')}
          </Badge>
        </div>
      }
      subtitle={t('npcGenerator.modalSubtitle')}
      footer={
        <div className="w-full flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleGenerate()}
              title={t('npcGenerator.generateTooltip')}
              icon={<RefreshCw className="h-3.5 w-3.5 text-accent" />}
            >
              {t('npcGenerator.generateAnotherBtn')}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyText}
              title={t('npcGenerator.copyTooltip')}
              icon={
                copied ? (
                  <Check className="h-3.5 w-3.5 text-semantic-heal" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )
              }
            >
              {copied ? t('npcGenerator.copiedBtn') : t('npcGenerator.copyBtn')}
            </Button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={handleAddToCombat}
            title={t('npcGenerator.addToCombatTooltip')}
            icon={addedNotice ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          >
            {addedNotice ? t('npcGenerator.addedNoticeBtn') : t('npcGenerator.addToCombatBtn')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 font-sans text-xs text-primary">
        {/* Selectors Bar */}
        <Card variant="subtle" className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3">
          <div>
            <label
              htmlFor="npc-race-select"
              className="block text-[10px] uppercase font-semibold text-muted tracking-wider mb-1"
            >
              {t('npcGenerator.raceSpeciesLabel')}
            </label>
            <Select
              id="npc-race-select"
              value={selectedRace}
              onChange={(e) => handleRaceChange(e.target.value)}
              title={t('npcGenerator.raceFilterTooltip')}
              options={raceOptions}
            />
          </div>

          <div>
            <label
              htmlFor="npc-occupation-select"
              className="block text-[10px] uppercase font-semibold text-muted tracking-wider mb-1"
            >
              {t('npcGenerator.occupationLabel')}
            </label>
            <Select
              id="npc-occupation-select"
              value={selectedOccupation}
              onChange={(e) => handleOccupationChange(e.target.value)}
              title={t('npcGenerator.occFilterTooltip')}
              options={occOptions}
            />
          </div>
        </Card>

        {/* Main Persona Card */}
        <Card variant="elevated" className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-heading font-semibold text-accent">{name}</h3>
              <p className="text-xs text-secondary font-medium">
                <span className="text-primary font-semibold">{race}</span> • {occupation}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="info"
                size="md"
                icon={<Shield className="h-3 w-3" />}
                title={t('npcGenerator.acFull')}
                className="font-mono tabular-nums"
              >
                {t('npcGenerator.acShort')} {npc.ac}
              </Badge>
              <Badge
                variant="damage"
                size="md"
                icon={<Heart className="h-3 w-3" />}
                title={t('npcGenerator.hpFull')}
                className="font-mono tabular-nums"
              >
                {npc.hp} {t('npcGenerator.hpShort')}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 pt-2 border-t border-hairline">
            <div className="flex items-start gap-2">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider min-w-[115px]">
                {t('npcGenerator.personalityColon')}
              </span>
              <span className="text-primary flex-1">{personality}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider min-w-[115px]">
                {t('npcGenerator.mannerismColon')}
              </span>
              <span className="text-primary flex-1">{mannerism}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-[11px] font-semibold text-accent uppercase tracking-wider min-w-[115px]">
                {t('npcGenerator.secretHookColon')}
              </span>
              <span className="text-secondary flex-1 font-medium italic">
                {isRu ? `«${secret}»` : `"${secret}"`}
              </span>
            </div>
          </div>
        </Card>

        {/* Ability Scores Grid */}
        <Card variant="subtle" className="p-3.5 space-y-2">
          <SectionHeader title={t('npcGenerator.attributesHeader')} className="mb-2 pb-1.5" />
          <div className="grid grid-cols-6 gap-2 text-center">
            {[
              { label: t('npcGenerator.statStr'), val: npc.str },
              { label: t('npcGenerator.statDex'), val: npc.dex },
              { label: t('npcGenerator.statCon'), val: npc.con },
              { label: t('npcGenerator.statInt'), val: npc.int },
              { label: t('npcGenerator.statWis'), val: npc.wis },
              { label: t('npcGenerator.statCha'), val: npc.cha },
            ].map((s) => (
              <div
                key={s.label}
                className="p-2 rounded bg-canvas border border-hairline flex flex-col items-center"
              >
                <span className="text-[9px] uppercase font-semibold text-muted">{s.label}</span>
                <span className="font-mono tabular-nums text-sm font-semibold text-primary">
                  {s.val}
                </span>
                <span className="font-mono tabular-nums text-[10px] text-accent font-semibold">
                  {getMod(s.val)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Quick Attack note */}
        <Card variant="subtle" className="p-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-muted" />
            <span>
              {t('npcGenerator.weaponColon')}
              <strong className="text-primary">{attackName}</strong>{' '}
              {t('npcGenerator.weaponStats', {
                bonus: npc.attackBonus,
                dice: npc.damageDice,
              })}
            </span>
          </div>
          <span className="text-muted">
            {t('npcGenerator.speedColon')}
            {speed}
          </span>
        </Card>
      </div>
    </Modal>
  );
}
