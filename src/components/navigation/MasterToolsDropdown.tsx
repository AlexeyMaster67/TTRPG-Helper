import React, { useState } from 'react';
import {
  Wrench,
  ChevronDown,
  Scroll,
  Swords,
  Coins,
  Sparkles,
  Volume2,
  BookOpen,
  User,
  Download,
  Upload,
  MapPin,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from '../../i18n';
import { Button, Popover, SectionHeader } from '../ui';

interface MasterToolsDropdownProps {
  onOpenLoot: () => void;
  onOpenHandouts: () => void;
  onOpenEncounters: () => void;
  onOpenSoundboard: () => void;
  onOpenTokenForge: () => void;
  onOpenProceduralMap: () => void;
  onOpenNpcGenerator: () => void;
  onOpenRules: () => void;
  onExportSession: () => void;
  onImportSession: () => void;
}

interface ToolMenuItem {
  id: string;
  labelKey: string;
  descKey: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export const MasterToolsDropdown: React.FC<MasterToolsDropdownProps> = ({
  onOpenLoot,
  onOpenHandouts,
  onOpenEncounters,
  onOpenSoundboard,
  onOpenTokenForge,
  onOpenProceduralMap,
  onOpenNpcGenerator,
  onOpenRules,
  onExportSession,
  onImportSession,
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const sections: Array<{ id: string; titleKey: string; items: ToolMenuItem[] }> = [
    {
      id: 'plot',
      titleKey: 'masterTools.sectionPlot',
      items: [
        {
          id: 'loot',
          labelKey: 'masterTools.lootGenerator',
          descKey: 'masterTools.lootGeneratorDesc',
          icon: <Coins className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenLoot,
        },
        {
          id: 'npc',
          labelKey: 'masterTools.npcGenerator',
          descKey: 'masterTools.npcGeneratorDesc',
          icon: <User className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenNpcGenerator,
        },
        {
          id: 'handouts',
          labelKey: 'masterTools.handouts',
          descKey: 'masterTools.handoutsDesc',
          icon: <Scroll className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenHandouts,
        },
        {
          id: 'encounters',
          labelKey: 'masterTools.encounters',
          descKey: 'masterTools.encountersDesc',
          icon: <Swords className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenEncounters,
        },
      ],
    },
    {
      id: 'battle',
      titleKey: 'masterTools.sectionBattle',
      items: [
        {
          id: 'soundboard',
          labelKey: 'masterTools.soundboard',
          descKey: 'masterTools.soundboardDesc',
          icon: <Volume2 className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenSoundboard,
        },
        {
          id: 'token-forge',
          labelKey: 'masterTools.tokenForge',
          descKey: 'masterTools.tokenForgeDesc',
          icon: <Sparkles className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenTokenForge,
        },
        {
          id: 'procedural-map',
          labelKey: 'masterTools.proceduralMap',
          descKey: 'masterTools.proceduralMapDesc',
          icon: <MapPin className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenProceduralMap,
        },
      ],
    },
    {
      id: 'data',
      titleKey: 'masterTools.sectionData',
      items: [
        {
          id: 'rules',
          labelKey: 'masterTools.rulesCheatSheet',
          descKey: 'masterTools.rulesCheatSheetDesc',
          icon: <BookOpen className="h-3.5 w-3.5 text-muted" />,
          onSelect: onOpenRules,
        },
        {
          id: 'export',
          labelKey: 'masterTools.exportSession',
          descKey: 'masterTools.exportSessionDesc',
          icon: <Download className="h-3.5 w-3.5 text-muted" />,
          onSelect: onExportSession,
        },
        {
          id: 'import',
          labelKey: 'masterTools.importSession',
          descKey: 'masterTools.importSessionDesc',
          icon: <Upload className="h-3.5 w-3.5 text-muted" />,
          onSelect: onImportSession,
        },
      ],
    },
  ];

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
      align="right"
      panelClassName="w-64 p-2 space-y-2 select-none"
      trigger={
        <Button
          variant="ghost"
          size="sm"
          active={isOpen}
          title={t('header.masterToolsTitle')}
          aria-label={t('header.masterToolsTitle')}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          icon={<Wrench className="h-3.5 w-3.5 text-accent" />}
        >
          <span className="hidden sm:inline">{t('header.masterTools')}</span>
          <ChevronDown
            className={clsx(
              'h-3 w-3 text-muted transition-transform duration-150',
              isOpen && 'rotate-180 text-accent'
            )}
          />
        </Button>
      }
    >
      {(close) => (
        <div role="menu" className="space-y-2">
          {sections.map((section, idx) => (
            <React.Fragment key={section.id}>
              {idx > 0 && <div className="h-px bg-hairline" />}
              <div>
                <SectionHeader title={t(section.titleKey)} className="mb-1 pb-1 px-2" />
                <div className="space-y-0.5">
                  {section.items.map((item) => (
                    <Button
                      key={item.id}
                      variant="ghost"
                      size="sm"
                      role="menuitem"
                      title={t(item.descKey)}
                      icon={item.icon}
                      onClick={() => {
                        item.onSelect();
                        close();
                      }}
                      className="w-full justify-start text-left font-normal"
                    >
                      <span className="truncate">{t(item.labelKey)}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </Popover>
  );
};
