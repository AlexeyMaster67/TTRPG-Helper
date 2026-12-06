import React, { useState, useEffect, useRef } from 'react';
import { broadcastService } from '../../services/broadcastService';
import { HandoutData } from '../../types/broadcast';
import {
  Scroll,
  FileText,
  ShieldAlert,
  HelpCircle,
  Award,
  Sparkles,
  Send,
  EyeOff,
  Plus,
  Trash2,
  Image as ImageIcon,
  Check,
  RotateCcw,
  BookOpen,
  Map as MapIcon,
  User,
  Monitor,
  Upload,
  X,
  Radio,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from '../../i18n';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

interface HandoutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface HandoutPreset {
  id: string;
  nameRu: string;
  nameEn: string;
  type: HandoutData['type'];
  titleRu: string;
  titleEn: string;
  contentRu: string;
  contentEn: string;
  imageUrl?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRESETS: HandoutPreset[] = [
  {
    id: 'preset-letter',
    nameRu: 'Старинное письмо',
    nameEn: 'Ancient Letter',
    type: 'letter',
    titleRu: 'Письмо из прошлого',
    titleEn: 'Letter from the Past',
    contentRu:
      'Мой старый друг,\n\nЕсли ты читаешь эти строки, значит, башня пала, а тени вернулись в долину. Не доверяй тем, кто носит серебряные амулеты с глазом. Ищи истинный ключ под тремя воронами у старого колодца к северу от руин.\n\nДа хранят тебя боги рассвета,\n— Э.',
    contentEn:
      'My old friend,\n\nIf you are reading these words, the tower has fallen, and the shadows have returned to the valley. Do not trust those bearing silver eye amulets. Seek the true key beneath the three ravens by the old well north of the ruins.\n\nMay the gods of dawn protect you,\n— E.',
    icon: FileText,
  },
  {
    id: 'preset-map',
    nameRu: 'Карта подземелья',
    nameEn: 'Dungeon Map',
    type: 'map',
    titleRu: 'План подземного святилища',
    titleEn: 'Underground Sanctuary Map',
    contentRu:
      'Истлевший пергамент с начертанной схемой залов и коридоров.\nПотайной проход отмечен руной в восточной стене зала жертвоприношений.\nЛовушка с опускной решёткой в главном проходе.',
    contentEn:
      'Faded parchment charting chambers and corridors.\nA secret passage is marked with a rune on the east wall of the sacrificial hall.\nPortcullis trap in the main hallway.',
    icon: MapIcon,
  },
  {
    id: 'preset-portrait',
    nameRu: 'Портрет персонажа',
    nameEn: 'Character Portrait',
    type: 'portrait',
    titleRu: 'Таинственный незнакомец',
    titleEn: 'Mysterious Stranger',
    contentRu:
      'Высокая фигура в темном плаще с серебряным филигранным медальоном на груди.\nВнимательный пронзительный взгляд серых глаз, тонкая саркастичная улыбка.',
    contentEn:
      'A tall figure in a dark cloak bearing a silver filigree medallion on their chest.\nA piercing gaze of grey eyes, a subtle sarcastic smirk.',
    icon: User,
  },
  {
    id: 'preset-scroll',
    nameRu: 'Древний свиток',
    nameEn: 'Ancient Scroll',
    type: 'scroll',
    titleRu: 'Свиток Архимага',
    titleEn: 'Archmage Scroll',
    contentRu:
      'Древние руны силы, начертанные мерцающими лазурными чернилами из драконьей пыли...\nПри чтении формулы воздух вокруг наполняется запахом грозового озона и астральным сиянием.',
    contentEn:
      'Ancient runes of power inscribed with shimmering azure dragon-dust ink...\nAs the incantation is spoken, the air fills with ozone and astral radiance.',
    icon: Sparkles,
  },
  {
    id: 'preset-decree',
    nameRu: 'Королевский указ',
    nameEn: 'Royal Decree',
    type: 'decree',
    titleRu: 'КОРОЛЕВСКИЙ УКАЗ',
    titleEn: 'ROYAL DECREE',
    contentRu:
      'ИМЕНЕМ ЕГО ВЕЛИЧЕСТВА КОРОЛЯ АЛДОРИНА III!\n\nВсем верным подданным и странникам Королевства объявляется строжайший запрет на посещение Шепчущего леса до следующего полнолуния.\n\nЛюбые лица, замеченные в общении с культом Багровой Луны, будут немедленно преданы суду Верховного Инквизитора.\n\nСкреплено королевской печатью в год 1492 Л.Д.',
    contentEn:
      'BY ORDER OF HIS MAJESTY KING ALDORIN III!\n\nAll loyal subjects and wanderers of the Realm are strictly forbidden from entering the Whispering Woods until the next full moon.\n\nAny individuals found consorting with the Crimson Moon cult will face the High Inquisitor without delay.\n\nSealed under royal signet in the year 1492 D.R.',
    icon: Award,
  },
  {
    id: 'preset-clue',
    nameRu: 'Записка культиста',
    nameEn: 'Cultist Note',
    type: 'clue',
    titleRu: 'Окровавленный обрывок пергамента',
    titleEn: 'Bloodstained Parchment Scrap',
    contentRu:
      'Семь звёзд сойдутся на исходе этой луны...\n\nКровь невинного откроет врата Бездны в полночь. Собрание у заброшенного склепа под корнями Древа Висельников. Пароль стража: «Пепел помнит всё».\n\nНе дайте чужакам помешать началу ритуала!',
    contentEn:
      'Seven stars shall align at this moons wane...\n\nInnocent blood will open the gates of the Abyss at midnight. Gather at the derelict crypt beneath the roots of the Hanging Tree. Guard phrase: "Ashes remember all".\n\nLet no outsider disrupt the ritual!',
    icon: ShieldAlert,
  },
  {
    id: 'preset-bounty',
    nameRu: 'Объявление о награде',
    nameEn: 'Bounty Notice',
    type: 'bounty',
    titleRu: 'В РОЗЫСКЕ: ЖИВЫМ ИЛИ МЁРТВЫМ',
    titleEn: 'WANTED: DEAD OR ALIVE',
    contentRu:
      'НАГРАДА: 500 ЗОЛОТЫХ МОНЕТ!\n\nРазыскивается опасный беглец «Одноглазый Морган».\nОбвиняется в ограблении каравана герцога, поджоге ратуши и контрабанде запретных артефактов.\n\nОсобые приметы: повязка на левом глазу, шрам через щёку, говорит с хриплым акцентом портовых трущоб.\n\nОбращаться к коменданту городской стражи.',
    contentEn:
      'REWARD: 500 GOLD PIECES!\n\nWanted: dangerous fugitive "One-Eyed Morgan".\nAccused of raiding the dukes caravan, arson of the town hall, and smuggling prohibited artifacts.\n\nDistinguishing marks: patch over left eye, scar across cheek, speaks with a raspy harbor slum accent.\n\nReport to the City Watch Commander.',
    icon: Scroll,
  },
  {
    id: 'preset-riddle',
    nameRu: 'Загадка древних',
    nameEn: 'Ancient Riddle',
    type: 'riddle',
    titleRu: 'Надпись на каменной плите',
    titleEn: 'Inscription on Stone Slab',
    contentRu:
      '«У меня нет голоса, но я кричу;\nНет крыльев, но я летаю;\nНет зубов, но я кусаю;\nНет рта, но я шепчу.\n\nНазови моё имя, и врата святилища откроются перед тобой...»\n\n(Ответ: Ветер)',
    contentEn:
      '"Voiceless it cries,\nWingless flutters,\nToothless bites,\nMouthless mutters.\n\nSpeak my name, and the gates of the sanctuary shall open before you..."\n\n(Answer: Wind)',
    icon: HelpCircle,
  },
];

const STORAGE_KEY = 'dnd_saved_handouts_v1';

// Authentic player-screen parchment sheet palette (physical paper/clue preview only)
const PARCHMENT_THEME_STYLES: Record<HandoutData['type'], React.CSSProperties> = {
  decree: {
    backgroundColor: '#f4ebd9',
    color: '#1f170f',
    borderColor: '#8a2b1f',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
  bounty: {
    backgroundColor: '#efe5cd',
    color: '#2c1d11',
    borderColor: '#5a3a22',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
  clue: {
    backgroundColor: '#211815',
    color: '#d6c4b2',
    borderColor: '#7a2016',
    boxShadow: '0 10px 35px rgba(0,0,0,0.7), inset 0 0 40px rgba(0,0,0,0.12)',
  },
  letter: {
    backgroundColor: '#fbf4e6',
    color: '#2a1d13',
    borderColor: '#8c6b38',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
  scroll: {
    backgroundColor: '#fbf4e6',
    color: '#2a1d13',
    borderColor: '#8c6b38',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
  map: {
    backgroundColor: '#fbf4e6',
    color: '#2a1d13',
    borderColor: '#8c6b38',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
  portrait: {
    backgroundColor: '#fbf4e6',
    color: '#2a1d13',
    borderColor: '#8c6b38',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
  riddle: {
    backgroundColor: '#fbf4e6',
    color: '#2a1d13',
    borderColor: '#8c6b38',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
  custom: {
    backgroundColor: '#fbf4e6',
    color: '#2a1d13',
    borderColor: '#8c6b38',
    boxShadow: '0 10px 35px rgba(0,0,0,0.6), inset 0 0 40px rgba(0,0,0,0.06)',
  },
};

export function HandoutsModal({ isOpen, onClose }: HandoutsModalProps) {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';

  const [activeHandout, setActiveHandout] = useState<HandoutData>(() => ({
    id: `handout-${Date.now()}`,
    title: isRu ? PRESETS[0].titleRu : PRESETS[0].titleEn,
    content: isRu ? PRESETS[0].contentRu : PRESETS[0].contentEn,
    type: PRESETS[0].type,
    timestamp: Date.now(),
  }));

  const [savedHandouts, setSavedHandouts] = useState<HandoutData[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [broadcastingId, setBroadcastingId] = useState<string | null>(null);
  const [showCopiedToast, setShowCopiedToast] = useState(false);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenPlayerWindow = async () => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('open_player_window');
    } catch {
      window.open('?view=player', 'PlayerDisplay', 'width=1280,height=800');
    }
  };

  const handleImageFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setActiveHandout((prev) => ({
          ...prev,
          imageUrl: ev.target?.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedHandouts));
    } catch (e) {
      console.warn('Failed to save handouts to localStorage:', e);
    }
  }, [savedHandouts]);

  const handleSelectPreset = (preset: HandoutPreset) => {
    setActiveHandout({
      id: `handout-${Date.now()}`,
      title: isRu ? preset.titleRu : preset.titleEn,
      content: isRu ? preset.contentRu : preset.contentEn,
      type: preset.type,
      imageUrl: preset.imageUrl,
      timestamp: Date.now(),
    });
  };

  const handleBroadcast = () => {
    const payload: HandoutData = {
      ...activeHandout,
      id: activeHandout.id || `handout-${Date.now()}`,
      timestamp: Date.now(),
    };
    broadcastService.send({
      type: 'BROADCAST_HANDOUT',
      payload,
    });
    setBroadcastingId(payload.id);
  };

  const handleDismiss = () => {
    broadcastService.send({
      type: 'DISMISS_HANDOUT',
    });
    setBroadcastingId(null);
  };

  const handleSaveHandout = () => {
    const existingIndex = savedHandouts.findIndex((h) => h.id === activeHandout.id);
    if (existingIndex >= 0) {
      const updated = [...savedHandouts];
      updated[existingIndex] = { ...activeHandout, timestamp: Date.now() };
      setSavedHandouts(updated);
    } else {
      setSavedHandouts([{ ...activeHandout, timestamp: Date.now() }, ...savedHandouts]);
    }
    setShowCopiedToast(true);
    setTimeout(() => setShowCopiedToast(false), 2000);
  };

  const handleDeleteSaved = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedHandouts(savedHandouts.filter((h) => h.id !== id));
  };

  const isCurrentBroadcasting = broadcastingId === activeHandout.id;

  const styleOptions: Array<{ id: HandoutData['type']; label: string }> = [
    { id: 'letter', label: t('handouts.styleLetter') },
    { id: 'scroll', label: t('handouts.styleScroll') },
    { id: 'map', label: t('handouts.styleMap') },
    { id: 'portrait', label: t('handouts.stylePortrait') },
    { id: 'decree', label: t('handouts.styleDecree') },
    { id: 'clue', label: t('handouts.styleClue') },
    { id: 'bounty', label: t('handouts.styleBounty') },
    { id: 'riddle', label: t('handouts.styleRiddle') },
  ];

  const getPreviewBannerTitle = (type: HandoutData['type']) => {
    switch (type) {
      case 'decree':
        return t('handouts.bannerDecree');
      case 'bounty':
        return t('handouts.bannerBounty');
      case 'clue':
        return t('handouts.bannerClue');
      case 'riddle':
        return t('handouts.bannerRiddle');
      case 'map':
        return t('handouts.bannerMap');
      case 'portrait':
        return t('handouts.bannerPortrait');
      case 'scroll':
        return t('handouts.bannerScroll');
      default:
        return t('handouts.bannerLetter');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      icon={<Scroll className="h-4 w-4" />}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>{t('handouts.modalTitle')}</span>
          {isCurrentBroadcasting && (
            <Badge variant="heal" size="sm" icon={<Radio className="h-3 w-3" />}>
              {t('handouts.onAirPlayers')}
            </Badge>
          )}
        </div>
      }
      subtitle={t('handouts.modalSubtitle')}
      bodyClassName="p-0 flex flex-col overflow-hidden"
      footer={
        <div className="w-full flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveHandout}
              icon={
                showCopiedToast ? (
                  <Check className="h-3.5 w-3.5 text-semantic-heal" />
                ) : (
                  <Plus className="h-3.5 w-3.5 text-accent" />
                )
              }
            >
              {showCopiedToast ? t('handouts.saved') : t('handouts.saveBtn')}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSelectPreset(PRESETS[0])}
              title={t('handouts.resetTooltip')}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              {t('handouts.reset')}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenPlayerWindow}
              title={t('handouts.openPlayerWindowTooltip')}
              icon={<Monitor className="h-3.5 w-3.5 text-semantic-heal" />}
            >
              <span className="hidden sm:inline">{t('handouts.playerDisplay')}</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {isCurrentBroadcasting ? (
              <Button
                variant="danger"
                size="sm"
                onClick={handleDismiss}
                icon={<EyeOff className="h-3.5 w-3.5" />}
              >
                {t('handouts.hidePlayersBtn')}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={handleBroadcast}
                icon={<Send className="h-3.5 w-3.5" />}
              >
                {t('handouts.broadcastPlayersBtn')}
              </Button>
            )}

            <Button variant="secondary" size="sm" onClick={onClose}>
              {t('common.close')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden divide-y md:divide-y-0 md:divide-x divide-hairline">
        {/* Left Column: Editor & Presets */}
        <div className="w-full md:w-1/2 flex flex-col p-4 overflow-y-auto space-y-4 bg-surface">
          <div>
            <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-2">
              {t('handouts.templatesHeading')}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {PRESETS.map((preset) => {
                const Icon = preset.icon;
                return (
                  <Button
                    key={preset.id}
                    variant="outline"
                    size="xs"
                    onClick={() => handleSelectPreset(preset)}
                    icon={<Icon className="h-3.5 w-3.5 text-accent shrink-0" />}
                    className="justify-start truncate"
                  >
                    <span className="truncate">{isRu ? preset.nameRu : preset.nameEn}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1.5">
              {t('handouts.styleHeading')}
            </span>
            <div className="flex flex-wrap gap-1">
              {styleOptions.map((opt) => (
                <Button
                  key={opt.id}
                  variant={activeHandout.type === opt.id ? 'primary' : 'outline'}
                  size="xs"
                  active={activeHandout.type === opt.id}
                  onClick={() => setActiveHandout({ ...activeHandout, type: opt.id })}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
              {t('handouts.titleLabel')}
            </label>
            <Input
              value={activeHandout.title}
              onChange={(e) => setActiveHandout({ ...activeHandout, title: e.target.value })}
              placeholder={t('handouts.titleInputPlaceholder')}
            />
          </div>

          <div className="flex-1 flex flex-col min-h-[150px]">
            <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
              {t('handouts.textLabel')}
            </label>
            <Textarea
              value={activeHandout.content}
              onChange={(e) => setActiveHandout({ ...activeHandout, content: e.target.value })}
              placeholder={t('handouts.textInputPlaceholder')}
              className="flex-1 font-serif leading-relaxed"
              rows={7}
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1 flex items-center justify-between gap-2">
              <span>{t('handouts.imageLabel')}</span>
              <span className="text-dim font-normal lowercase">{t('handouts.imageSubhint')}</span>
            </label>
            <div className="flex items-center gap-1.5">
              <div className="flex-1">
                <Input
                  icon={<ImageIcon className="h-3.5 w-3.5" />}
                  value={activeHandout.imageUrl || ''}
                  onChange={(e) =>
                    setActiveHandout({
                      ...activeHandout,
                      imageUrl: e.target.value.trim() || undefined,
                    })
                  }
                  placeholder={t('handouts.imageInputPlaceholder')}
                />
              </div>

              <input
                ref={imageFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileSelected}
                className="hidden"
              />

              <Button
                variant="outline"
                size="sm"
                onClick={() => imageFileInputRef.current?.click()}
                title={t('handouts.uploadDiskTooltip')}
                icon={<Upload className="h-3.5 w-3.5 text-accent" />}
              >
                {t('handouts.fromDisk')}
              </Button>

              {activeHandout.imageUrl && (
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => setActiveHandout({ ...activeHandout, imageUrl: undefined })}
                  title={t('handouts.removeImageUrl')}
                  aria-label={t('handouts.removeImageUrl')}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>

          {savedHandouts.length > 0 && (
            <div className="pt-2 border-t border-hairline">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1.5">
                {t('handouts.savedCountLabel', { count: savedHandouts.length })}
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {savedHandouts.map((saved) => (
                  <Card
                    key={saved.id}
                    variant="interactive"
                    active={activeHandout.id === saved.id}
                    onClick={() => setActiveHandout(saved)}
                    className={clsx(
                      'flex items-center gap-1.5 px-2 py-1 text-xs cursor-pointer',
                      activeHandout.id === saved.id && 'border-border-accent bg-active text-accent'
                    )}
                  >
                    <BookOpen className="h-3 w-3 text-accent shrink-0" />
                    <span className="truncate max-w-[120px]">
                      {saved.title || t('handouts.untitled')}
                    </span>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={(e) => handleDeleteSaved(saved.id, e)}
                      className="p-0.5 min-h-0 h-auto text-dim hover:text-semantic-damage"
                      title={t('handouts.deleteSaved')}
                      aria-label={t('handouts.deleteSaved')}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Parchment Preview */}
        <div className="w-full md:w-1/2 flex flex-col p-4 bg-canvas overflow-y-auto items-center justify-center">
          <div className="w-full max-w-md flex flex-col items-center">
            <span className="text-[10px] font-semibold text-muted uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-accent" />
              {t('handouts.previewHeading')}
            </span>

            <div
              className="w-full rounded-sm p-6 relative transition-all border-4"
              style={PARCHMENT_THEME_STYLES[activeHandout.type]}
            >
              <div className="flex items-center justify-center gap-2 mb-3 text-center">
                <Sparkles className="h-3.5 w-3.5 opacity-60 inline" />
                <span className="text-sm font-serif font-bold tracking-widest uppercase opacity-75">
                  {getPreviewBannerTitle(activeHandout.type)}
                </span>
                <Sparkles className="h-3.5 w-3.5 opacity-60 inline" />
              </div>

              <h3 className="font-serif font-bold text-center text-lg sm:text-xl tracking-wide mb-3 leading-snug border-b pb-2 border-current/20">
                {activeHandout.title || t('handouts.untitled')}
              </h3>

              {activeHandout.imageUrl && (
                <div className="mb-4 rounded overflow-hidden border-2 border-current/30 shadow-md max-h-48 flex items-center justify-center bg-canvas/30">
                  <img
                    src={activeHandout.imageUrl}
                    alt={activeHandout.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="font-serif text-xs sm:text-sm leading-relaxed whitespace-pre-line tracking-normal select-none">
                {activeHandout.content || t('handouts.emptyTextFallback')}
              </div>

              <div className="mt-5 pt-3 border-t border-current/20 flex items-center justify-between text-[10px] opacity-70 font-serif italic">
                <span className="flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5 inline" />
                  <span>{t('handouts.secretRevealedNote')}</span>
                </span>
                <span>TTRPG Helper</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
