import React from 'react';
import {
  Swords,
  Sparkles,
  MapPin,
  Scroll,
  User,
  Coins,
  Volume2,
  BookOpen,
  ArrowUpRight,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { Card } from '../ui';

export interface WorkshopViewProps {
  onOpenEncounters: () => void;
  onOpenTokenForge: () => void;
  onOpenProceduralMap: () => void;
  onOpenHandouts: () => void;
  onOpenNpcGenerator: () => void;
  onOpenLoot: () => void;
  onOpenSoundboard: () => void;
  onOpenRules: () => void;
}

interface WorkshopItem {
  id: string;
  titleKey: string;
  descKey: string;
  icon: React.ReactNode;
  shortcut?: string;
  onOpen: () => void;
}

export const WorkshopView: React.FC<WorkshopViewProps> = ({
  onOpenEncounters,
  onOpenTokenForge,
  onOpenProceduralMap,
  onOpenHandouts,
  onOpenNpcGenerator,
  onOpenLoot,
  onOpenSoundboard,
  onOpenRules,
}) => {
  const { t } = useTranslation();

  const prepItems: WorkshopItem[] = [
    {
      id: 'encounters',
      titleKey: 'masterTools.encounters',
      descKey: 'masterTools.encountersDesc',
      icon: <Swords className="h-4 w-4" />,
      onOpen: onOpenEncounters,
    },
    {
      id: 'token-forge',
      titleKey: 'masterTools.tokenForge',
      descKey: 'masterTools.tokenForgeDesc',
      icon: <Sparkles className="h-4 w-4" />,
      onOpen: onOpenTokenForge,
    },
    {
      id: 'procedural-map',
      titleKey: 'masterTools.proceduralMap',
      descKey: 'masterTools.proceduralMapDesc',
      icon: <MapPin className="h-4 w-4" />,
      onOpen: onOpenProceduralMap,
    },
    {
      id: 'handouts',
      titleKey: 'masterTools.handouts',
      descKey: 'masterTools.handoutsDesc',
      icon: <Scroll className="h-4 w-4" />,
      onOpen: onOpenHandouts,
    },
  ];

  const improvItems: WorkshopItem[] = [
    {
      id: 'npc',
      titleKey: 'masterTools.npcGenerator',
      descKey: 'masterTools.npcGeneratorDesc',
      icon: <User className="h-4 w-4" />,
      onOpen: onOpenNpcGenerator,
    },
    {
      id: 'loot',
      titleKey: 'masterTools.lootGenerator',
      descKey: 'masterTools.lootGeneratorDesc',
      icon: <Coins className="h-4 w-4" />,
      onOpen: onOpenLoot,
    },
    {
      id: 'soundboard',
      titleKey: 'masterTools.soundboard',
      descKey: 'masterTools.soundboardDesc',
      icon: <Volume2 className="h-4 w-4" />,
      shortcut: 'Ctrl+B',
      onOpen: onOpenSoundboard,
    },
    {
      id: 'rules',
      titleKey: 'masterTools.rulesCheatSheet',
      descKey: 'masterTools.rulesCheatSheetDesc',
      icon: <BookOpen className="h-4 w-4" />,
      onOpen: onOpenRules,
    },
  ];

  const renderGroup = (title: string, items: WorkshopItem[]) => (
    <section className="space-y-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted px-0.5">
        {title}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => (
          <Card
            key={item.id}
            variant="interactive"
            role="button"
            tabIndex={0}
            onClick={item.onOpen}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                item.onOpen();
              }
            }}
            className="group flex flex-col justify-between gap-4 p-4 text-left bg-surface"
          >
            <div className="flex items-start justify-between gap-2 w-full">
              <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-elevated text-secondary group-hover:text-accent transition-colors">
                {item.icon}
              </div>
              <div className="flex items-center gap-1.5">
                {item.shortcut && (
                  <kbd className="rounded-xs bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-dim border border-hairline">
                    {item.shortcut}
                  </kbd>
                )}
                <ArrowUpRight className="h-3.5 w-3.5 text-dim opacity-0 group-hover:opacity-100 group-hover:text-accent transition-opacity" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-primary group-hover:text-accent transition-colors">
                {t(item.titleKey)}
              </div>
              <p className="text-xs text-muted leading-relaxed line-clamp-2 m-0">
                {t(item.descKey)}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );

  return (
    <div className="flex-1 h-full overflow-y-auto bg-canvas px-6 py-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-1 border-b border-hairline pb-4">
          <h1 className="text-lg font-bold tracking-tight text-primary m-0">
            {t('masterTools.workshopTitle')}
          </h1>
          <p className="text-xs text-muted m-0">{t('masterTools.workshopSubtitle')}</p>
        </header>

        {renderGroup(t('masterTools.sectionPrep'), prepItems)}
        {renderGroup(t('masterTools.sectionImprov'), improvItems)}
      </div>
    </div>
  );
};
