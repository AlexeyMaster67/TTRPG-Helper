import React, { useEffect, useState } from 'react';
import { Skull, Swords, Check } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useCombatStore } from '../../store/combatStore';
import { usePartyStore } from '../../store/partyStore';
import { dbService } from '../../services/dbService';
import { resolveTokenUrl } from '../../services/tokenResolver';
import { ParsedMonster } from '../../types/database';
import { CreatureSize } from '../../types/dnd5e';
import { Badge, Button, Popover } from '../ui';

interface WBMonsterBadgeProps {
  id: string; // Monster name or ID
  label?: string;
}

const monsterLookupCache = new Map<string, ParsedMonster | null>();
const monsterInflightLookups = new Map<string, Promise<ParsedMonster | null>>();

async function resolveBestiaryMonster(idOrName: string): Promise<ParsedMonster | null> {
  const raw = idOrName.trim();
  if (!raw) return null;
  const key = raw.toLowerCase();

  if (monsterLookupCache.has(key)) {
    return monsterLookupCache.get(key) ?? null;
  }

  const pending = monsterInflightLookups.get(key);
  if (pending) {
    return pending;
  }

  const lookupPromise = (async () => {
    try {
      const slugCandidate = key.replace(/\s+/g, '-');
      const byId =
        (await dbService.getMonsterById(raw)) ||
        (slugCandidate !== raw ? await dbService.getMonsterById(slugCandidate) : null);
      if (byId) {
        monsterLookupCache.set(key, byId);
        return byId;
      }

      const results = await dbService.searchMonsters(raw, 15);
      if (results.length > 0) {
        const exact =
          results.find(
            (m) =>
              m.id.toLowerCase() === key ||
              m.name_en.toLowerCase() === key ||
              m.name_ru.toLowerCase() === key
          ) || results[0];
        monsterLookupCache.set(key, exact);
        return exact;
      }

      monsterLookupCache.set(key, null);
      return null;
    } catch {
      return null;
    } finally {
      monsterInflightLookups.delete(key);
    }
  })();

  monsterInflightLookups.set(key, lookupPromise);
  return lookupPromise;
}

export const WBMonsterBadge: React.FC<WBMonsterBadgeProps> = ({ id, label }) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';
  const [showPopover, setShowPopover] = useState(false);
  const [added, setAdded] = useState(false);
  const [monster, setMonster] = useState<ParsedMonster | null>(() => {
    return monsterLookupCache.get(id.trim().toLowerCase()) ?? null;
  });
  const addCombatant = useCombatStore((s) => s.addCombatant);

  useEffect(() => {
    let active = true;
    resolveBestiaryMonster(id).then((resolved) => {
      if (active) setMonster(resolved);
    });
    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCombat = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const resolved = monster ?? (await resolveBestiaryMonster(id));
    if (resolved && !monster) {
      setMonster(resolved);
    }

    if (resolved) {
      const tokenUrl = resolveTokenUrl(resolved.name_en, resolved.name_ru) || undefined;
      const initBonus = Number(resolved.init_bonus) || 0;
      addCombatant({
        monsterDbId: resolved.id,
        name: resolved.name_en,
        nameRu: resolved.name_ru,
        cr: resolved.cr,
        hp: resolved.hp_average,
        maxHp: resolved.hp_average,
        ac: resolved.ac,
        initBonus,
        initiative: Math.floor(Math.random() * 20) + 1 + initBonus,
        speed: resolved.speed,
        size: (resolved.size as CreatureSize) || 'Medium',
        creatureType: resolved.creature_type,
        creatureTypeRu: resolved.creature_type_ru,
        tokenUrl,
        statblock: resolved,
        isPlayer: false,
      });
    } else {
      addCombatant({
        name: id,
        nameRu: id,
        cr: '—',
        hp: 10,
        maxHp: 10,
        ac: 10,
        initiative: Math.floor(Math.random() * 20) + 1,
        isPlayer: false,
      });
    }

    setAdded(true);
    const toastName = resolved ? (isRu ? resolved.name_ru : resolved.name_en) : id;
    usePartyStore.getState().showToast(t('wb.monsterAddedToast', { id: toastName }));
    setTimeout(() => setAdded(false), 1500);
  };

  const displayTitle = label || (monster ? (isRu ? monster.name_ru : monster.name_en) : id);
  const creatureTypeDisplay = monster
    ? isRu
      ? monster.creature_type_ru || monster.creature_type
      : monster.creature_type
    : null;

  return (
    <span
      className="inline-block my-0.5 mx-1 select-none"
      onMouseEnter={() => setShowPopover(true)}
      onMouseLeave={() => setShowPopover(false)}
    >
      <Popover
        open={showPopover}
        onOpenChange={setShowPopover}
        placement="top"
        align="left"
        panelClassName="w-64 p-3 text-left"
        trigger={
          <Button
            variant="danger"
            size="xs"
            className="!h-6 !min-h-[24px] !px-2 font-semibold"
            icon={<Skull className="w-3.5 h-3.5 text-semantic-damage" />}
          >
            <span>{label || id}</span>
          </Button>
        }
      >
        <div onClick={(e) => e.stopPropagation()} className="space-y-2.5 text-xs text-secondary">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2">
            <div className="flex items-center gap-1.5 font-semibold text-primary min-w-0">
              <Skull className="w-4 h-4 text-semantic-damage shrink-0" />
              <span className="truncate">{displayTitle}</span>
            </div>
            <Badge variant="damage" size="sm">
              {monster ? `${t('common.crShort')} ${monster.cr}` : t('wb.creatureLabel')}
            </Badge>
          </div>

          {monster ? (
            <div className="space-y-1.5">
              {creatureTypeDisplay && (
                <p className="text-[11px] text-muted truncate">{creatureTypeDisplay}</p>
              )}
              <div className="flex items-center gap-1.5 flex-wrap">
                <Badge variant="neutral" size="sm" value={`${t('common.acShort')} ${monster.ac}`} />
                <Badge variant="heal" size="sm" value={`${t('common.hpShort')} ${monster.hp_average}`} />
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-muted">{t('wb.unknownCreatureDesc')}</p>
          )}

          <Button
            variant={added ? 'success' : 'danger'}
            size="xs"
            onClick={handleAddToCombat}
            className="w-full"
            icon={added ? <Check className="w-3.5 h-3.5" /> : <Swords className="w-3.5 h-3.5" />}
          >
            <span>{t('wb.toCombat')}</span>
          </Button>
        </div>
      </Popover>
    </span>
  );
};
