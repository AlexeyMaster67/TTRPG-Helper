import { TranslationDictionary } from '../types';
import { shellEn } from '../modules/shell.en';
import { combatEn } from '../modules/combat.en';
import { mapEn } from '../modules/map.en';
import { partyToolsEn } from '../modules/partyTools.en';
import { wbEn } from '../modules/wb.en';

export const en: TranslationDictionary = {
  ...shellEn,
  ...combatEn,
  ...mapEn,
  ...partyToolsEn,
  ...wbEn,
};
