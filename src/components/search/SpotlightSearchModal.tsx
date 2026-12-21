import { useState, useEffect, useRef } from 'react';
import clsx from 'clsx';
import {
  Search,
  Sparkles,
  Zap,
  Package,
  AlertCircle,
  BookOpen,
  Plus,
  Copy,
  Check,
  FileText,
  Swords,
  X,
  ArrowUp,
  ArrowDown,
  Loader2,
} from 'lucide-react';
import { dbService } from '../../services/dbService';
import { ParsedMonster, ParsedSpell, ParsedItem } from '../../types/database';
import { CONDITIONS_2024_DATA, ConditionInfo } from '../../engine/conditions';
import { DND_2024_RULES, Dnd2024RuleItem } from '../../data/dnd2024Rules';
import { useCombatStore } from '../../store/combatStore';
import { useWBStore } from '../../store/wbStore';
import { usePartyStore } from '../../store/partyStore';
import {
  cleanRussianText,
  formatSpeed,
  localizeCreatureType,
  localizeItemType,
  localizeMonsterName,
  localizeRarity,
  localizeStat,
} from '../../utils/textUtils';
import { useTranslation } from '../../i18n';
import type { SupportedLanguage } from '../../i18n';
import {
  Badge,
  BadgeVariant,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Tabs,
  TabItem,
} from '../ui';

export type SpotlightCategory = 'all' | 'monster' | 'spell' | 'item' | 'condition' | 'rule';

export interface SpotlightSearchResult {
  id: string;
  type: 'monster' | 'spell' | 'item' | 'condition' | 'rule';
  titleRu: string;
  titleEn: string;
  subtitle: string;
  badge: string;
  badgeVariant: BadgeVariant;
  data: ParsedMonster | ParsedSpell | ParsedItem | ConditionInfo | Dnd2024RuleItem;
}

