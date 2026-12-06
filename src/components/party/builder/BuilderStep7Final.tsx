import React from 'react';
import { Sparkles, User } from 'lucide-react';
import { Class2024 } from '../../../data/classes2024Data';
import { Species2024 } from '../../../data/species2024Data';
import { SavedForgeToken } from '../../../store/tokenForgeStore';
import { useTranslation } from '../../../i18n';
import { formatModifier } from '../../../utils/characterCalculations';
import { Button, Card, Input } from '../../ui';

export interface BuilderStep7FinalProps {
  name: string;
  level: number;
  currentClass: Class2024;
  currentSpecies: Species2024;
  avatarUrl: string;
  savedTokens: SavedForgeToken[];
  finalAc: number;
  finalHp: number;
  effectiveSpeed: string;
  dexMod: number;
  onChangeAvatarUrl: (url: string) => void;
  onOpenTokenForge: () => void;
}

export const BuilderStep7Final: React.FC<BuilderStep7FinalProps> = ({
  name,
  level,
  currentClass,
  currentSpecies,
  avatarUrl,
  savedTokens,
  finalAc,
  finalHp,
  effectiveSpeed,
  dexMod,
  onChangeAvatarUrl,
  onOpenTokenForge,
}) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';

  return (
    <div className="space-y-5">
      <Card variant="subtle" className="p-4 border-hairline space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">
          {t('characterBuilder.avatarSectionTitle')}
        </h3>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-20 h-20 rounded-full border-2 border-border-accent bg-canvas flex items-center justify-center overflow-hidden shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Token" className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-dim" />
            )}
          </div>

          <div className="space-y-2 flex-1 min-w-[240px]">
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenTokenForge}
              icon={<Sparkles className="w-4 h-4" />}
            >
              {t('characterBuilder.openTokenForgeBtn')}
            </Button>
            <p className="text-[11px] text-muted">
              {t('characterBuilder.openTokenForgeHint')}
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] text-muted block">
            {t('characterBuilder.directUrlLabel')}
          </label>
          <Input
            value={avatarUrl}
            onChange={(e) => onChangeAvatarUrl(e.target.value)}
            placeholder={t('characterBuilder.directUrlPlaceholder')}
          />
        </div>

        {savedTokens.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-hairline">
            <span className="text-[11px] font-semibold text-secondary block">
              {t('characterBuilder.pickFromLibrary', { count: savedTokens.length })}
            </span>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              {savedTokens.slice(0, 8).map((st) => {
                const isPicked = avatarUrl === st.dataUrl;
                return (
                  <Button
                    key={st.id}
                    variant="ghost"
                    size="xs"
                    onClick={() => onChangeAvatarUrl(st.dataUrl)}
                    title={st.name}
                    className={`w-12 h-12 min-w-0 min-h-0 p-0 rounded-full border-2 shrink-0 overflow-hidden ${
                      isPicked ? 'border-accent ring-1 ring-accent' : 'border-hairline'
                    }`}
                  >
                    <img src={st.dataUrl} alt={st.name} className="w-full h-full object-cover" />
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      <Card variant="elevated" className="p-4 border-border-accent text-xs space-y-2">
        <div className="font-semibold text-sm text-accent">
          {name} • {t('party.level')} {level}{' '}
          {isRu ? currentClass.nameRu : currentClass.nameEn} (
          {isRu ? currentSpecies.nameRu : currentSpecies.nameEn})
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-secondary font-mono tabular-nums text-[11px]">
          <div>
            {t('characterBuilder.summaryAc')} <strong className="text-primary">{finalAc}</strong>
          </div>
          <div>
            {t('characterBuilder.summaryHp')} <strong className="text-semantic-heal">{finalHp}</strong>
          </div>
          <div>
            {t('characterBuilder.summarySpeed')}{' '}
            <strong className="text-semantic-save">{effectiveSpeed}</strong>
          </div>
          <div>
            {t('characterBuilder.summaryInit')}{' '}
            <strong className="text-semantic-magic">{formatModifier(dexMod)}</strong>
          </div>
        </div>
      </Card>
    </div>
  );
};
