import React, { useState, useEffect, useRef } from 'react';
import {
  audioService,
  AMBIENT_TRACKS,
  AmbientTrackId,
  CustomAudioTrack,
  TrackCategory,
} from '../../services/audioService';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Sparkles,
  Swords,
  Award,
  Zap,
  Music,
  FolderOpen,
  SkipForward,
  SkipBack,
  Repeat,
  Search,
  Trash2,
  Upload,
  Flame,
  Coins,
  Bell,
  Clock,
  ShieldAlert,
  SlidersHorizontal,
  Key,
  Trees,
  CloudRain,
  Lightbulb,
  Folder,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from '../../i18n';
import { Drawer } from '../ui/Drawer';
import { Tabs, TabItem } from '../ui/Tabs';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Switch, RangeSlider } from '../ui/Switch';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { SectionHeader } from '../ui/SectionHeader';
import { EmptyState } from '../ui/EmptyState';

export type LocalAudioTrack = CustomAudioTrack;

interface SoundboardDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type FilterCategory = 'all' | 'combat' | 'town' | 'dungeon' | 'nature' | 'sfx';

interface CategoryOption {
  id: FilterCategory;
  labelKey: string;
  category: TrackCategory;
  subcategory?: string;
  icon: React.ReactNode;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    id: 'combat',
    labelKey: 'soundboard.catCombat',
    category: 'combat',
    icon: <Swords className="h-3.5 w-3.5 text-semantic-damage" />,
  },
  {
    id: 'town',
    labelKey: 'soundboard.catTown',
    category: 'music',
    subcategory: 'town',
    icon: <Music className="h-3.5 w-3.5 text-accent" />,
  },
  {
    id: 'dungeon',
    labelKey: 'soundboard.catDungeon',
    category: 'ambient',
    subcategory: 'dungeon',
    icon: <Key className="h-3.5 w-3.5 text-semantic-save" />,
  },
  {
    id: 'nature',
    labelKey: 'soundboard.catNature',
    category: 'ambient',
    subcategory: 'nature',
    icon: <Trees className="h-3.5 w-3.5 text-semantic-heal" />,
  },
  {
    id: 'sfx',
    labelKey: 'soundboard.catSfx',
    category: 'sfx',
    icon: <Zap className="h-3.5 w-3.5 text-semantic-magic" />,
  },
];

