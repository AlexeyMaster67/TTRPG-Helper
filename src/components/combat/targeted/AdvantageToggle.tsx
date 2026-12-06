import { RollMode } from '../../../types/dnd5e';
import { useTranslation } from '../../../i18n';
import { Tabs } from '../../ui';

export interface AdvantageToggleProps {
  advMode: RollMode;
  onAdvModeChange: (mode: RollMode) => void;
}

export function AdvantageToggle({
  advMode,
  onAdvModeChange,
}: AdvantageToggleProps) {
  const { t } = useTranslation();

  const items = [
    { id: 'normal' as const, label: t('targetedAttack.normalOption') },
    { id: 'advantage' as const, label: t('targetedAttack.advantageOption') },
    { id: 'disadvantage' as const, label: t('targetedAttack.disadvantageOption') },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="text-[11px] font-medium text-muted">
        {t('targetedAttack.rollModifierLabel')}
      </span>
      <Tabs
        variant="segmented"
        size="xs"
        items={items}
        activeId={advMode}
        onChange={onAdvModeChange}
      />
    </div>
  );
}
