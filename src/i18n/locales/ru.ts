import { TranslationDictionary } from '../types';
import { shellRu } from '../modules/shell.ru';
import { combatRu } from '../modules/combat.ru';
import { mapRu } from '../modules/map.ru';
import { partyToolsRu } from '../modules/partyTools.ru';
import { wbRu } from '../modules/wb.ru';

export const ru: TranslationDictionary = {
  ...shellRu,
  ...combatRu,
  ...mapRu,
  ...partyToolsRu,
  ...wbRu,
};
