import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { en } from '../i18n/locales/en';
import { ru } from '../i18n/locales/ru';
import { plural, getLocalizedName } from '../i18n';
import { useSettingsStore } from '../store/settingsStore';

const SRC_ROOT = path.resolve(__dirname, '..');

function collectFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, exts));
    } else if (entry.isFile() && exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

function flattenStringEntries(obj: Record<string, any>, prefix = ''): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out.push([key, v]);
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flattenStringEntries(v, key));
    }
  }
  return out;
}

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('i18n Localization & Parity Gate Audit', () => {
  beforeEach(() => {
    useSettingsStore.setState({ language: 'en' });
  });

  it('maintains 100% symmetric EN/RU dictionary keys with non-empty strings and zero emojis', () => {
    const enEntries = flattenStringEntries(en as Record<string, any>);
    const ruEntries = flattenStringEntries(ru as Record<string, any>);

    const enMap = new Map(enEntries);
    const ruMap = new Map(ruEntries);

    const missingInRu = enEntries.map(([k]) => k).filter((k) => !ruMap.has(k));
    const missingInEn = ruEntries.map(([k]) => k).filter((k) => !enMap.has(k));

    expect(missingInRu, `Missing in RU: ${missingInRu.join(', ')}`).toEqual([]);
    expect(missingInEn, `Missing in EN: ${missingInEn.join(', ')}`).toEqual([]);

    const emptyOrEmoji: string[] = [];
    for (const [k, v] of [...enEntries, ...ruEntries]) {
      if (v.trim().length === 0 || EMOJI_RE.test(v)) {
        emptyOrEmoji.push(`${k}=${JSON.stringify(v)}`);
      }
    }
    expect(emptyOrEmoji).toEqual([]);
  });

  it('has zero broken "{t(...)}" literals, UI emojis, or "✕" close glyphs across UI components', () => {
    const files = [
      path.join(SRC_ROOT, 'App.tsx'),
      ...collectFiles(path.join(SRC_ROOT, 'components'), ['.tsx']),
    ];

    const brokenLiterals: string[] = [];
    const emojiHits: string[] = [];
    const closeGlyphHits: string[] = [];

    for (const file of files) {
      const rel = path.relative(SRC_ROOT, file).replace(/\\/g, '/');
      const content = fs.readFileSync(file, 'utf-8');
      if (/["']\{t\(/.test(content)) brokenLiterals.push(rel);
      if (EMOJI_RE.test(content)) emojiHits.push(rel);
      if (/['"]✕['"]|>\s*✕\s*</.test(content)) closeGlyphHits.push(rel);
    }

    expect(brokenLiterals).toEqual([]);
    expect(emojiHits).toEqual([]);
    expect(closeGlyphHits).toEqual([]);
  });

  it('formats EN and RU plurals and entity names accurately', () => {
    expect(plural(1, { one: '{{count}} item', other: '{{count}} items' }, 'en')).toBe('1 item');
    expect(plural(5, { one: '{{count}} item', other: '{{count}} items' }, 'en')).toBe('5 items');

    expect(plural(1, { one: '{{count}} монстр', few: '{{count}} монстра', many: '{{count}} монстров' }, 'ru')).toBe('1 монстр');
    expect(plural(3, { one: '{{count}} монстр', few: '{{count}} монстра', many: '{{count}} монстров' }, 'ru')).toBe('3 монстра');
    expect(plural(12, { one: '{{count}} монстр', few: '{{count}} монстра', many: '{{count}} монстров' }, 'ru')).toBe('12 монстров');
    expect(plural(21, { one: '{{count}} монстр', few: '{{count}} монстра', many: '{{count}} монстров' }, 'ru')).toBe('21 монстр');

    expect(getLocalizedName({ name_en: 'Goblin', name_ru: 'Гоблин' }, 'en')).toBe('Goblin');
    expect(getLocalizedName({ name_en: 'Goblin', name_ru: 'Гоблин' }, 'ru')).toBe('Гоблин');
  });
});
