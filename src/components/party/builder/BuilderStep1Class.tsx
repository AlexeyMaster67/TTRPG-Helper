import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { Class2024, CLASSES_2024_DATA } from '../../../data/classes2024Data';
import { useTranslation } from '../../../i18n';
import { Badge, Button, Card, Input } from '../../ui';

export interface BuilderStep1ClassProps {
  name: string;
  level: number;
  selectedClassId: string;
  selectedSubclassId: string;
  currentClass: Class2024;
  onChangeName: (name: string) => void;
  onChangeLevel: (level: number) => void;
  onSelectClass: (classId: string) => void;
  onSelectSubclass: (subclassId: string) => void;
}

export const BuilderStep1Class: React.FC<BuilderStep1ClassProps> = ({
  name,
  level,
  selectedClassId,
  selectedSubclassId,
  currentClass,
  onChangeName,
  onChangeLevel,
  onSelectClass,
  onSelectSubclass,
}) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2 space-y-1.5">
          <label className="text-xs font-semibold text-secondary block">
            {t('characterBuilder.charNameLabel')}{' '}
            <span className="text-semantic-damage">*</span>
          </label>
          <Input
            required
            value={name}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder={t('characterBuilder.charNamePlaceholder')}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-secondary block">
            {t('characterBuilder.levelRangeLabel')}
          </label>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onChangeLevel(Math.max(1, level - 1))}
              aria-label={t('characterBuilder.decreaseTooltip')}
              className="px-2.5"
            >
              <Minus className="w-3.5 h-3.5" />
            </Button>
            <Input
              numeric
              type="number"
              min={1}
              max={20}
              value={level}
              onChange={(e) =>
                onChangeLevel(Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1)))
              }
              className="w-16 text-center text-accent font-bold"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onChangeLevel(Math.min(20, level + 1))}
              aria-label={t('characterBuilder.increaseTooltip')}
              className="px-2.5"
            >
              <Plus className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-secondary block">
          {t('characterBuilder.chooseClassLabel')}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {CLASSES_2024_DATA.map((cls) => {
            const isSelected = cls.id === selectedClassId;
            return (
              <Card
                key={cls.id}
                variant={isSelected ? 'elevated' : 'interactive'}
                active={isSelected}
                role="button"
                tabIndex={0}
                onClick={() => onSelectClass(cls.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectClass(cls.id);
                  }
                }}
                className={`p-3 cursor-pointer flex flex-col justify-between transition-colors ${
                  isSelected ? 'border-border-accent bg-accent-subtle' : 'border-hairline'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-primary truncate">
                      {isRu ? cls.nameRu : cls.nameEn}
                    </span>
                    <Badge variant="accent" size="sm" className="font-mono">
                      {cls.hitDie}
                    </Badge>
                  </div>
                  <span className="text-[10px] text-muted block mt-0.5 truncate">
                    {isRu ? cls.nameEn : cls.nameRu}
                  </span>
                </div>
                <div className="mt-2 text-[10px] text-dim font-mono">
                  {t('characterBuilder.savesPrefix')}{' '}
                  {cls.savingThrows.map((s) => s.toUpperCase()).join(', ')}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {currentClass.subclasses && currentClass.subclasses.length > 0 && (
        <Card variant="subtle" className="p-3.5 border-hairline space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-primary">
              {t('characterBuilder.subclassLabel')}
            </span>
            <span className="text-[10px] text-muted">
              {level < 3
                ? t('characterBuilder.prelimChoice')
                : t('characterBuilder.determinesFeatures')}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {currentClass.subclasses.map((sub) => {
              const isSelected = sub.id === selectedSubclassId;
              return (
                <Card
                  key={sub.id}
                  variant={isSelected ? 'elevated' : 'interactive'}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectSubclass(isSelected ? '' : sub.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectSubclass(isSelected ? '' : sub.id);
                    }
                  }}
                  className={`p-2.5 text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-semantic-magic/10 border-semantic-magic text-semantic-magic'
                      : 'border-hairline text-secondary'
                  }`}
                >
                  <div className="font-semibold">
                    {isRu ? sub.nameRu : sub.nameEn || sub.nameRu}
                  </div>
                  <p className="text-[10px] text-muted mt-1 leading-snug">
                    {sub.descriptionRu}
                  </p>
                </Card>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};
