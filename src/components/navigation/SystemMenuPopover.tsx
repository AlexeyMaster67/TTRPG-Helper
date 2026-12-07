import React, { useState } from 'react';
import {
  Settings,
  Download,
  Upload,
  Volume2,
  BookOpen,
  Languages,
  SlidersHorizontal,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { Button, Popover, SectionHeader } from '../ui';

interface SystemMenuPopoverProps {
  onOpenSettings: () => void;
  onOpenSoundboard: () => void;
  onOpenRules: () => void;
  onExportSession: () => void;
  onImportSession: () => void;
}

export const SystemMenuPopover: React.FC<SystemMenuPopoverProps> = ({
  onOpenSettings,
  onOpenSoundboard,
  onOpenRules,
  onExportSession,
  onImportSession,
}) => {
  const { t, language, toggleLanguage } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const runAndClose = (fn: () => void) => {
    setIsOpen(false);
    fn();
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
      align="right"
      panelClassName="w-60 p-2 space-y-2 select-none"
      trigger={
        <Button
          variant="icon"
          size="sm"
          active={isOpen}
          title={t('header.systemMenu')}
          aria-label={t('header.systemMenu')}
          aria-expanded={isOpen}
        >
          <Settings className="h-3.5 w-3.5" />
        </Button>
      }
    >
      <div className="space-y-0.5">
        <SectionHeader title={t('masterTools.sectionBattle')} className="px-2 pt-0.5" />
        <Button
          variant="ghost"
          size="sm"
          icon={<Volume2 className="h-3.5 w-3.5 text-muted" />}
          onClick={() => runAndClose(onOpenSoundboard)}
          className="w-full justify-between px-2"
        >
          <span>{t('masterTools.soundboard')}</span>
          <kbd className="text-[10px] font-mono text-dim">Ctrl+B</kbd>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<BookOpen className="h-3.5 w-3.5 text-muted" />}
          onClick={() => runAndClose(onOpenRules)}
          className="w-full justify-start px-2"
        >
          <span>{t('masterTools.rulesCheatSheet')}</span>
        </Button>
      </div>

      <div className="border-t border-hairline pt-2 space-y-0.5">
        <SectionHeader title={t('masterTools.sectionData')} className="px-2" />
        <Button
          variant="ghost"
          size="sm"
          icon={<Download className="h-3.5 w-3.5 text-muted" />}
          onClick={() => runAndClose(onExportSession)}
          className="w-full justify-start px-2"
        >
          <span>{t('masterTools.exportSession')}</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Upload className="h-3.5 w-3.5 text-muted" />}
          onClick={() => runAndClose(onImportSession)}
          className="w-full justify-start px-2"
        >
          <span>{t('masterTools.importSession')}</span>
        </Button>
      </div>

      <div className="border-t border-hairline pt-2 space-y-0.5">
        <Button
          variant="ghost"
          size="sm"
          icon={<Languages className="h-3.5 w-3.5 text-muted" />}
          onClick={() => toggleLanguage()}
          className="w-full justify-between px-2"
        >
          <span>{t('header.switchLanguage')}</span>
          <span className="font-mono text-[10px] font-semibold text-accent uppercase">
            {language}
          </span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<SlidersHorizontal className="h-3.5 w-3.5 text-muted" />}
          onClick={() => runAndClose(onOpenSettings)}
          className="w-full justify-start px-2"
        >
          <span>{t('header.settings')}</span>
        </Button>
      </div>
    </Popover>
  );
};
