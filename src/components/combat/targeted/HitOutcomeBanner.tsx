import { useTranslation } from '../../../i18n';
import { Badge } from '../../ui';
import clsx from 'clsx';

export interface HitOutcomeBannerProps {
  isHit: boolean;
  isCrit: boolean;
  hitOutcomeText: string;
}

export function HitOutcomeBanner({
  isHit,
  isCrit,
  hitOutcomeText,
}: HitOutcomeBannerProps) {
  const { t } = useTranslation();

  const badgeText = isCrit
    ? t('targetedAttack.critBanner')
    : isHit
    ? t('targetedAttack.hitBanner')
    : t('targetedAttack.missBanner');

  const badgeVariant = isCrit ? 'heal' : isHit ? 'accent' : 'damage';

  return (
    <div
      className={clsx(
        'px-3 py-2 rounded-md text-xs font-mono font-medium border flex flex-wrap items-center justify-between gap-2 min-w-0',
        isCrit
          ? 'bg-semantic-heal/10 border-semantic-heal/40 text-semantic-heal'
          : isHit
          ? 'bg-accent-subtle border-border-accent text-primary'
          : 'bg-semantic-damage/10 border-semantic-damage/30 text-semantic-damage'
      )}
    >
      <span className="break-words min-w-0 flex-1 leading-snug">{hitOutcomeText}</span>
      <Badge variant={badgeVariant} size="sm" className="uppercase font-bold shrink-0">
        {badgeText}
      </Badge>
    </div>
  );
}