interface SpotlightSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatMod(score: number): string {
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

function getDisplayTitle(res: SpotlightSearchResult, lang: SupportedLanguage): string {
  return lang === 'en' ? res.titleEn || res.titleRu : res.titleRu || res.titleEn;
}

function getSecondaryTitle(res: SpotlightSearchResult, lang: SupportedLanguage): string | null {
  const primary = getDisplayTitle(res, lang);
  const alt = lang === 'en' ? res.titleRu : res.titleEn;
  if (!alt || alt === primary) return null;
  return alt;
}

function buildMarkdownSnippet(
  res: SpotlightSearchResult,
  lang: SupportedLanguage,
  t: (key: string, params?: Record<string, string | number>) => string
): string {
  if (res.type === 'monster') {
    const m = res.data as ParsedMonster;
    const title = lang === 'en' ? m.name_en || m.name_ru : cleanRussianText(m.name_ru || m.name_en);
    const size = lang === 'en' ? m.size : cleanRussianText(m.size_ru || m.size);
    const type = localizeCreatureType(m.creature_type || m.creature_type_ru, lang);
    const statLabels = [
      [localizeStat('str', false, lang), m.str],
      [localizeStat('dex', false, lang), m.dex],
      [localizeStat('con', false, lang), m.con],
      [localizeStat('int', false, lang), m.intellect],
      [localizeStat('wis', false, lang), m.wis],
      [localizeStat('cha', false, lang), m.cha],
    ] as const;
    const statsLine = statLabels
      .map(([lbl, score]) => `**${lbl}:** ${score} (${formatMod(score)})`)
      .join(' | ');

    return (
      `### ${title}\n` +
      `*${size} ${type}, ${t('common.crShort')}: ${m.cr}*\n` +
      `- **${t('common.acShort')}:** ${m.ac} | **${t('common.hpShort')}:** ${m.hp_average} (${m.hp_formula || ''}) | **${t('search.speed')}:** ${formatSpeed(m.speed || '30 ft.', lang)}\n` +
      `- ${statsLine}\n` +
      (m.actions?.length
        ? `\n**${t('search.actions')}:**\n${m.actions
            .map((a) => `- **${cleanRussianText(a.name)}:** ${cleanRussianText(a.desc || '')}`)
            .join('\n')}`
        : '')
    );
  }

  if (res.type === 'spell') {
    const s = res.data as ParsedSpell;
    const title = lang === 'en' ? s.name_en || s.name_ru : cleanRussianText(s.name_ru || s.name_en);
    const lvl = s.level === 0 ? t('search.cantrip') : t('search.spellLevel', { level: s.level });
    const school = lang === 'en' ? s.school : cleanRussianText(s.school_ru || s.school);
    const desc =
      lang === 'en'
        ? s.description_en || s.description_ru || ''
        : cleanRussianText(s.description_ru || s.description_en || '');
    return (
      `### ${title}\n` +
      `*${lvl}, ${school}*\n` +
      `- **${t('search.castingTime')}:** ${s.casting_time}\n` +
      `- **${t('search.range')}:** ${s.range}\n` +
      `- **${t('search.duration')}:** ${s.duration}${s.concentration ? ` (${t('search.concentrationFull')})` : ''}\n\n` +
      desc
    );
  }

  if (res.type === 'item') {
    const it = res.data as ParsedItem;
    const title = lang === 'en' ? it.name_en || it.name_ru : cleanRussianText(it.name_ru || it.name_en);
    const cat = localizeItemType(it.category || it.item_type, lang);
    const rarity = localizeRarity(it.rarity, lang);
    const desc =
      lang === 'en'
        ? it.description_en || it.description_ru || t('search.noDescription')
        : cleanRussianText(it.description_ru || it.description_en || t('search.noDescription'));
    return (
      `### ${title}\n` +
      `*${cat}, ${rarity}${it.attunement ? ` (${t('search.attunementRequired')})` : ''}*\n\n` +
      desc
    );
  }

  if (res.type === 'condition') {
    const c = res.data as ConditionInfo;
    const title = lang === 'en' ? c.nameEn : c.nameRu;
    const desc = lang === 'en' ? c.descriptionEn : c.descriptionRu;
    return `### ${t('search.badgeCondition')}: ${title}\n\n${desc}`;
  }

  const r = res.data as Dnd2024RuleItem;
  const title = lang === 'en' ? r.nameEn : r.nameRu;
  return `### ${title}\n*${r.categoryRu}*\n\n${r.descriptionRu}`;
}

export function SpotlightSearchModal({ isOpen, onClose }: SpotlightSearchModalProps) {
  const { t, language } = useTranslation();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SpotlightCategory>('all');
  const [results, setResults] = useState<SpotlightSearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [addedToNotes, setAddedToNotes] = useState(false);
  const [addedToCombat, setAddedToCombat] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);
  const addedToCombatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addedToNotesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addCombatant = useCombatStore((s) => s.addCombatant);

  useEffect(() => {
    return () => {
      if (addedToCombatTimerRef.current !== null) {
        clearTimeout(addedToCombatTimerRef.current);
        addedToCombatTimerRef.current = null;
      }
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = null;
      }
      if (addedToNotesTimerRef.current !== null) {
        clearTimeout(addedToNotesTimerRef.current);
        addedToNotesTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      const id = setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 40);
      return () => clearTimeout(id);
    } else {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results.length]);