interface SfxButtonDef {
  id: string;
  titleKey: string;
  descKey: string;
  icon: React.ReactNode;
  accentClass: string;
  onPlay: () => void;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function SoundboardDrawer({ isOpen, onClose }: SoundboardDrawerProps) {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';
  const [activeTab, setActiveTab] = useState<'player' | 'sfx'>('player');

  const [volume, setVolume] = useState<number>(audioService.getVolume());
  const [isMuted, setIsMuted] = useState<boolean>(audioService.getIsMuted());
  const [currentAmbient, setCurrentAmbient] = useState<AmbientTrackId | null>(
    audioService.getCurrentTrack()
  );
  const [customTracks, setCustomTracks] = useState<CustomAudioTrack[]>(
    audioService.getCustomTracks()
  );
  const [currentCustomTrack, setCurrentCustomTrack] = useState<CustomAudioTrack | null>(
    audioService.getCurrentCustomTrack()
  );
  const [isCustomPlaying, setIsCustomPlaying] = useState<boolean>(
    audioService.isCustomPlaying()
  );
  const [currentTime, setCurrentTime] = useState<number>(
    audioService.getCustomCurrentTime()
  );
  const [duration, setDuration] = useState<number>(audioService.getCustomDuration());
  const [categoryVolumes, setCategoryVolumes] = useState<Record<string, number>>(
    audioService.getAllCategoryVolumes()
  );

  const [selectedFilter, setSelectedFilter] = useState<FilterCategory>('all');
  const [uploadCategory, setUploadCategory] = useState<FilterCategory>('combat');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showVolumeMixer, setShowVolumeMixer] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = audioService.subscribe(() => {
      setVolume(audioService.getVolume());
      setIsMuted(audioService.getIsMuted());
      setCurrentAmbient(audioService.getCurrentTrack());
      setCustomTracks([...audioService.getCustomTracks()]);
      setCurrentCustomTrack(audioService.getCurrentCustomTrack());
      setIsCustomPlaying(audioService.isCustomPlaying());
      setCurrentTime(audioService.getCustomCurrentTime());
      setDuration(audioService.getCustomDuration());
      setCategoryVolumes(audioService.getAllCategoryVolumes());
    });
    return unsub;
  }, []);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    audioService.setVolume(parseFloat(e.target.value));
  };

  const handleToggleMute = () => {
    audioService.toggleMute();
  };

  const handleStopAll = () => {
    audioService.stopAll();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const option = CATEGORY_OPTIONS.find((c) => c.id === uploadCategory);
      const targetCategory = option?.category || 'music';
      await audioService.addTracks(e.dataTransfer.files, targetCategory);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const option = CATEGORY_OPTIONS.find((c) => c.id === uploadCategory);
      const targetCategory = option?.category || 'music';
      await audioService.addTracks(e.target.files, targetCategory);
      e.target.value = '';
    }
  };

  const filteredTracks = customTracks.filter((track) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      track.name.toLowerCase().includes(query) ||
      track.category.toLowerCase().includes(query) ||
      (track.subcategory && track.subcategory.toLowerCase().includes(query));

    if (!matchesSearch) return false;

    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'combat') return track.category === 'combat';
    if (selectedFilter === 'town') {
      return (
        track.category === 'music' ||
        track.subcategory === 'town' ||
        /таверна|город|tavern|town/i.test(track.name)
      );
    }
    if (selectedFilter === 'dungeon') {
      return (
        track.subcategory === 'dungeon' ||
        (track.category === 'ambient' &&
          /подземелье|пещера|dungeon|cave/i.test(track.name))
      );
    }
    if (selectedFilter === 'nature') {
      return (
        track.subcategory === 'nature' ||
        (track.category === 'ambient' &&
          track.subcategory !== 'dungeon' &&
          !/подземелье|dungeon/i.test(track.name))
      );
    }
    if (selectedFilter === 'sfx') return track.category === 'sfx';
    return true;
  });

  const counts: Record<FilterCategory, number> = {
    all: customTracks.length,
    combat: customTracks.filter((tr) => tr.category === 'combat').length,
    town: customTracks.filter(
      (tr) =>
        tr.category === 'music' ||
        tr.subcategory === 'town' ||
        /таверна|город|tavern|town/i.test(tr.name)
    ).length,
    dungeon: customTracks.filter(
      (tr) =>
        tr.subcategory === 'dungeon' ||
        (tr.category === 'ambient' && /подземелье|пещера|dungeon|cave/i.test(tr.name))
    ).length,
    nature: customTracks.filter(
      (tr) =>
        tr.subcategory === 'nature' ||
        (tr.category === 'ambient' &&
          tr.subcategory !== 'dungeon' &&
          !/подземелье|dungeon/i.test(tr.name))
    ).length,
    sfx: customTracks.filter((tr) => tr.category === 'sfx').length,
  };

  const getTrackBadge = (track: CustomAudioTrack) => {
    if (track.category === 'combat') {
      return { label: t('soundboard.catCombat'), variant: 'damage' as const, icon: <Swords className="h-3 w-3" /> };
    }
    if (track.category === 'sfx') {
      return { label: 'SFX', variant: 'magic' as const, icon: <Zap className="h-3 w-3" /> };
    }
    if (track.subcategory === 'dungeon' || /подземелье|dungeon|cave/i.test(track.name)) {
      return { label: t('soundboard.catDungeonShort'), variant: 'info' as const, icon: <Key className="h-3 w-3" /> };
    }
    if (track.category === 'ambient' || track.subcategory === 'nature') {
      return { label: t('soundboard.catNatureShort'), variant: 'heal' as const, icon: <Trees className="h-3 w-3" /> };
    }
    return { label: t('soundboard.catTown'), variant: 'accent' as const, icon: <Music className="h-3 w-3" /> };
  };

  const sfxButtons: SfxButtonDef[] = [
    {
      id: 'crit',
      titleKey: 'soundboard.sfxCritTitle',
      descKey: 'soundboard.sfxCritDesc',
      icon: <Award className="w-4 h-4 text-semantic-damage" />,
      accentClass: 'border-semantic-damage/40 hover:border-semantic-damage',
      onPlay: () => audioService.playCriticalHit(),
    },
    {
      id: 'fail',
      titleKey: 'soundboard.sfxFailTitle',
      descKey: 'soundboard.sfxFailDesc',
      icon: <ShieldAlert className="w-4 h-4 text-semantic-warning" />,
      accentClass: 'border-semantic-warning/40 hover:border-semantic-warning',
      onPlay: () => audioService.playSadHorn(),
    },
    {
      id: 'sword',
      titleKey: 'soundboard.sfxSwordTitle',
      descKey: 'soundboard.sfxSwordDesc',
      icon: <Swords className="w-4 h-4 text-semantic-save" />,
      accentClass: 'border-semantic-save/40 hover:border-semantic-save',
      onPlay: () => audioService.playSwordStrike(),
    },
    {
      id: 'magic',
      titleKey: 'soundboard.sfxMagicTitle',
      descKey: 'soundboard.sfxMagicDesc',
      icon: <Sparkles className="w-4 h-4 text-semantic-magic" />,
      accentClass: 'border-semantic-magic/40 hover:border-semantic-magic',
      onPlay: () => audioService.playMagicBurst(),
    },
    {
      id: 'dragon',
      titleKey: 'soundboard.sfxDragonTitle',
      descKey: 'soundboard.sfxDragonDesc',
      icon: <Flame className="w-4 h-4 text-semantic-damage" />,
      accentClass: 'border-semantic-damage/30 hover:border-semantic-damage',
      onPlay: () => audioService.playDragonRoar(),
    },
    {
      id: 'coins',
      titleKey: 'soundboard.sfxCoinsTitle',
      descKey: 'soundboard.sfxCoinsDesc',
      icon: <Coins className="w-4 h-4 text-accent" />,
      accentClass: 'border-border-accent hover:border-accent',
      onPlay: () => audioService.playCoins(),
    },
    {
      id: 'notif',
      titleKey: 'soundboard.sfxNotifTitle',
      descKey: 'soundboard.sfxNotifDesc',
      icon: <Bell className="w-4 h-4 text-semantic-info" />,
      accentClass: 'border-semantic-info/40 hover:border-semantic-info',
      onPlay: () => audioService.playNotification(),
    },
    {
      id: 'timer',
      titleKey: 'soundboard.sfxTimerTitle',
      descKey: 'soundboard.sfxTimerDesc',
      icon: <Clock className="w-4 h-4 text-semantic-heal" />,
      accentClass: 'border-semantic-heal/40 hover:border-semantic-heal',
      onPlay: () => audioService.playTimer(),
    },
  ];

  const tabItems: TabItem<'player' | 'sfx'>[] = [
    {
      id: 'player',
      label: `${t('soundboard.tabPlayer')} (${customTracks.length})`,
      icon: <FolderOpen className="w-3.5 h-3.5" />,
      title: t('soundboard.tabPlayerTooltip'),
    },
    {
      id: 'sfx',
      label: t('soundboard.tabSfx'),
      icon: <Sparkles className="w-3.5 h-3.5" />,
      title: t('soundboard.tabSfxTooltip'),
    },
  ];

  const getAmbientIcon = (id: AmbientTrackId) => {
    switch (id) {
      case 'tavern':
        return <Music className="h-5 w-5 text-accent" />;
      case 'dungeon':
        return <Key className="h-5 w-5 text-semantic-save" />;
      case 'rain':
        return <CloudRain className="h-5 w-5 text-semantic-info" />;
      case 'campfire':
        return <Flame className="h-5 w-5 text-semantic-warning" />;
      case 'drums':
        return <Swords className="h-5 w-5 text-semantic-damage" />;
      default:
        return <Music className="h-5 w-5 text-accent" />;
    }
  };

  const nowPlayingFooter = currentCustomTrack ? (
    <div className="w-full flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs gap-2">
        <div className="min-w-0">
          <span className="font-semibold text-primary text-xs truncate block">
            {currentCustomTrack.name}
          </span>
          <span className="text-[10px] text-muted flex items-center gap-1 mt-0.5">
            <Folder className="h-3 w-3 inline text-dim" />
            <span>{getTrackBadge(currentCustomTrack).label}</span>
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-muted shrink-0">
          <span className="text-primary">{formatTime(currentTime)}</span> /{' '}
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <RangeSlider
        min="0"
        max={duration || 100}
        step="0.5"
        value={currentTime}
        onChange={(e) => audioService.seek(parseFloat(e.target.value))}
        aria-label={t('soundboard.trackPositionAria')}
        title={t('soundboard.trackPositionTooltip', {
          cur: formatTime(currentTime),
          dur: formatTime(duration),
        })}
      />

      <div className="flex items-center justify-between pt-0.5">
        <Switch
          checked={currentCustomTrack.isLooping}
          onChange={() => audioService.toggleLoop(currentCustomTrack.id)}
          size="sm"
          label={
            <span className="inline-flex items-center gap-1 text-[11px] text-secondary">
              <Repeat className="w-3 h-3" />
              {t('soundboard.loop')}
            </span>
          }
        />

        <div className="flex items-center gap-1.5">
          <Button
            variant="icon"
            size="sm"
            onClick={() => audioService.playPrevTrack()}
            title={t('soundboard.prevTrack')}
          >
            <SkipBack className="w-4 h-4" />
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              isCustomPlaying ? audioService.pauseTrack() : audioService.resumeTrack()
            }
            className="w-8 h-8 rounded-full px-0"
            title={isCustomPlaying ? t('soundboard.pause') : t('soundboard.play')}
          >
            {isCustomPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </Button>

          <Button
            variant="icon"
            size="sm"
            onClick={() => audioService.playNextTrack()}
            title={t('soundboard.nextTrack')}
          >
            <SkipForward className="w-4 h-4" />
          </Button>
        </div>

        <Button
          variant="ghost"
          size="xs"
          onClick={() => audioService.stopTrack()}
          title={t('soundboard.stopTrack')}
          className="text-muted hover:text-semantic-damage"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
        </Button>
      </div>
    </div>
  ) : undefined;

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      side="right"
      widthClassName="w-full max-w-md sm:max-w-xl"
      icon={<Music className="w-4 h-4" />}
      title={t('soundboard.drawerTitle')}
      subtitle={t('soundboard.drawerSubtitle')}
      bodyClassName="p-0 flex flex-col overflow-hidden"
      headerActions={
        <div className="flex items-center gap-1.5">
          <Badge
            variant={isCustomPlaying ? 'accent' : currentAmbient ? 'magic' : 'neutral'}
            size="sm"
          >
            {isCustomPlaying
              ? t('soundboard.trackBadge', {
                  name: currentCustomTrack?.name.slice(0, 15) || '',
                })
              : currentAmbient
              ? t('soundboard.ambientBadge')
              : t('soundboard.readyBadge')}
          </Badge>
          <Button
            variant="ghost"
            size="xs"
            onClick={onClose}
            title={t('soundboard.closeDrawerTitle')}
            className="font-mono text-[10px] text-dim px-1.5"
          >
            Ctrl+B
          </Button>
        </div>
      }
      footer={nowPlayingFooter}
    >
      <div
        className="relative flex-1 flex flex-col overflow-hidden"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isDragging && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-surface-translucent backdrop-blur-md border-2 border-dashed border-accent pointer-events-none">
            <Upload className="w-12 h-12 text-accent mb-3" />
            <h3 className="text-base font-semibold text-primary mb-1">{t('soundboard.dropTitle')}</h3>
            <p className="text-xs text-muted">
              {t('soundboard.dropSubtitle', {
                cat: t(CATEGORY_OPTIONS.find((c) => c.id === uploadCategory)?.labelKey || 'soundboard.catCombat'),
              })}
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.ogg,.webm,.flac,.m4a"
          multiple
          onChange={handleFileInputChange}
          className="hidden"
        />

        {/* Master Controls */}
        <div className="p-3.5 bg-elevated/60 border-b border-hairline flex flex-col gap-2 shrink-0">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted font-semibold uppercase tracking-wider text-[10px]">
                {t('soundboard.masterVolume')}
              </span>
              <Button
                variant={showVolumeMixer ? 'primary' : 'outline'}
                size="xs"
                active={showVolumeMixer}
                onClick={() => setShowVolumeMixer(!showVolumeMixer)}
                title={t('soundboard.mixerTooltip')}
                icon={<SlidersHorizontal className="w-3 h-3" />}
              >
                {t('soundboard.mixer')}
              </Button>
            </div>
            <span className="font-mono tabular-nums text-accent font-semibold">
              {isMuted ? t('soundboard.muted') : `${Math.round(volume * 100)}%`}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant={isMuted ? 'danger' : 'outline'}
              size="xs"
              onClick={handleToggleMute}
              title={isMuted ? t('soundboard.unmute') : t('soundboard.mute')}
              className="px-2"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>

            <div className="flex-1 min-w-0">
              <RangeSlider
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label={t('soundboard.masterVolume')}
                title={t('soundboard.volumeTooltip', { pct: Math.round(volume * 100) })}
              />
            </div>

            {(currentAmbient || isCustomPlaying) && (
              <Button
                variant="danger"
                size="xs"
                onClick={handleStopAll}
                title={t('soundboard.stopAllTooltip')}
                icon={<Square className="w-3 h-3 fill-current" />}
              >
                {t('soundboard.stopAllUpper')}
              </Button>
            )}
          </div>

          {showVolumeMixer && (
            <div className="mt-1 pt-2 border-t border-hairline grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'combat', label: t('soundboard.catCombat') },
                  { id: 'music', label: t('soundboard.tavernShort') },
                  { id: 'ambient', label: t('soundboard.ambientShort') },
                  { id: 'sfx', label: 'SFX' },
                ] as const
              ).map((cat) => (
                <Card key={cat.id} variant="subtle" className="p-2 space-y-1">
                  <div className="flex justify-between text-[10px] text-muted font-semibold">
                    <span>{cat.label}</span>
                    <span className="font-mono tabular-nums text-accent">
                      {Math.round((categoryVolumes[cat.id] ?? 0.8) * 100)}%
                    </span>
                  </div>
                  <RangeSlider
                    min="0"
                    max="1"
                    step="0.05"
                    value={categoryVolumes[cat.id] ?? 0.8}
                    onChange={(e) =>
                      audioService.setCategoryVolume(cat.id, parseFloat(e.target.value))
                    }
                    aria-label={t('soundboard.categoryVolumeAria', { cat: cat.label })}
                    title={t('soundboard.categoryVolumeTooltip', {
                      cat: cat.label,
                      pct: Math.round((categoryVolumes[cat.id] ?? 0.8) * 100),
                    })}
                  />
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 pt-1 bg-surface shrink-0">
          <Tabs
            items={tabItems}
            activeId={activeTab}
            onChange={setActiveTab}
            variant="underline"
            size="sm"
          />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'player' ? (
            <div className="space-y-4">
              <Card variant="subtle" className="p-3.5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-xs font-semibold text-primary flex items-center gap-1.5">
                      <Upload className="w-4 h-4 text-accent" />
                      <span>{t('soundboard.addLocalTracks')}</span>
                    </h3>
                    <p className="text-[11px] text-muted mt-0.5">
                      {t('soundboard.addLocalTracksHint')}
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    title={t('soundboard.chooseFilesTooltip')}
                    icon={<FolderOpen className="w-4 h-4" />}
                    className="shrink-0"
                  >
                    {t('soundboard.chooseFilesBtn')}
                  </Button>
                </div>

                <div className="pt-2 border-t border-hairline">
                  <span className="text-[10px] text-muted uppercase tracking-wider font-semibold block mb-1.5">
                    {t('soundboard.uploadCategoryLabel')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORY_OPTIONS.map((opt) => (
                      <Button
                        key={opt.id}
                        variant={uploadCategory === opt.id ? 'primary' : 'outline'}
                        size="xs"
                        active={uploadCategory === opt.id}
                        onClick={() => setUploadCategory(opt.id)}
                        title={t('soundboard.uploadCategoryTooltip', { cat: t(opt.labelKey) })}
                        icon={opt.icon}
                      >
                        {t(opt.labelKey)}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="p-2 rounded bg-canvas border border-dashed border-hairline text-center">
                  <span className="text-[11px] text-muted flex items-center justify-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5 text-accent flex-shrink-0" />
                    <span>{t('soundboard.dragHint')}</span>
                  </span>
                </div>
              </Card>

              <div className="space-y-2">
                <Input
                  icon={<Search className="w-3.5 h-3.5" />}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClear={() => setSearchQuery('')}
                  placeholder={t('soundboard.searchPlaceholder')}
                  aria-label={t('soundboard.searchAria')}
                />

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <Button
                    variant={selectedFilter === 'all' ? 'primary' : 'outline'}
                    size="xs"
                    active={selectedFilter === 'all'}
                    onClick={() => setSelectedFilter('all')}
                    title={t('soundboard.filterAllTooltip')}
                    className="whitespace-nowrap rounded-full"
                  >
                    <span>{t('soundboard.filterAll')}</span>
                    <span className="opacity-75 text-[10px] font-mono tabular-nums">({counts.all})</span>
                  </Button>

                  {CATEGORY_OPTIONS.map((opt) => {
                    const count = counts[opt.id] ?? 0;
                    const active = selectedFilter === opt.id;
                    return (
                      <Button
                        key={opt.id}
                        variant={active ? 'primary' : 'outline'}
                        size="xs"
                        active={active}
                        onClick={() => setSelectedFilter(opt.id)}
                        title={t('soundboard.filterCatTooltip', { cat: t(opt.labelKey) })}
                        icon={opt.icon}
                        className="whitespace-nowrap rounded-full"
                      >
                        <span>{t(opt.labelKey)}</span>
                        <span className="opacity-75 text-[10px] font-mono tabular-nums">({count})</span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                {filteredTracks.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<Music className="w-5 h-5" />}
                    title={
                      customTracks.length === 0
                        ? t('soundboard.emptyBoard')
                        : t('soundboard.emptyFilter')
                    }
                    className="rounded-lg bg-canvas border border-hairline"
                  />
                ) : (
                  filteredTracks.map((track) => {
                    const isActive = currentCustomTrack?.id === track.id;
                    const badge = getTrackBadge(track);

                    return (
                      <Card
                        key={track.id}
                        variant="interactive"
                        active={isActive}
                        onClick={() => audioService.playTrack(track.id)}
                        className={clsx(
                          'p-2.5 flex items-center justify-between gap-3 cursor-pointer',
                          isActive && 'border-border-accent bg-active'
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <Button
                            variant={isActive && isCustomPlaying ? 'primary' : 'outline'}
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              audioService.playTrack(track.id);
                            }}
                            className="w-7 h-7 rounded-full px-0 shrink-0"
                            title={
                              isActive && isCustomPlaying
                                ? t('soundboard.pause')
                                : t('soundboard.play')
                            }
                          >
                            {isActive && isCustomPlaying ? (
                              <Pause className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            )}
                          </Button>

                          <div className="min-w-0 flex-1">
                            <h4
                              className={clsx(
                                'text-xs font-semibold truncate',
                                isActive ? 'text-accent' : 'text-primary'
                              )}
                            >
                              {track.name}
                            </h4>

                            <div className="flex items-center gap-2 mt-0.5">
                              <Badge variant={badge.variant} size="sm" icon={badge.icon}>
                                {badge.label}
                              </Badge>

                              {track.duration ? (
                                <span className="text-[10px] text-dim font-mono tabular-nums">
                                  {formatTime(track.duration)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant={track.isLooping ? 'primary' : 'ghost'}
                            size="xs"
                            active={track.isLooping}
                            onClick={(e) => {
                              e.stopPropagation();
                              audioService.toggleLoop(track.id);
                            }}
                            title={
                              track.isLooping
                                ? t('soundboard.loopOn')
                                : t('soundboard.loopOff')
                            }
                          >
                            <Repeat className="w-3.5 h-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              audioService.deleteTrack(track.id);
                            }}
                            title={t('soundboard.deleteTrackTooltip')}
                            className="text-dim hover:text-semantic-damage"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <SectionHeader
                  title={t('soundboard.sfxSectionTitle')}
                  icon={<Zap className="w-3.5 h-3.5 text-accent" />}
                />
                <div className="grid grid-cols-2 gap-2">
                  {sfxButtons.map((sfx) => (
                    <Card
                      key={sfx.id}
                      variant="interactive"
                      className={clsx('p-3 cursor-pointer flex flex-col gap-1', sfx.accentClass)}
                      onClick={sfx.onPlay}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          sfx.onPlay();
                        }
                      }}
                      title={`${t('soundboard.play')}: ${t(sfx.titleKey)}`}
                    >
                      <div className="flex items-center gap-1.5 text-primary font-semibold text-xs">
                        {sfx.icon}
                        <span>{t(sfx.titleKey)}</span>
                      </div>
                      <span className="text-[11px] text-muted">{t(sfx.descKey)}</span>
                    </Card>
                  ))}
                </div>
              </div>

              <div>
                <SectionHeader
                  title={t('soundboard.ambientSectionTitle')}
                  icon={<Music className="w-3.5 h-3.5 text-semantic-magic" />}
                  action={
                    currentAmbient && (
                      <Badge variant="heal" size="sm">
                        {t('soundboard.playingBadge')}
                      </Badge>
                    )
                  }
                />

                <div className="space-y-2">
                  {AMBIENT_TRACKS.map((track) => {
                    const isActive = currentAmbient === track.id;
                    const ambientName = isRu ? track.name : (track.nameEn || track.name);
                    const ambientDesc = isRu ? track.desc : (track.descEn || track.desc);

                    return (
                      <Card
                        key={track.id}
                        variant="interactive"
                        active={isActive}
                        onClick={() => audioService.toggleAmbientTrack(track.id)}
                        className={clsx(
                          'p-3 flex items-center justify-between gap-3 cursor-pointer',
                          isActive && 'border-semantic-magic bg-active'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="shrink-0">{getAmbientIcon(track.id)}</span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4
                                className={clsx(
                                  'text-xs font-semibold truncate',
                                  isActive ? 'text-accent' : 'text-primary'
                                )}
                              >
                                {ambientName}
                              </h4>
                              {isActive && (
                                <Badge variant="magic" size="sm">
                                  {t('soundboard.activeUpper')}
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted truncate mt-0.5">{ambientDesc}</p>
                          </div>
                        </div>

                        <Button
                          variant={isActive ? 'primary' : 'outline'}
                          size="xs"
                          className="w-8 h-8 rounded-full px-0 shrink-0"
                          title={
                            isActive
                              ? t('soundboard.stopAmbient')
                              : t('soundboard.playAmbient')
                          }
                        >
                          {isActive ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </Button>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
