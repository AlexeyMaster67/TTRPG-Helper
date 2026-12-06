import React from 'react';
import { BACKGROUNDS_2024_DATA } from '../../../data/backgrounds2024Data';
import { useTranslation } from '../../../i18n';
import { CharacterStats } from '../../../types/party';
import { Card, Select } from '../../ui';

export interface BuilderStep3BackgroundProps {
  selectedBackgroundId: string;
  bonusPlusTwo: keyof CharacterStats;
  bonusPlusOne: keyof CharacterStats;
  onSelectBackground: (id: string) => void;
  onChangePlusTwo: (stat: keyof CharacterStats) => void;
  onChangePlusOne: (stat: keyof CharacterStats) => void;
}

const STAT_KEYS: Array<keyof CharacterStats> = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const BuilderStep3Background: React.FC<BuilderStep3BackgroundProps> = ({
  selectedBackgroundId,
  bonusPlusTwo,
  bonusPlusOne,
  onSelectBackground,
  onChangePlusTwo,
  onChangePlusOne,
}) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';

  const statNameMap: Record<keyof CharacterStats, string> = {
    str: t('characterBuilder.statStrFull'),
    dex: t('characterBuilder.statDexFull'),
    con: t('characterBuilder.statConFull'),
    int: t('characterBuilder.statIntFull'),
    wis: t('characterBuilder.statWisFull'),
    cha: t('characterBuilder.statChaFull'),
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="text-xs font-semibold text-secondary block">
          {t('characterBuilder.chooseBackgroundLabel')}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {BACKGROUNDS_2024_DATA.map((bg) => {
            const isSelected = bg.id === selectedBackgroundId;
            return (
              <Card
                key={bg.id}
                variant={isSelected ? 'elevated' : 'interactive'}
                role="button"
                tabIndex={0}
                onClick={() => onSelectBackground(bg.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBackground(bg.id);
                  }
                }}
                className={`p-3 cursor-pointer transition-colors ${
                  isSelected ? 'border-border-accent bg-accent-subtle' : 'border-hairline'
                }`}
              >
                <div className="text-xs font-semibold text-primary">
                  {isRu ? bg.nameRu : bg.nameEn}
                </div>
                <div className="text-[10px] text-accent mt-0.5 font-mono truncate">
                  {isRu ? bg.featNameRu : bg.featNameEn || bg.featNameRu}
                </div>
                <div className="text-[10px] text-muted mt-1 line-clamp-2">
                  {bg.descriptionRu}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <Card variant="subtle" className="p-4 border-hairline space-y-3">
        <div>
          <h4 className="text-xs font-semibold text-primary uppercase tracking-wider">
            {t('characterBuilder.bgBonusesTitle')}
          </h4>
          <p className="text-[11px] text-muted mt-0.5">
            {t('characterBuilder.bgBonusesDesc')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-accent block">
              {t('characterBuilder.plusTwoLabel')}
            </label>
            <Select
              value={bonusPlusTwo}
              onChange={(e) => onChangePlusTwo(e.target.value as keyof CharacterStats)}
              options={STAT_KEYS.map((st) => ({
                value: st,
                label: statNameMap[st],
              }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-semantic-save block">
              {t('characterBuilder.plusOneLabel')}
            </label>
            <Select
              value={bonusPlusOne}
              onChange={(e) => onChangePlusOne(e.target.value as keyof CharacterStats)}
              options={STAT_KEYS.map((st) => ({
                value: st,
                disabled: st === bonusPlusTwo,
                label: `${statNameMap[st]}${
                  st === bonusPlusTwo ? ` ${t('characterBuilder.alreadyPlusTwo')}` : ''
                }`,
              }))}
            />
          </div>
        </div>

        {bonusPlusTwo === bonusPlusOne && (
          <div className="text-xs text-semantic-damage font-semibold bg-semantic-damage-bg p-2.5 rounded-lg border border-semantic-damage-border">
            {t('characterBuilder.sameStatError')}
          </div>
        )}
      </Card>
    </div>
  );
};
