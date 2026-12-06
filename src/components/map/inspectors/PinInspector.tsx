import { AlertTriangle, Coins, MapPin as MapPinIcon, ScrollText, Send, Trash2, X } from 'lucide-react';
import { MapPin, MapPinInteractionType } from '../../../types/map';
import { useTranslation } from '../../../i18n';
import { broadcastService } from '../../../services/broadcastService';
import { Button, Card, Input, Select, Switch, Textarea } from '../../ui';

interface PinInspectorProps {
  pin: MapPin;
  scale: number;
  panX: number;
  panY: number;
  containerSize: { width: number; height: number };
  onUpdate: (id: string, updates: Partial<MapPin>) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

export function PinInspector({
  pin,
  scale,
  panX,
  panY,
  containerSize,
  onUpdate,
  onRemove,
  onClose,
}: PinInspectorProps) {
  const { t } = useTranslation();

  return (
    <Card
      variant="elevated"
      className="absolute z-[var(--z-popover,40)] p-3.5 w-80 text-xs"
      style={{
        left: Math.min(Math.max(16, pin.x * scale + panX + 20), Math.max(16, containerSize.width - 340)),
        top: Math.min(Math.max(16, pin.y * scale + panY - 60), Math.max(16, containerSize.height - 320)),
      }}
    >
      <div className="flex items-center justify-between border-b border-hairline pb-2 mb-3">
        <div className="flex items-center gap-1.5 font-heading font-semibold text-accent text-sm">
          <MapPinIcon className="h-4 w-4" />
          <span>{t('map.pinTitle')}</span>
        </div>
        <Button
          variant="icon"
          size="xs"
          onClick={onClose}
          aria-label={t('common.close')}
          title={t('common.close')}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-[11px] text-muted uppercase font-semibold tracking-wider block mb-1">
            {t('map.pinTypeLabel')}
          </label>
          <Select
            value={pin.interactionType || 'note'}
            options={[
              { value: 'note', label: t('map.pinTypeNote') },
              { value: 'loot', label: t('map.pinTypeLoot') },
              { value: 'trap', label: t('map.pinTypeTrap') },
              { value: 'handout', label: t('map.pinTypeHandout') },
            ]}
            onChange={(e) =>
              onUpdate(pin.id, { interactionType: e.target.value as MapPinInteractionType })
            }
          />
        </div>

        <div>
          <label className="text-[11px] text-muted uppercase font-semibold tracking-wider block mb-1">
            {t('map.pinTitleLabel')}
          </label>
          <Input
            type="text"
            value={pin.title}
            onChange={(e) => onUpdate(pin.id, { title: e.target.value })}
            placeholder={t('map.pinTitlePlaceholder')}
          />
        </div>

        <div>
          <label className="text-[11px] text-muted uppercase font-semibold tracking-wider block mb-1">
            {t('map.pinDescLabel')}
          </label>
          <Textarea
            rows={3}
            value={pin.description}
            onChange={(e) => onUpdate(pin.id, { description: e.target.value })}
            placeholder={t('map.pinDescPlaceholder')}
            className="resize-none"
          />
        </div>

        {pin.interactionType === 'loot' && (
          <div className="p-2 rounded border border-hairline bg-canvas/50 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted block mb-0.5">{t('map.pinLootGold')}</label>
                <Input
                  type="number"
                  value={pin.lootGold ?? 0}
                  onChange={(e) => onUpdate(pin.id, { lootGold: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="flex items-end">
                <Button
                  variant={pin.lootClaimed ? 'secondary' : 'success'}
                  size="xs"
                  className="w-full"
                  icon={<Coins className="w-3 h-3" />}
                  onClick={() => {
                    const nextClaimed = !pin.lootClaimed;
                    onUpdate(pin.id, { lootClaimed: nextClaimed, isSecret: false });
                    if (nextClaimed) {
                      broadcastService.send({
                        type: 'BROADCAST_HANDOUT',
                        payload: {
                          id: `loot_${pin.id}_${Date.now()}`,
                          title: pin.title || t('map.pinTypeLoot'),
                          content: `${pin.lootGold ? `${pin.lootGold} gp\n` : ''}${pin.lootItems || pin.description || ''}`.trim(),
                          type: 'clue',
                          timestamp: Date.now(),
                        },
                      });
                    }
                  }}
                >
                  <span>{pin.lootClaimed ? t('map.pinLootClaimed') : t('map.pinClaimLoot')}</span>
                </Button>
              </div>
            </div>
            <div>
              <label className="text-[10px] text-muted block mb-0.5">{t('map.pinLootItems')}</label>
              <Input
                value={pin.lootItems ?? ''}
                onChange={(e) => onUpdate(pin.id, { lootItems: e.target.value })}
                placeholder={t('map.pinLootItemsPlaceholder')}
              />
            </div>
          </div>
        )}

        {pin.interactionType === 'trap' && (
          <div className="p-2 rounded border border-hairline bg-canvas/50 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted block mb-0.5">{t('map.pinTrapDc')}</label>
                <Input
                  type="number"
                  value={pin.trapDc ?? 14}
                  onChange={(e) => onUpdate(pin.id, { trapDc: Number(e.target.value) || 10 })}
                />
              </div>
              <div>
                <label className="text-[10px] text-muted block mb-0.5">{t('map.pinTrapDamage')}</label>
                <Input
                  value={pin.trapDamage ?? '2d6'}
                  onChange={(e) => onUpdate(pin.id, { trapDamage: e.target.value })}
                />
              </div>
            </div>
            <Button
              variant={pin.trapTriggered ? 'secondary' : 'danger'}
              size="xs"
              className="w-full"
              icon={<AlertTriangle className="w-3 h-3" />}
              onClick={() => onUpdate(pin.id, { trapTriggered: !pin.trapTriggered, isSecret: false })}
            >
              <span>{pin.trapTriggered ? t('map.pinTrapDisarm') : t('map.pinTrapTrigger')}</span>
            </Button>
          </div>
        )}

        {pin.interactionType === 'handout' && (
          <div className="p-2 rounded border border-hairline bg-canvas/50 space-y-2">
            <Button
              variant="primary"
              size="xs"
              className="w-full"
              icon={<Send className="w-3 h-3" />}
              onClick={() => {
                onUpdate(pin.id, { isSecret: false });
                broadcastService.send({
                  type: 'BROADCAST_HANDOUT',
                  payload: {
                    id: `pin_handout_${pin.id}_${Date.now()}`,
                    title: pin.handoutTitle || pin.title || t('map.pinTypeHandout'),
                    content: pin.description || '',
                    type: 'scroll',
                    timestamp: Date.now(),
                  },
                });
              }}
            >
              <ScrollText className="w-3 h-3 mr-1" />
              <span>{t('map.pinSendHandout')}</span>
            </Button>
          </div>
        )}

        <div className="pt-0.5">
          <Switch
            size="sm"
            checked={pin.isSecret}
            onChange={(checked) => onUpdate(pin.id, { isSecret: checked })}
            label={t('map.pinSecretLabel')}
          />
        </div>

        <div className="pt-2.5 flex items-center justify-between border-t border-hairline">
          <Button
            variant="danger"
            size="xs"
            icon={<Trash2 className="h-3 w-3" />}
            onClick={() => onRemove(pin.id)}
          >
            {t('common.delete')}
          </Button>
          <Button
            variant="primary"
            size="xs"
            onClick={onClose}
          >
            {t('common.done')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
