import { useState, useMemo } from 'react';
import { useCombatStore } from '../../store/combatStore';
import { useTranslation } from '../../i18n';
import { localizeMonsterName } from '../../utils/textUtils';
import { Drawer, Button, Input, Badge, EmptyState } from '../ui';
import {
  ScrollText,
  Copy,
  Download,
  Trash2,
  Check,
  Search,
  Flame,
  Heart,
  Shield,
  Skull,
  RotateCcw,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

function localizeCombatLogText(text: string, isEn: boolean): string {
  if (!isEn) return text;
  return text
    .replace(/^Бросок d(\d+)/i, 'd$1 Roll')
    .replace(/^Бросок кубиков/i, 'Dice Roll')
    .replace(/Получает (\d+) урона/i, 'Takes $1 damage')
    .replace(/Восстанавливает (\d+) ОЗ/i, 'Heals $1 HP')
    .replace(/Получает (\d+) врем\. ОЗ/i, 'Gains $1 Temp HP')
    .replace(/Убит \/ Без сознания/i, 'Incapacitated / Dead')
    .replace(/Критическое попадание!/i, 'Critical Hit!')
    .replace(/Критический промах!/i, 'Critical Miss!')
    .replace(/Попадание:/i, 'Hit:')
    .replace(/Промах:/i, 'Miss:')
    .replace(/Успех/i, 'Success')
    .replace(/Провал/i, 'Failure')
    .replace(/Раунд (\d+)/i, 'Round $1')
    .replace(/Ход:/i, 'Turn:');
}

type LogFilterType = 'all' | 'damage_heal' | 'rounds' | 'saves' | 'conditions';

export function CombatLogDrawer() {
  const { isCombatLogOpen, setCombatLogOpen, combatLog, clearCombatLog, roundCounter } = useCombatStore();
  const { t, language } = useTranslation();
  const isEnglishLocale = language === 'en';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<LogFilterType>('all');
  const [copied, setCopied] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  const filteredLogs = useMemo(() => {
    return combatLog.filter((entry) => {
      if (filterType === 'damage_heal' && !['damage', 'heal', 'temp_hp', 'knockout', 'death'].includes(entry.type)) {
        return false;
      }
      if (filterType === 'rounds' && !['round', 'turn'].includes(entry.type)) {
        return false;
      }
      if (filterType === 'saves' && entry.type !== 'death_save') {
        return false;
      }
      if (filterType === 'conditions' && !['condition_add', 'condition_remove'].includes(entry.type)) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const textMatch = entry.text.toLowerCase().includes(q);
        const actorMatch = entry.actorName?.toLowerCase().includes(q);
        const targetMatch = entry.targetName?.toLowerCase().includes(q);
        const detailsMatch = entry.details?.toLowerCase().includes(q);
        return textMatch || actorMatch || targetMatch || detailsMatch;
      }

      return true;
    });
  }, [combatLog, filterType, searchQuery]);

  const formatLogToText = (): string => {
    const locale = isEnglishLocale ? 'en-US' : 'ru-RU';
    const lines = [
      '=============================================================',
      t('combatLog.txtHeaderTitle'),
      t('combatLog.txtExportDate', { date: new Date().toLocaleString(locale) }),
      t('combatLog.txtCurrentRound', { round: roundCounter }),
      t('combatLog.txtTotalEntries', { count: combatLog.length }),
      '=============================================================',
      '',
    ];

    combatLog.forEach((entry) => {
      const ts = entry.timestamp ? `[${entry.timestamp}]` : '';
      const rd = entry.round ? `[${t('combatLog.roundPrefix', { round: entry.round })}]` : '';
      lines.push(`${ts} ${rd} ${entry.text}${entry.details ? ` (${entry.details})` : ''}`);
    });

    lines.push('', t('combatLog.txtEndOfLog'));
    return lines.join('\r\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatLogToText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('Failed to copy log:', e);
    }
  };

  const handleExportTxt = () => {
    const text = formatLogToText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ttrpg_combat_log_round_${roundCounter}_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filters: Array<{ id: LogFilterType; label: string }> = [
    { id: 'all', label: t('combatLog.allFilter') },
    { id: 'damage_heal', label: t('combatLog.damageHealFilter') },
    { id: 'rounds', label: t('combatLog.roundsFilter') },
    { id: 'saves', label: t('combatLog.savesFilter') },
    { id: 'conditions', label: t('combatLog.conditionsFilter') },
  ];

  return (
    <Drawer
      isOpen={isCombatLogOpen}
      onClose={() => setCombatLogOpen(false)}
      side="right"
      widthClassName="w-full max-w-[440px]"
      icon={<ScrollText className="w-4 h-4" />}
      title={t('combatLog.drawerTitle')}
      subtitle={t('combatLog.headerSubtitleCount', { count: combatLog.length })}
      bodyClassName="p-0 flex flex-col overflow-hidden"
    >
      <div className="p-3.5 border-b border-hairline bg-surface flex flex-col gap-2.5 flex-shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            variant="secondary"
            size="xs"
            onClick={handleCopy}
            title={t('combatLog.copyTitle')}
            icon={
              copied ? (
                <Check className="w-3.5 h-3.5 text-semantic-heal" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-accent" />
              )
            }
          >
            <span className={copied ? 'text-semantic-heal font-semibold' : undefined}>
              {copied ? t('combatLog.copiedBtn') : t('combatLog.copyBtn')}
            </span>
          </Button>

          <Button
            variant="secondary"
            size="xs"
            onClick={handleExportTxt}
            title={t('combatLog.exportTxtTitle')}
            icon={<Download className="w-3.5 h-3.5 text-semantic-save" />}
          >
            {t('combatLog.exportTxtBtn')}
          </Button>

          {combatLog.length > 0 && (
            <Button
              variant={isConfirmingClear ? 'danger' : 'ghost'}
              size="xs"
              onClick={() => {
                if (isConfirmingClear) {
                  clearCombatLog();
                  setIsConfirmingClear(false);
                } else {
                  setIsConfirmingClear(true);
                  setTimeout(() => setIsConfirmingClear(false), 3000);
                }
              }}
              className="ml-auto text-semantic-damage"
              title={isConfirmingClear ? t('combatLog.clearConfirmTitle') : t('combatLog.clearTitle')}
              icon={<Trash2 className="w-3.5 h-3.5" />}
            >
              <span className="hidden sm:inline">
                {isConfirmingClear ? t('combatLog.confirmClearBtn') : t('combatLog.clearLogBtn')}
              </span>
            </Button>
          )}
        </div>

        <Input
          type="text"
          icon={<Search className="w-3.5 h-3.5" />}
          placeholder={t('combatLog.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery('')}
        />

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {filters.map((pill) => (
            <Button
              key={pill.id}
              variant={filterType === pill.id ? 'primary' : 'ghost'}
              size="xs"
              onClick={() => setFilterType(pill.id)}
              className="whitespace-nowrap h-7 min-h-[28px] px-2.5 text-[11px]"
            >
              {pill.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 select-text">
        {filteredLogs.length === 0 ? (
          <EmptyState
            icon={<ScrollText className="w-5 h-5" />}
            title={t('combatLog.emptyLogTitle')}
            description={combatLog.length === 0 ? t('combatLog.emptyLog') : t('combatLog.emptyFilteredHint')}
          />
        ) : (
          filteredLogs.map((entry) => {
            if (entry.type === 'round') {
              return (
                <div key={entry.id} className="flex items-center justify-center gap-2 py-1.5 my-1 text-center">
                  <div className="h-px bg-hairline flex-1" />
                  <Badge variant="accent" size="sm" className="font-mono uppercase tracking-wider">
                    {entry.text}
                  </Badge>
                  <div className="h-px bg-hairline flex-1" />
                </div>
              );
            }

            let borderAccent = 'border-hairline';
            let icon = <Flame className="h-3.5 w-3.5 text-muted" />;

            if (entry.type === 'damage') {
              borderAccent = 'border-l-2 border-l-semantic-damage bg-semantic-damage/5';
              icon = <Flame className="h-3.5 w-3.5 text-semantic-damage" />;
            } else if (entry.type === 'heal') {
              borderAccent = 'border-l-2 border-l-semantic-heal bg-semantic-heal/5';
              icon = <Heart className="h-3.5 w-3.5 text-semantic-heal" />;
            } else if (entry.type === 'temp_hp') {
              borderAccent = 'border-l-2 border-l-semantic-save bg-semantic-save/5';
              icon = <Shield className="h-3.5 w-3.5 text-semantic-save" />;
            } else if (entry.type === 'death' || entry.type === 'knockout') {
              borderAccent = 'border-l-2 border-l-semantic-magic bg-semantic-magic/5';
              icon = <Skull className="h-3.5 w-3.5 text-semantic-magic" />;
            } else if (entry.type === 'turn') {
              borderAccent = 'border-l-2 border-l-accent bg-elevated';
              icon = <Sparkles className="h-3.5 w-3.5 text-accent" />;
            } else if (entry.type === 'death_save') {
              borderAccent = 'border-l-2 border-l-semantic-warning bg-semantic-warning/5';
              icon = <RotateCcw className="h-3.5 w-3.5 text-semantic-warning" />;
            }

            return (
              <div
                key={entry.id}
                className={`p-2.5 rounded-md border border-hairline ${borderAccent} flex flex-col gap-1 transition-colors hover:border-border-strong`}
              >
                <div className="flex items-center justify-between gap-1.5 text-[10px] text-muted">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="flex-shrink-0">{icon}</span>
                    {entry.actorName && (
                      <span className="font-semibold text-secondary truncate">
                        {isEnglishLocale ? localizeMonsterName(entry.actorName, 'en') || entry.actorName : entry.actorName}
                      </span>
                    )}
                    {entry.targetName && entry.actorName && (
                      <ArrowRight className="h-3 w-3 text-dim inline flex-shrink-0" />
                    )}
                    {entry.targetName && (
                      <span className="font-semibold text-primary truncate">
                        {isEnglishLocale ? localizeMonsterName(entry.targetName, 'en') || entry.targetName : entry.targetName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 font-mono tabular-nums">
                    {entry.round && (
                      <Badge variant="accent" size="sm" className="text-[9px] px-1 py-0">
                        {t('combatLog.roundPrefix', { round: entry.round })}
                      </Badge>
                    )}
                    <span className="text-dim">{entry.timestamp}</span>
                  </div>
                </div>

                <div className="text-xs text-primary font-medium leading-relaxed">
                  {localizeCombatLogText(entry.text, isEnglishLocale)}
                </div>

                {entry.details && (
                  <div className="text-[11px] text-muted font-mono bg-canvas px-2 py-1 rounded-sm border border-hairline">
                    {entry.details}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Drawer>
  );
}
