import clsx from 'clsx';
import { RotateCcw, Sparkles } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { ParsedSpell } from '../../../types/database';
import { cleanRussianText } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';
import { Button, Card, Modal, SectionHeader } from '../../ui';
import {
  SPELL_SCHOOL_RU,
  translateSpellCastingTime,
  translateSpellRange,
  translateSpellDuration,
} from './statblockUtils';

export interface StatblockSpellsProps {
  combatant: Combatant;
  spellSlotsData: Record<number, { max: number; used: number }> | null;
  onInspectSpell: (spellName: string) => void;
  onToggleSpellSlot: (level: number, slotIndex: number) => void;
  onRestoreAllSpellSlots: () => void;
}

export interface SpellDetailsModalProps {
  spell: ParsedSpell | null;
  onClose: () => void;
}

export function SpellDetailsModal({ spell, onClose }: SpellDetailsModalProps) {
  const { t, language } = useTranslation();

  const spellTitle = spell
    ? language === 'en'
      ? spell.name_en || spell.name_ru
      : cleanRussianText(spell.name_ru || spell.name_en)
    : '';

  const schoolName = spell
    ? language === 'en'
      ? spell.school || spell.school_ru || t('statblock.defaultSchool')
      : spell.school_ru ||
        SPELL_SCHOOL_RU[spell.school?.toLowerCase() || ''] ||
        spell.school ||
        t('statblock.defaultSchool')
    : '';

  const levelText = spell
    ? spell.level === 0
      ? t('statblock.cantripSchool', { school: schoolName })
      : t('statblock.levelSchool', { level: spell.level, school: schoolName })
    : '';

  const castingTimeText = spell
    ? language === 'en'
      ? translateSpellCastingTime(spell.casting_time, 'en')
      : cleanRussianText(translateSpellCastingTime(spell.casting_time, 'ru'))
    : '';

  const rangeText = spell
    ? language === 'en'
      ? translateSpellRange(spell.range, 'en')
      : cleanRussianText(translateSpellRange(spell.range, 'ru'))
    : '';

  const componentsText = spell
    ? language === 'en'
      ? [
          spell.components_v ? 'V' : null,
          spell.components_s ? 'S' : null,
          spell.components_m ? 'M' : null,
        ]
          .filter(Boolean)
          .join(', ') || 'V, S'
      : [
          spell.components_v ? 'В' : null,
          spell.components_s ? 'С' : null,
          spell.components_m ? 'М' : null,
        ]
          .filter(Boolean)
          .join(', ') || 'В, С'
    : '';

  const materialsText = spell
    ? language === 'en'
      ? spell.materials_en
        ? ` (${spell.materials_en})`
        : spell.materials_ru
        ? ` (${spell.materials_ru})`
        : ''
      : spell.materials_ru
      ? ` (${cleanRussianText(spell.materials_ru)})`
      : ''
    : '';

  const durationText = spell
    ? language === 'en'
      ? translateSpellDuration(spell.duration, 'en')
      : cleanRussianText(translateSpellDuration(spell.duration, 'ru'))
    : '';

  const descriptionText = spell
    ? language === 'en'
      ? spell.description_en || spell.description_ru || ''
      : cleanRussianText(spell.description_ru || spell.description_en || '')
    : '';

  const higherLevelsText = spell
    ? language === 'en'
      ? spell.higher_levels_en || spell.higher_levels_ru || ''
      : cleanRussianText(spell.higher_levels_ru || spell.higher_levels_en || '')
    : '';

  return (
    <Modal
      isOpen={Boolean(spell)}
      onClose={onClose}
      size="sm"
      icon={<Sparkles className="h-4 w-4 text-semantic-magic" />}
      title={
        spell ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span>{spellTitle}</span>
            {language === 'en' && spell.name_ru && spell.name_ru !== spell.name_en && (
              <span className="text-xs font-normal italic text-muted">
                ({cleanRussianText(spell.name_ru)})
              </span>
            )}
            {language !== 'en' && spell.name_en && (
              <span className="text-xs font-normal italic text-muted">({spell.name_en})</span>
            )}
          </div>
        ) : undefined
      }
      subtitle={<span className="font-medium text-semantic-magic">{levelText}</span>}
    >
      {spell && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 rounded-md border border-hairline bg-elevated p-3 text-xs">
            <div>
              <span className="block text-xs text-muted">{t('statblock.castingTimeColon')}</span>
              <span className="font-bold text-primary">{castingTimeText}</span>
            </div>
            <div>
              <span className="block text-xs text-muted">{t('statblock.rangeColon')}</span>
              <span className="font-bold text-primary">{rangeText}</span>
            </div>
            <div>
              <span className="block text-xs text-muted">{t('statblock.componentsColon')}</span>
              <span className="font-bold text-primary">
                {componentsText}
                {materialsText}
              </span>
            </div>
            <div>
              <span className="block text-xs text-muted">{t('statblock.durationColon')}</span>
              <span className="flex items-center gap-1 font-bold text-primary">
                {spell.concentration && (
                  <span className="text-xs font-semibold text-semantic-save">
                    {t('statblock.concShort')}
                  </span>
                )}
                {durationText}
              </span>
            </div>
          </div>

          <div className="space-y-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-secondary">
            <p>{descriptionText}</p>
            {higherLevelsText && (
              <div className="rounded-md border border-border-accent bg-accent-subtle p-2.5 text-xs text-accent">
                <strong className="font-bold">{t('statblock.atHigherLevels')}</strong>
                <span>{higherLevelsText}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function StatblockSpells({
  combatant,
  spellSlotsData,
  onInspectSpell,
  onToggleSpellSlot,
  onRestoreAllSpellSlots,
}: StatblockSpellsProps) {
  const { t, language } = useTranslation();
  const sb = combatant.statblock;

  return (
    <>
      {sb?.spells && sb.spells.length > 0 && (
        <Card variant="surface" className="space-y-2.5 p-3.5">
          <SectionHeader
            title={t('statblock.creatureSpellsUpper')}
            icon={<Sparkles className="h-3.5 w-3.5 text-semantic-magic" />}
          />
          <div className="flex flex-wrap gap-1.5">
            {sb.spells.map((sItem: any, idx: number) => {
              const spName =
                typeof sItem === 'string'
                  ? sItem
                  : language === 'en'
                  ? sItem.name_en || sItem.name || sItem.name_ru || 'Spell'
                  : sItem.name_ru || sItem.name || 'Spell';
              const displaySpellName = language === 'en' ? spName : cleanRussianText(spName);
              return (
                <Button
                  key={idx}
                  variant="outline"
                  size="xs"
                  icon={<Sparkles className="h-3.5 w-3.5 text-semantic-magic" />}
                  onClick={() => onInspectSpell(spName)}
                  title={t('statblock.spellChipTooltip', { name: displaySpellName })}
                  className="border-semantic-magic/40 bg-semantic-magic/10 text-semantic-magic hover:border-border-accent hover:text-accent"
                >
                  {displaySpellName}
                </Button>
              );
            })}
          </div>
        </Card>
      )}

      {spellSlotsData && Object.keys(spellSlotsData).length > 0 && (
        <Card variant="surface" className="space-y-2.5 p-3.5">
          <SectionHeader
            title={t('statblock.spellSlotsUpper')}
            icon={<Sparkles className="h-3.5 w-3.5 text-semantic-magic" />}
            action={
              <Button
                variant="outline"
                size="xs"
                icon={<RotateCcw className="h-3 w-3" />}
                onClick={onRestoreAllSpellSlots}
                title={t('statblock.restoreAllSlotsTooltip')}
                className="font-mono font-bold tabular-nums"
              >
                {t('statblock.resetBtn')}
              </Button>
            }
          />

          <div className="space-y-2">
            {Object.entries(spellSlotsData).map(([lvlStr, slotData]) => {
              const lvlNum = Number(lvlStr);
              const remaining = slotData.max - slotData.used;
              return (
                <div
                  key={lvlNum}
                  className="flex items-center justify-between gap-2 rounded-md border border-hairline bg-elevated p-2"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="whitespace-nowrap text-xs font-bold text-semantic-magic">
                      {t('statblock.spellLevelShort', { level: lvlNum })}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      ({remaining}/{slotData.max})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {Array.from({ length: slotData.max }).map((_, slotIdx) => {
                      const isUsed = slotIdx < slotData.used;
                      return (
                        <Button
                          key={slotIdx}
                          variant={isUsed ? 'ghost' : 'outline'}
                          size="xs"
                          onClick={() => onToggleSpellSlot(lvlNum, slotIdx)}
                          title={
                            isUsed
                              ? t('statblock.slotUsedTooltip', { level: lvlNum })
                              : t('statblock.slotReadyTooltip', { level: lvlNum })
                          }
                          className={clsx(
                            'h-7 w-7 rounded-full px-0',
                            isUsed
                              ? 'border border-hairline bg-canvas text-dim opacity-60'
                              : 'border-semantic-magic/60 bg-semantic-magic/20 text-semantic-magic'
                          )}
                        >
                          {isUsed ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-dim" />
                          ) : (
                            <Sparkles className="h-3 w-3" />
                          )}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </>
  );
}
