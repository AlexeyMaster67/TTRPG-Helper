/**
 * types.ts
 * Aggregated type definitions for modular i18n dictionaries.
 */
import type { ShellDomainTranslations } from './modules/shell.types';
import type { CombatDomainTranslations } from './modules/combat.types';
import type { MapDomainTranslations } from './modules/map.types';
import type { PartyToolsDomainTranslations } from './modules/partyTools.types';
import type { WbDomainTranslations } from './modules/wb.types';

export * from './modules/shell.types';
export * from './modules/combat.types';
export * from './modules/map.types';
export * from './modules/partyTools.types';
export * from './modules/wb.types';

export type SupportedLanguage = 'en' | 'ru';

export interface TranslationDictionary
  extends ShellDomainTranslations,
    CombatDomainTranslations,
    MapDomainTranslations,
    PartyToolsDomainTranslations,
    WbDomainTranslations {}

export type NestedKeyOf<ObjectType extends object> = {
  [Key in keyof ObjectType & (string | number)]: ObjectType[Key] extends object
    ? `${Key}` | `${Key}.${NestedKeyOf<ObjectType[Key]>}`
    : `${Key}`;
}[keyof ObjectType & (string | number)];

export type TranslationKey = NestedKeyOf<TranslationDictionary>;

export interface UseTranslationReturn {
  t: (key: TranslationKey | string, params?: Record<string, string | number>) => string;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  toggleLanguage: () => void;
  locale: TranslationDictionary;
}
