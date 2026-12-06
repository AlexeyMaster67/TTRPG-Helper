import { useState } from 'react';
import clsx from 'clsx';
import { WeaponMasteryProperty } from '../../types/dnd5e';
import { useTranslation } from '../../i18n';

export interface MasteryDefinition {
  code: string;
  codeEn: string;
  nameEn: string;
  nameRu: string;
  badgeBg: string;
  borderColor: string;
  textColor: string;
  triggerRu: string;
  triggerEn: string;
  mechanicRu: string;
  mechanicEn: string;
}

export const MASTERY_SPECS: Record<string, MasteryDefinition> = {
  Slow: {
    code: 'ЗАМ',
    codeEn: 'SLOW',
    nameEn: 'Slow',
    nameRu: 'Замедление',
    badgeBg: 'bg-semantic-save/10',
    borderColor: 'border-semantic-save/30',
    textColor: 'text-semantic-save',
    triggerRu: 'Попадание атакой',
    triggerEn: 'Attack hit',
    mechanicRu: 'Снижает скорость цели на 10 футов до начала вашего следующего хода (не суммируется).',
    mechanicEn: "Reduces target's Speed by 10 feet until the start of your next turn (does not stack).",
  },
  Topple: {
    code: 'ОПР',
    codeEn: 'TOPPLE',
    nameEn: 'Topple',
    nameRu: 'Опрокидывание',
    badgeBg: 'bg-semantic-warning/10',
    borderColor: 'border-semantic-warning/30',
    textColor: 'text-semantic-warning',
    triggerRu: 'Попадание атакой',
    triggerEn: 'Attack hit',
    mechanicRu: 'Спасбросок ТЕЛ (Сл = 8 + мод. атаки + БМ) или цель сбивается с ног.',
    mechanicEn: 'Constitution save (DC = 8 + attack ability mod + PB) or target falls Prone.',
  },
  Vex: {
    code: 'ДОС',
    codeEn: 'VEX',
    nameEn: 'Vex',
    nameRu: 'Досаждение',
    badgeBg: 'bg-semantic-heal/10',
    borderColor: 'border-semantic-heal/30',
    textColor: 'text-semantic-heal',
    triggerRu: 'Попадание атакой',
    triggerEn: 'Attack hit',
    mechanicRu: 'Преимущество на следующий бросок атаки по этой цели до конца вашего следующего хода.',
    mechanicEn: 'Advantage on your next attack roll against this target before the end of your next turn.',
  },
  Sap: {
    code: 'ОСЛ',
    codeEn: 'SAP',
    nameEn: 'Sap',
    nameRu: 'Ослабление',
    badgeBg: 'bg-semantic-magic/10',
    borderColor: 'border-semantic-magic/30',
    textColor: 'text-semantic-magic',
    triggerRu: 'Попадание атакой',
    triggerEn: 'Attack hit',
    mechanicRu: 'Цель совершает свой следующий бросок атаки до начала вашего следующего хода с помехой.',
    mechanicEn: 'Target has Disadvantage on its next attack roll made before the start of your next turn.',
  },
  Nick: {
    code: 'БЫС',
    codeEn: 'NICK',
    nameEn: 'Nick',
    nameRu: 'Быстрый удар',
    badgeBg: 'bg-accent-subtle',
    borderColor: 'border-border-accent',
    textColor: 'text-accent',
    triggerRu: 'Атака лёгким оружием',
    triggerEn: 'Light weapon attack',
    mechanicRu: 'Дополнительная атака от свойства «Лёгкое» совершается в рамках действия «Атака», а не бонусного действия.',
    mechanicEn: 'The extra attack of the Light property is made as part of the Attack action instead of a Bonus Action.',
  },
  Push: {
    code: 'ТОЛ',
    codeEn: 'PUSH',
    nameEn: 'Push',
    nameRu: 'Толчок',
    badgeBg: 'bg-semantic-save/10',
    borderColor: 'border-semantic-save/30',
    textColor: 'text-semantic-save',
    triggerRu: 'Попадание атакой',
    triggerEn: 'Attack hit',
    mechanicRu: 'Отталкивает цель размера Большой или меньше на 10 футов по прямой линии от вас.',
    mechanicEn: 'Pushes a Large or smaller target up to 10 feet straight away from you.',
  },
  Graze: {
    code: 'ЗАД',
    codeEn: 'GRAZE',
    nameEn: 'Graze',
    nameRu: 'Задевание',
    badgeBg: 'bg-elevated',
    borderColor: 'border-hairline',
    textColor: 'text-secondary',
    triggerRu: 'Промах атакой',
    triggerEn: 'Attack miss',
    mechanicRu: 'Цель всё равно получает урон, равный модификатору характеристики, использованной для атаки.',
    mechanicEn: 'Target still takes damage equal to the ability modifier used for the attack roll.',
  },
  Cleave: {
    code: 'РАС',
    codeEn: 'CLEAVE',
    nameEn: 'Cleave',
    nameRu: 'Рассечение',
    badgeBg: 'bg-semantic-damage/10',
    borderColor: 'border-semantic-damage/30',
    textColor: 'text-semantic-damage',
    triggerRu: 'Попадание в ближнем бою',
    triggerEn: 'Melee attack hit',
    mechanicRu: '1 раз за ход совершается доп. атака по соседнему существу в пределах 5 футов и досягаемости оружия.',
    mechanicEn: 'Once per turn, make an extra attack against a second creature within 5 feet and weapon reach.',
  },
};

