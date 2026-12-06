import { Armchair, Trash2 } from 'lucide-react';
import { TACTICAL_PROP_DEFS } from '../../../data/tacticalProps';
import { useTranslation } from '../../../i18n';
import { useMapStore } from '../../../store/mapStore';
import { Button, Popover, Tooltip } from '../../ui';

export function PropsPopover() {
  const { t } = useTranslation();
  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const props = useMapStore((s) => s.props);
  const activePropType = useMapStore((s) => s.activePropType);
  const setActivePropType = useMapStore((s) => s.setActivePropType);
  const clearProps = useMapStore((s) => s.clearProps);

  const label = t('map.toolPropLabel');

  return (
    <Popover
      align="center"
      placement="top"
      panelClassName="w-64 p-2.5 space-y-2"
      trigger={
        <Tooltip content={t('map.toolPropTip')}>
          <Button
            variant="icon"
            size="sm"
            active={activeTool === 'prop'}
            aria-label={label}
            className="relative"
            onClick={() => {
              if (activeTool !== 'prop') setActiveTool('prop');
            }}
          >
            <Armchair className="h-3.5 w-3.5 text-semantic-heal" />
            <span className="sr-only">{label}</span>
            {props.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-semantic-heal leading-none">
                {props.length}
              </span>
            )}
          </Button>
        </Tooltip>
      }
    >
      {(close) => (
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-hairline pb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              {t('map.propsPickerTitle')}
            </span>
            {props.length > 0 && (
              <Button
                variant="danger"
                size="xs"
                icon={<Trash2 className="w-3 h-3" />}
                onClick={() => {
                  clearProps();
                  close();
                }}
              >
                {t('map.clearProps')}
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1 max-h-56 overflow-y-auto pr-0.5">
            {TACTICAL_PROP_DEFS.map((def) => (
              <Button
                key={def.id}
                variant={activePropType === def.id && activeTool === 'prop' ? 'primary' : 'secondary'}
                size="xs"
                className="justify-start"
                onClick={() => {
                  setActivePropType(def.id);
                  setActiveTool('prop');
                  close();
                }}
              >
                <span className="truncate">{t(def.labelKey as any)}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
    </Popover>
  );
}
