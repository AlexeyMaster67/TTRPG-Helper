import React from 'react';
import { Info } from 'lucide-react';
import { Species2024, SPECIES_2024_DATA } from '../../../data/species2024Data';
import { useTranslation } from '../../../i18n';
import { Badge, Card, Select } from '../../ui';

export interface BuilderStep2SpeciesProps {
  selectedSpeciesId: string;
  selectedLineageId: string;
  hexbloodAncestralSpeciesId: string;
  currentSpecies: Species2024;
  onSelectSpecies: (speciesId: string, defaultLineageId: string) => void;
  onSelectLineage: (lineageId: string) => void;
  onChangeHexbloodAncestor: (speciesId: string) => void;
}

function localizeCreatureType(creatureType: string, isRu: boolean): string {
  if (isRu) return creatureType;
  switch (creatureType.trim()) {
    case 'Гуманоид':
      return 'Humanoid';
    case 'Фея':
      return 'Fey';
    case 'Конструкт':
      return 'Construct';
    default:
      return creatureType;
  }
}

export const BuilderStep2Species: React.FC<BuilderStep2SpeciesProps> = ({
  selectedSpeciesId,
  selectedLineageId,
  hexbloodAncestralSpeciesId,
  currentSpecies,
  onSelectSpecies,
  onSelectLineage,
  onChangeHexbloodAncestor,
}) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';
  const unitFt = isRu ? 'фт.' : 'ft.';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="text-xs font-semibold text-secondary">
          {t('characterBuilder.chooseSpeciesLabel')}
        </span>
        <span className="text-[11px] font-mono text-accent">
          {t('characterBuilder.selectedPrefix')}{' '}
          {isRu ? currentSpecies.nameRu : currentSpecies.nameEn} (
          {isRu ? currentSpecies.nameEn : currentSpecies.nameRu})
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto p-2 border border-hairline rounded-lg bg-canvas">
        {SPECIES_2024_DATA.map((sp) => {
          const isSelected = sp.id === selectedSpeciesId;
          return (
            <Card
              key={sp.id}
              variant={isSelected ? 'elevated' : 'interactive'}
              role="button"
              tabIndex={0}
              onClick={() => onSelectSpecies(sp.id, sp.lineages?.[0]?.id || '')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectSpecies(sp.id, sp.lineages?.[0]?.id || '');
                }
              }}
              className={`p-2.5 cursor-pointer transition-colors ${
                isSelected ? 'border-border-accent bg-accent-subtle' : 'border-hairline'
              }`}
            >
              <div className="text-xs font-semibold text-primary truncate">
                {isRu ? sp.nameRu : sp.nameEn}
              </div>
              <div className="text-[10px] text-muted truncate">
                {isRu ? sp.nameEn : sp.nameRu}
              </div>
              <div className="flex items-center gap-2 mt-1 text-[9px] font-mono tabular-nums text-dim">
                <span>
                  {sp.speed} {unitFt}
                </span>
                {sp.darkvision > 0 && (
                  <span>
                    {t('characterBuilder.dvShort')} {sp.darkvision} {unitFt}
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card variant="subtle" className="p-4 border-hairline space-y-3">
        <div className="flex items-start justify-between border-b border-hairline pb-2 flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-semibold text-primary flex items-center gap-2 flex-wrap">
              <span>{isRu ? currentSpecies.nameRu : currentSpecies.nameEn}</span>
              <span className="text-xs text-muted font-normal">
                ({isRu ? currentSpecies.nameEn : currentSpecies.nameRu})
              </span>
              <Badge variant="accent" size="sm" className="font-mono">
                [{currentSpecies.source}]
              </Badge>
            </h3>
            <p className="text-xs text-muted mt-1 tabular-nums">
              {t('characterBuilder.typeWord')}:{' '}
              {localizeCreatureType(currentSpecies.creatureType, isRu)} •{' '}
              {t('characterBuilder.sizeWord')}:{' '}
              {isRu ? currentSpecies.sizeRu : currentSpecies.size} •{' '}
              {t('characterBuilder.speedWord')}: {currentSpecies.speed} {unitFt}
              {currentSpecies.darkvision > 0
                ? ` • ${t('characterBuilder.darkvisionWord')}: ${currentSpecies.darkvision} ${unitFt}`
                : ''}
            </p>
          </div>
        </div>

        {currentSpecies.lineages && currentSpecies.lineages.length > 0 && (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-accent block">
              {t('characterBuilder.lineageTitle', {
                name: isRu ? currentSpecies.nameRu : currentSpecies.nameEn,
              })}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentSpecies.lineages.map((lin) => {
                const isLinSelected = lin.id === selectedLineageId;
                return (
                  <Card
                    key={lin.id}
                    variant={isLinSelected ? 'elevated' : 'interactive'}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectLineage(lin.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectLineage(lin.id);
                      }
                    }}
                    className={`p-2 text-xs cursor-pointer transition-colors ${
                      isLinSelected
                        ? 'border-border-accent bg-accent-subtle text-accent'
                        : 'border-hairline text-secondary'
                    }`}
                  >
                    <div className="font-semibold">
                      {isRu ? lin.nameRu : lin.nameEn || lin.nameRu}
                    </div>
                    <p className="text-[10px] text-muted mt-0.5 leading-snug">
                      {lin.descriptionRu}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {selectedSpeciesId === 'hexblood' && (
          <Card variant="elevated" className="p-3 border-semantic-magic/40 bg-semantic-magic/10 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 text-semantic-magic font-semibold">
              <Info className="w-4 h-4 shrink-0" />
              <span>{t('characterBuilder.hexbloodRuleTitle')}</span>
            </div>
            <p className="text-[11px] text-secondary leading-snug">
              {t('characterBuilder.hexbloodRuleDesc')}
            </p>
            <Select
              value={hexbloodAncestralSpeciesId}
              onChange={(e) => onChangeHexbloodAncestor(e.target.value)}
              options={[
                { value: '', label: t('characterBuilder.noAncestralOption') },
                ...SPECIES_2024_DATA.filter((s) => s.id !== 'hexblood').map((s) => ({
                  value: s.id,
                  label: t('characterBuilder.ancestorOption', {
                    name: isRu ? s.nameRu : s.nameEn,
                    speed: s.speed,
                  }),
                })),
              ]}
            />
          </Card>
        )}

        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
            {t('characterBuilder.speciesTraitsLabel')}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {currentSpecies.traits.map((tr, idx) => (
              <Card key={idx} variant="elevated" className="p-2.5 border-hairline text-xs">
                <div className="font-semibold text-primary">
                  {isRu ? tr.nameRu : tr.nameEn || tr.nameRu}{' '}
                  {tr.levelRequired
                    ? `(${t('characterBuilder.fromLvl', { lvl: tr.levelRequired })})`
                    : ''}
                </div>
                <p className="text-[10px] text-muted mt-0.5 leading-relaxed">
                  {tr.descriptionRu}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};