export interface MasteryBadgeProps {
  property: WeaponMasteryProperty | string;
  className?: string;
  showFullName?: boolean;
}

export function MasteryBadge({
  property,
  className,
  showFullName = false,
}: MasteryBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { language, t } = useTranslation();
  const isEn = language === 'en';

  const normalized = Object.keys(MASTERY_SPECS).find((k) => {
    const spec = MASTERY_SPECS[k];
    const target = property.toLowerCase();
    return (
      k.toLowerCase() === target ||
      spec.code.toLowerCase() === target ||
      spec.codeEn.toLowerCase() === target ||
      spec.nameRu.toLowerCase() === target ||
      spec.nameEn.toLowerCase() === target
    );
  });

  const spec = normalized ? MASTERY_SPECS[normalized] : null;

  if (!spec) {
    return (
      <span className="border border-hairline bg-elevated px-1.5 py-0.5 text-[11px] font-mono text-muted rounded-sm">
        {property}
      </span>
    );
  }

  const badgeCode = isEn ? spec.codeEn : spec.code;
  const fullName = isEn ? spec.nameEn : spec.nameRu;

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <span
        className={clsx(
          'inline-flex items-center gap-1 border font-mono font-semibold rounded-sm select-none cursor-help px-1.5 py-0.5 text-[11px] leading-none transition-colors duration-150',
          spec.badgeBg,
          spec.borderColor,
          spec.textColor,
          className
        )}
      >
        <span>{badgeCode}</span>
        {showFullName && (
          <span className="font-sans font-normal text-secondary ml-0.5">
            ({fullName})
          </span>
        )}
      </span>

      {isOpen && (
        <div className="absolute left-0 bottom-full mb-1.5 z-[var(--z-popover,40)] w-60 rounded-md border border-border-strong bg-elevated p-2.5 shadow-panel text-xs">
          <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-hairline">
            <span className={clsx('font-semibold font-mono', spec.textColor)}>
              {badgeCode} · {fullName}
            </span>
            <span className="text-[10px] text-muted uppercase">
              {t('mastery.propertyTag')}
            </span>
          </div>
          <div className="text-[10px] text-accent mb-1">
            {t('mastery.triggerLabel')}{' '}
            <span className="text-secondary">{isEn ? spec.triggerEn : spec.triggerRu}</span>
          </div>
          <div className="text-[11px] text-secondary leading-snug">
            {isEn ? spec.mechanicEn : spec.mechanicRu}
          </div>
        </div>
      )}
    </div>
  );
}