  useEffect(() => {
    if (!resultsContainerRef.current) return;
    const activeEl = resultsContainerRef.current.querySelector(`[data-index="${selectedIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    setIsLoading(true);

    const timer = setTimeout(async () => {
      const q = query.trim().toLowerCase();
      const newResults: SpotlightSearchResult[] = [];

      try {
        if (activeCategory === 'all' || activeCategory === 'monster') {
          const monsters = await dbService.searchMonsters(q, activeCategory === 'monster' ? 30 : 10);
          if (!isCancelled) {
            monsters.forEach((m) => {
              const typeText = localizeCreatureType(m.creature_type || m.creature_type_ru, language);
              newResults.push({
                id: `monster-${m.id}`,
                type: 'monster',
                titleRu: cleanRussianText(m.name_ru || m.name_en),
                titleEn: m.name_en,
                subtitle: `${t('common.crShort')} ${m.cr} • ${t('common.acShort')} ${m.ac} • ${t('common.hpShort')} ${m.hp_average} • ${typeText}`,
                badge: t('search.badgeMonster'),
                badgeVariant: 'damage',
                data: m,
              });
            });
          }
        }

        if (activeCategory === 'all' || activeCategory === 'spell') {
          const spells = await dbService.searchSpells(q, undefined, undefined, activeCategory === 'spell' ? 30 : 10);
          if (!isCancelled) {
            spells.forEach((s) => {
              const lvl = s.level === 0 ? t('search.cantrip') : t('search.spellLevel', { level: s.level });
              const school = language === 'en' ? s.school : cleanRussianText(s.school_ru || s.school);
              newResults.push({
                id: `spell-${s.id}`,
                type: 'spell',
                titleRu: cleanRussianText(s.name_ru || s.name_en),
                titleEn: s.name_en,
                subtitle: `${lvl} • ${school} • ${s.casting_time}`,
                badge: t('search.badgeSpell'),
                badgeVariant: 'info',
                data: s,
              });
            });
          }
        }

        if (activeCategory === 'all' || activeCategory === 'item') {
          const items = await dbService.searchItems(q, undefined, activeCategory === 'item' ? 30 : 10);
          if (!isCancelled) {
            items.forEach((it) => {
              const rarity = localizeRarity(it.rarity, language);
              const cat = localizeItemType(it.category || it.item_type, language);
              newResults.push({
                id: `item-${it.id}`,
                type: 'item',
                titleRu: cleanRussianText(it.name_ru || it.name_en),
                titleEn: it.name_en,
                subtitle: `${rarity} • ${cat}`,
                badge: t('search.badgeItem'),
                badgeVariant: 'warning',
                data: it,
              });
            });
          }
        }

        if (activeCategory === 'all' || activeCategory === 'condition') {
          const allConditions = Object.values(CONDITIONS_2024_DATA);
          const matchedConditions = q
            ? allConditions.filter(
                (c) =>
                  c.nameRu.toLowerCase().includes(q) ||
                  c.nameEn.toLowerCase().includes(q) ||
                  c.descriptionRu.toLowerCase().includes(q) ||
                  c.descriptionEn.toLowerCase().includes(q)
              )
            : allConditions;

          matchedConditions.forEach((c) => {
            const desc = language === 'en' ? c.descriptionEn : c.descriptionRu;
            newResults.push({
              id: `condition-${c.type}`,
              type: 'condition',
              titleRu: c.nameRu,
              titleEn: c.nameEn,
              subtitle: `${desc.slice(0, 80)}...`,
              badge: t('search.badgeCondition'),
              badgeVariant: 'magic',
              data: c,
            });
          });
        }

        if (activeCategory === 'all' || activeCategory === 'rule') {
          const matchedRules = q
            ? DND_2024_RULES.filter(
                (r) =>
                  r.nameRu.toLowerCase().includes(q) ||
                  r.nameEn.toLowerCase().includes(q) ||
                  r.summaryRu.toLowerCase().includes(q) ||
                  r.descriptionRu.toLowerCase().includes(q) ||
                  r.tags.some((tag) => tag.toLowerCase().includes(q))
              )
            : DND_2024_RULES;

          matchedRules.forEach((r) => {
            newResults.push({
              id: `rule-${r.id}`,
              type: 'rule',
              titleRu: r.nameRu,
              titleEn: r.nameEn,
              subtitle: r.summaryRu,
              badge: r.categoryRu,
              badgeVariant: 'heal',
              data: r,
            });
          });
        }

        if (!isCancelled) {
          setResults(newResults);
          setSelectedIndex(0);
        }
      } catch (err) {
        console.warn('[SpotlightSearchModal] search error:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }, 150);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [query, activeCategory, isOpen, language, t]);

  const activeResult: SpotlightSearchResult | undefined = results[selectedIndex];

  const handleAddToCombat = () => {
    if (!activeResult || activeResult.type !== 'monster') return;
    const m = activeResult.data as ParsedMonster;
    const mNameEn = m.name_en || localizeMonsterName(m.name_ru, 'en') || m.name_ru || '';
    const mNameRu = cleanRussianText(m.name_ru || localizeMonsterName(m.name_en, 'ru') || m.name_en || '');
    addCombatant({
      name: mNameEn || mNameRu,
      nameRu: mNameRu,
      maxHp: m.hp_average || 10,
      hp: m.hp_average || 10,
      ac: m.ac || 10,
      speed: formatSpeed(m.speed || '30 ft.', language),
      initiative: 0,
      initBonus: m.init_bonus || 0,
      statblock: m,
    });
    setAddedToCombat(true);
    if (addedToCombatTimerRef.current !== null) {
      clearTimeout(addedToCombatTimerRef.current);
    }
    addedToCombatTimerRef.current = setTimeout(() => {
      setAddedToCombat(false);
      addedToCombatTimerRef.current = null;
    }, 2000);
  };

  const handleCopyMarkdown = () => {
    if (!activeResult) return;
    const md = buildMarkdownSnippet(activeResult, language, t);
    navigator.clipboard.writeText(md).catch(() => {});
    setCopied(true);
    if (copiedTimerRef.current !== null) {
      clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = setTimeout(() => {
      setCopied(false);
      copiedTimerRef.current = null;
    }, 2000);
  };

  const handleAddToNotes = async () => {
    if (!activeResult) return;
    try {
      const snippet = buildMarkdownSnippet(activeResult, language, t);
      const wb = useWBStore.getState();

      if (!wb.vaultPath) {
        await wb.initVault();
      }

      const currentState = useWBStore.getState();
      const displayTitle = getDisplayTitle(activeResult, language) || t('search.insertedNoteTitle');

      if (currentState.activeNoteId && currentState.notes[currentState.activeNoteId]) {
        const base = currentState.activeNoteContent.trimEnd();
        const nextContent = base ? `${base}\n\n${snippet}\n` : `${snippet}\n`;
        currentState.updateActiveContent(nextContent);
        await currentState.saveActiveNote();
      } else {
        const entityType = activeResult.type === 'item' ? 'item' : 'lore';
        await currentState.createNote('', displayTitle, entityType, snippet);
      }

      usePartyStore.getState().showToast(t('search.insertedToNotesToast', { title: displayTitle }));
      setAddedToNotes(true);
      if (addedToNotesTimerRef.current !== null) {
        clearTimeout(addedToNotesTimerRef.current);
      }
      addedToNotesTimerRef.current = setTimeout(() => {
        setAddedToNotes(false);
        addedToNotesTimerRef.current = null;
      }, 2000);
    } catch (err) {
      console.warn('[SpotlightSearchModal] Failed to insert note:', err);
    }
  };

  const categoryTabs: TabItem<SpotlightCategory>[] = [
    { id: 'all', label: t('search.allCategories'), icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'monster', label: t('search.monsters'), icon: <Swords className="h-3.5 w-3.5" /> },
    { id: 'spell', label: t('search.spells'), icon: <Zap className="h-3.5 w-3.5" /> },
    { id: 'item', label: t('search.items'), icon: <Package className="h-3.5 w-3.5" /> },
    { id: 'condition', label: t('search.conditions'), icon: <AlertCircle className="h-3.5 w-3.5" /> },
    { id: 'rule', label: t('search.rules'), icon: <BookOpen className="h-3.5 w-3.5" /> },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      hideHeader
      bodyClassName="p-0 flex flex-col overflow-hidden"
      className="h-[82vh] max-h-[760px]"
    >
      {/* Search Bar */}
      <div className="flex items-center gap-2.5 px-4 py-3 bg-surface border-b border-hairline shrink-0">
        <Input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery('')}
          placeholder={t('search.placeholder')}
          icon={<Search className="h-4 w-4 text-accent" />}
          className="h-9 text-sm"
        />
        <kbd className="hidden sm:inline-flex items-center px-2 py-1 rounded-xs bg-canvas border border-hairline text-[10px] text-muted font-mono shrink-0">
          ESC
        </kbd>
        <Button
          variant="icon"
          size="sm"
          onClick={onClose}
          aria-label={t('ui.closeModal')}
          title={t('ui.closeModal')}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Category Filter Tabs */}
      <div className="px-4 py-2 bg-canvas border-b border-hairline shrink-0 overflow-x-auto no-scrollbar">
        <Tabs
          variant="segmented"
          size="sm"
          activeId={activeCategory}
          onChange={setActiveCategory}
          items={categoryTabs}
        />
      </div>

      {/* Split Results + Preview */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-hairline">
        {/* Left: Results List */}
        <div
          ref={resultsContainerRef}
          className="w-full md:w-[330px] lg:w-[360px] flex-shrink-0 overflow-y-auto bg-canvas p-2 space-y-1"
        >
          {isLoading && results.length === 0 ? (
            <EmptyState
              compact
              icon={<Loader2 className="h-5 w-5 animate-spin text-accent" />}
              title={t('search.searching')}
            />
          ) : results.length === 0 ? (
            <EmptyState
              compact
              icon={<Search className="h-5 w-5 text-muted" />}
              title={`${t('search.noResults')} "${query}"`}
              description={t('search.tryChanging')}
            />
          ) : (
            results.map((res, idx) => {
              const isSelected = idx === selectedIndex;
              const primaryTitle = getDisplayTitle(res, language);
              const secondaryTitle = getSecondaryTitle(res, language);

              return (
                <Card
                  key={res.id}
                  data-index={idx}
                  variant="interactive"
                  active={isSelected}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedIndex(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedIndex(idx);
                    }
                  }}
                  className={clsx(
                    'p-2.5 flex flex-col gap-1 border-l-2 outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]',
                    isSelected ? 'border-l-accent' : 'border-l-transparent'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary truncate">
                      {primaryTitle}
                    </span>
                    <Badge variant={res.badgeVariant} size="sm" className="shrink-0">
                      {res.badge}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-muted truncate">{res.subtitle}</span>
                    {secondaryTitle && (
                      <span className="text-dim italic text-[10px] truncate max-w-[110px]">
                        {secondaryTitle}
                      </span>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* Right: Rich Preview */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-surface p-4 sm:p-5 min-w-0">
          {activeResult ? (
            <div className="flex flex-col h-full space-y-4">
              {/* Top Action Bar */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant={activeResult.badgeVariant} size="sm">
                    {activeResult.badge}
                  </Badge>
                  {getSecondaryTitle(activeResult, language) && (
                    <span className="text-xs text-muted italic truncate">
                      {getSecondaryTitle(activeResult, language)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {activeResult.type === 'monster' && (
                    <Button
                      variant="danger"
                      size="xs"
                      onClick={handleAddToCombat}
                      title={t('search.toCombatTitle')}
                      icon={
                        addedToCombat ? (
                          <Check className="h-3.5 w-3.5 text-semantic-heal" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )
                      }
                    >
                      {addedToCombat ? t('search.added') : t('search.toCombat')}
                    </Button>
                  )}

                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={handleAddToNotes}
                    title={t('search.toNotesTitle')}
                    icon={
                      addedToNotes ? (
                        <Check className="h-3.5 w-3.5 text-semantic-heal" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 text-accent" />
                      )
                    }
                  >
                    {addedToNotes ? t('search.inNotes') : t('search.toNotes')}
                  </Button>

                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={handleCopyMarkdown}
                    title={t('search.copyTitle')}
                    icon={
                      copied ? (
                        <Check className="h-3.5 w-3.5 text-semantic-heal" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )
                    }
                  >
                    {copied ? t('search.copied') : t('search.copy')}
                  </Button>
                </div>
              </div>

              <div className="flex-1 space-y-3">
                {activeResult.type === 'monster' && (
                  <MonsterPreview monster={activeResult.data as ParsedMonster} />
                )}
                {activeResult.type === 'spell' && (
                  <SpellPreview spell={activeResult.data as ParsedSpell} />
                )}
                {activeResult.type === 'item' && (
                  <ItemPreview item={activeResult.data as ParsedItem} />
                )}
                {activeResult.type === 'condition' && (
                  <ConditionPreview condition={activeResult.data as ConditionInfo} />
                )}
                {activeResult.type === 'rule' && (
                  <RulePreview rule={activeResult.data as Dnd2024RuleItem} />
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<Search className="h-5 w-5 text-accent" />}
              title={t('search.selectPreviewTitle')}
              description={t('search.selectPreviewDesc')}
              className="my-auto"
            />
          )}
        </div>
      </div>

      {/* Footer Navigation Hint */}
      <div className="flex items-center justify-between px-4 py-2 bg-canvas border-t border-hairline text-[11px] text-muted shrink-0">
        <span>{t('search.foundResults', { count: results.length })}</span>

        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline">{t('search.navigationHint')}:</span>
          <kbd className="px-1.5 py-0.5 rounded-xs bg-elevated border border-hairline font-mono text-[10px] text-secondary inline-flex items-center">
            <ArrowUp className="h-3 w-3" />
          </kbd>
          <kbd className="px-1.5 py-0.5 rounded-xs bg-elevated border border-hairline font-mono text-[10px] text-secondary inline-flex items-center">
            <ArrowDown className="h-3 w-3" />
          </kbd>
          <kbd className="px-1.5 py-0.5 rounded-xs bg-elevated border border-hairline font-mono text-[10px] text-secondary">
            ESC
          </kbd>
        </div>
      </div>
    </Modal>
  );
}

/* ================= SUB-RENDERERS FOR RICH PREVIEW ================= */

function MonsterPreview({ monster: m }: { monster: ParsedMonster }) {
  const { t, language } = useTranslation();
  const stats = [
    { label: localizeStat('str', false, language), score: m.str },
    { label: localizeStat('dex', false, language), score: m.dex },
    { label: localizeStat('con', false, language), score: m.con },
    { label: localizeStat('int', false, language), score: m.intellect },
    { label: localizeStat('wis', false, language), score: m.wis },
    { label: localizeStat('cha', false, language), score: m.cha },
  ];

  const name = language === 'en' ? m.name_en || m.name_ru : cleanRussianText(m.name_ru || m.name_en);
  const size = language === 'en' ? m.size : cleanRussianText(m.size_ru || m.size);
  const creatureType = localizeCreatureType(m.creature_type || m.creature_type_ru, language);

  return (
    <div className="space-y-3 font-sans">
      <div>
        <h2 className="text-lg font-heading font-semibold text-primary tracking-tight">{name}</h2>
        <p className="text-xs text-muted italic">
          {size} {creatureType}, {cleanRussianText(m.alignment || t('search.unaligned'))}
        </p>
      </div>

      <Card variant="subtle" className="grid grid-cols-4 gap-2 p-2.5 text-center">
        <div>
          <span className="text-[10px] text-muted uppercase font-semibold block">
            {t('search.armorClass')}
          </span>
          <span className="text-sm font-bold text-accent font-mono tabular-nums">{m.ac}</span>
        </div>
        <div>
          <span className="text-[10px] text-muted uppercase font-semibold block">
            {t('search.hitPoints')}
          </span>
          <span className="text-sm font-bold text-semantic-damage font-mono tabular-nums">
            {m.hp_average}{' '}
            <span className="text-[10px] text-dim font-normal">({m.hp_formula || ''})</span>
          </span>
        </div>
        <div>
          <span className="text-[10px] text-muted uppercase font-semibold block">
            {t('search.speed')}
          </span>
          <span className="text-xs font-semibold text-secondary font-mono">
            {formatSpeed(m.speed || '30 ft.', language)}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-muted uppercase font-semibold block">
            {t('search.challengeRating')}
          </span>
          <span className="text-sm font-bold text-semantic-warning font-mono tabular-nums">{m.cr}</span>
        </div>
      </Card>

      <div className="grid grid-cols-6 gap-1.5 text-center">
        {stats.map((st) => (
          <Card key={st.label} variant="subtle" className="p-1.5">
            <span className="text-[10px] font-semibold text-muted block">{st.label}</span>
            <span className="text-xs font-bold text-accent font-mono tabular-nums">
              {formatMod(st.score)}
            </span>
            <span className="text-[10px] text-dim font-mono block tabular-nums">({st.score})</span>
          </Card>
        ))}
      </div>

      {m.traits && m.traits.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-hairline">
          <span className="text-[10px] font-semibold text-muted uppercase tracking-wider block">
            {t('search.traits')}
          </span>
          {m.traits.map((tr, idx) => (
            <div key={idx} className="text-xs leading-relaxed">
              <strong className="text-primary">{cleanRussianText(tr.name)}. </strong>
              <span className="text-secondary">{cleanRussianText(tr.desc)}</span>
            </div>
          ))}
        </div>
      )}

      {m.actions && m.actions.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-hairline">
          <span className="text-[10px] font-semibold text-semantic-damage uppercase tracking-wider block">
            {t('search.actions')}
          </span>
          {m.actions.map((act, idx) => (
            <Card key={idx} variant="subtle" className="p-2.5 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-primary text-xs">
                  {cleanRussianText(act.name)}
                </span>
                {act.damage_dice && (
                  <Badge variant="damage" size="sm" className="font-mono">
                    {act.damage_dice}
                  </Badge>
                )}
              </div>
              {act.desc && (
                <p className="text-secondary leading-relaxed text-[11px]">
                  {cleanRussianText(act.desc)}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function SpellPreview({ spell: s }: { spell: ParsedSpell }) {
  const { t, language } = useTranslation();
  const lvl = s.level === 0 ? t('search.cantrip') : t('search.spellLevel', { level: s.level });
  const name = language === 'en' ? s.name_en || s.name_ru : cleanRussianText(s.name_ru || s.name_en);
  const school = language === 'en' ? s.school : cleanRussianText(s.school_ru || s.school);
  const materials = language === 'en' ? s.materials_en || s.materials_ru : s.materials_ru;
  const description =
    language === 'en'
      ? s.description_en || s.description_ru || t('search.noDescription')
      : cleanRussianText(s.description_ru || s.description_en || t('search.noDescription'));
  const higherLevels =
    language === 'en' ? s.higher_levels_en || s.higher_levels_ru : s.higher_levels_ru;

  return (
    <div className="space-y-3 font-sans">
      <div>
        <h2 className="text-lg font-heading font-semibold text-primary tracking-tight">{name}</h2>
        <p className="text-xs text-semantic-save italic">
          {lvl}, {t('search.schoolLabel')} {school}
        </p>
      </div>

      <Card variant="subtle" className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 text-xs">
        <div>
          <span className="text-[10px] text-muted font-semibold block">
            {t('search.castingTime')}
          </span>
          <span className="text-secondary font-medium">{s.casting_time}</span>
        </div>
        <div>
          <span className="text-[10px] text-muted font-semibold block">{t('search.range')}</span>
          <span className="text-secondary font-medium">{s.range}</span>
        </div>
        <div>
          <span className="text-[10px] text-muted font-semibold block">{t('search.duration')}</span>
          <span className="text-secondary font-medium">
            {s.duration}
            {s.concentration && (
              <span className="text-semantic-warning ml-1">
                ({t('search.concentrationShort')})
              </span>
            )}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-muted font-semibold block">
            {t('search.components')}
          </span>
          <span className="text-secondary font-mono text-[11px]">
            {[
              s.components_v && t('search.compV'),
              s.components_s && t('search.compS'),
              s.components_m && t('search.compM'),
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </div>
      </Card>

      {materials && (
        <Card variant="subtle" className="text-[11px] text-muted p-2 italic">
          {t('search.materials')}: {cleanRussianText(materials)}
        </Card>
      )}

      <div className="text-xs text-secondary leading-relaxed whitespace-pre-line space-y-2 pt-2 border-t border-hairline">
        <p>{description}</p>
      </div>

      {higherLevels && (
        <div className="pt-2 border-t border-hairline text-xs">
          <strong className="text-accent">{t('search.higherLevels')}: </strong>
          <span className="text-secondary leading-relaxed">{cleanRussianText(higherLevels)}</span>
        </div>
      )}
    </div>
  );
}

function ItemPreview({ item: it }: { item: ParsedItem }) {
  const { t, language } = useTranslation();
  const name = language === 'en' ? it.name_en || it.name_ru : cleanRussianText(it.name_ru || it.name_en);
  const category = localizeItemType(it.category || it.item_type, language);
  const rarity = localizeRarity(it.rarity, language);
  const description =
    language === 'en'
      ? it.description_en || it.description_ru || t('search.noDescription')
      : cleanRussianText(it.description_ru || it.description_en || t('search.noDescription'));

  return (
    <div className="space-y-3 font-sans">
      <div>
        <h2 className="text-lg font-heading font-semibold text-primary tracking-tight">{name}</h2>
        <p className="text-xs text-semantic-warning italic">
          {category}, {rarity}
          {it.attunement ? ` (${t('search.attunementRequired')})` : ''}
        </p>
      </div>

      <Card variant="subtle" className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 text-xs">
        <div>
          <span className="text-[10px] text-muted font-semibold block">{t('search.cost')}</span>
          <span className="text-accent font-semibold font-mono tabular-nums">
            {it.cost_gp !== null ? `${it.cost_gp} ${t('search.gpUnit')}` : '—'}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-muted font-semibold block">{t('search.weight')}</span>
          <span className="text-secondary font-medium font-mono tabular-nums">
            {it.weight_lb !== null ? `${it.weight_lb} ${t('search.lbUnit')}` : '—'}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-muted font-semibold block">{t('search.damageAc')}</span>
          <span className="text-secondary font-mono">{it.damage_formula || it.ac || '—'}</span>
        </div>
        <div>
          <span className="text-[10px] text-muted font-semibold block">{t('search.mastery')}</span>
          <span className="text-semantic-heal font-medium">
            {cleanRussianText(it.weapon_mastery_ru || it.weapon_mastery || '—')}
          </span>
        </div>
      </Card>

      <div className="text-xs text-secondary leading-relaxed whitespace-pre-line space-y-2 pt-2 border-t border-hairline">
        <p>{description}</p>
      </div>
    </div>
  );
}

function ConditionPreview({ condition: c }: { condition: ConditionInfo }) {
  const { t, language } = useTranslation();
  const primaryTitle = language === 'en' ? c.nameEn : c.nameRu;
  const secondaryTitle = language === 'en' ? c.nameRu : c.nameEn;
  const primaryDesc = language === 'en' ? c.descriptionEn : c.descriptionRu;

  return (
    <div className="space-y-3 font-sans">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-heading font-semibold text-primary tracking-tight">
          {primaryTitle}
        </h2>
        <span className="text-xs text-muted font-mono">({secondaryTitle})</span>
      </div>

      <Card variant="subtle" className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: c.badgeColor }}
          />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
            {t('search.conditionRules')}
          </span>
        </div>

        <p className="text-xs text-secondary leading-relaxed whitespace-pre-line">{primaryDesc}</p>
      </Card>
    </div>
  );
}

function RulePreview({ rule: r }: { rule: Dnd2024RuleItem }) {
  const { t, language } = useTranslation();
  const title = language === 'en' ? r.nameEn : r.nameRu;

  return (
    <div className="space-y-3 font-sans">
      <div>
        <h2 className="text-lg font-heading font-semibold text-primary tracking-tight">{title}</h2>
        <p className="text-xs text-semantic-heal italic">
          {r.categoryRu} • {r.source || "Player's Handbook 2024"}
        </p>
      </div>

      {r.triggerRu && (
        <Card variant="subtle" className="text-xs p-2.5 flex items-center gap-2">
          <span className="text-accent font-semibold">{t('search.trigger')}:</span>
          <span className="text-secondary">{r.triggerRu}</span>
        </Card>
      )}

      <Card
        variant="surface"
        className="p-3 border-semantic-heal/30 bg-semantic-heal/10 text-xs text-primary font-medium"
      >
        {r.summaryRu}
      </Card>

      <div className="text-xs text-secondary leading-relaxed whitespace-pre-line space-y-2 pt-2 border-t border-hairline">
        <p>{r.descriptionRu}</p>
      </div>
    </div>
  );
}
