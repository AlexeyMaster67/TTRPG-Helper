import React from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { PartyMember } from '../../../types/party';
import { Badge, Button, Card, Input, Select } from '../../ui';

export interface SheetResourcesTabProps {
  member: PartyMember;
  newResourceName: string;
  newResourceMax: number;
  newResourceReset: 'short' | 'long';
  onChangeName: (name: string) => void;
  onChangeMax: (max: number) => void;
  onChangeReset: (reset: 'short' | 'long') => void;
  onAddResource: () => void;
  onRemoveResource: (resId: string) => void;
  onAdjustResource: (resId: string, delta: number) => void;
}

export const SheetResourcesTab: React.FC<SheetResourcesTabProps> = ({
  member,
  newResourceName,
  newResourceMax,
  newResourceReset,
  onChangeName,
  onChangeMax,
  onChangeReset,
  onAddResource,
  onRemoveResource,
  onAdjustResource,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <Card
        variant="subtle"
        className="flex items-center gap-2 p-3 border-hairline flex-wrap"
      >
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder={t('sheet.resourceNamePlaceholder')}
            value={newResourceName}
            onChange={(e) => onChangeName(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-muted text-[10px]">{t('sheet.maxColon')}</span>
          <Input
            numeric
            type="number"
            min={1}
            value={newResourceMax}
            onChange={(e) => onChangeMax(parseInt(e.target.value, 10) || 1)}
            className="w-16"
          />
        </div>
        <div className="w-44">
          <Select
            value={newResourceReset}
            onChange={(e) => onChangeReset(e.target.value as 'short' | 'long')}
            options={[
              { value: 'short', label: t('sheet.resetShortOption') },
              { value: 'long', label: t('sheet.resetLongOption') },
            ]}
          />
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={onAddResource}
          icon={<Plus className="w-3.5 h-3.5" />}
        >
          {t('party.addBtn')}
        </Button>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(member.resources || []).map((res) => (
          <Card
            key={res.id}
            variant="elevated"
            className="p-3.5 border-hairline hover:border-border-accent flex flex-col justify-between gap-3 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-primary">{res.name}</h4>
                <Badge variant="neutral" size="sm" className="font-mono">
                  {t('sheet.recoveryText', {
                    type:
                      res.resetOn === 'short'
                        ? t('sheet.shortRestWord')
                        : t('sheet.longRestWord'),
                  })}
                </Badge>
              </div>
              <Button
                variant="icon"
                size="xs"
                onClick={() => onRemoveResource(res.id)}
                title={t('sheet.removeResourceTooltip')}
                aria-label={t('sheet.removeResourceTooltip')}
                className="text-muted hover:text-semantic-damage"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>

            <Card
              variant="subtle"
              className="flex items-center justify-between p-2 border-hairline"
            >
              <span className="text-xs text-muted">{t('sheet.availableCharges')}</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => onAdjustResource(res.id, -1)}
                  disabled={res.current <= 0}
                  title={t('sheet.spendChargeTooltip')}
                  aria-label={t('sheet.spendChargeTooltip')}
                >
                  <Minus className="w-3.5 h-3.5" />
                </Button>
                <span className="font-mono tabular-nums text-base font-bold text-accent px-1">
                  {res.current} / {res.max}
                </span>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => onAdjustResource(res.id, 1)}
                  disabled={res.current >= res.max}
                  title={t('sheet.recoverChargeTooltip')}
                  aria-label={t('sheet.recoverChargeTooltip')}
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          </Card>
        ))}
      </div>
    </div>
  );
};
