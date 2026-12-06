import fs from 'fs';
import path from 'path';

// 1. CombatantConditions.tsx
const condPath = path.resolve('src/components/tracker/combatant/CombatantConditions.tsx');
let cond = fs.readFileSync(condPath, 'utf8');
const isCondCRLF = cond.includes('\r\n');
cond = cond.replace(/\r\n/g, '\n');

cond = cond.replace(
  "import { Shield, ShieldOff, Zap, X, Clock } from 'lucide-react';",
  "import { Shield, ShieldOff, Brain, X, Clock } from 'lucide-react';"
);

cond = cond.replace(
  `        <Zap
          className={clsx(
            'h-3.5 w-3.5',
            combatant.isConcentrating && 'fill-blue-400 text-blue-200'
          )}
        />`,
  `        <Brain
          className={clsx(
            'h-3.5 w-3.5',
            combatant.isConcentrating && 'text-blue-300 drop-shadow-[0_0_6px_rgba(96,165,250,0.5)]'
          )}
        />`
);

fs.writeFileSync(condPath, isCondCRLF ? cond.replace(/\n/g, '\r\n') : cond, 'utf8');
console.log('Fixed CombatantConditions: replaced Zap with Brain');

// 2. CombatantHeader.tsx
const headerPath = path.resolve('src/components/tracker/combatant/CombatantHeader.tsx');
let header = fs.readFileSync(headerPath, 'utf8');
const isHeaderCRLF = header.includes('\r\n');
header = header.replace(/\r\n/g, '\n');

header = header.replace(
  "import { Eye, X, Zap, Sparkles, Crosshair, FileText } from 'lucide-react';",
  "import { Eye, X, Flame, Sparkles, Crosshair, FileText } from 'lucide-react';"
);

const oldHeaderBanner = `      {/* Верхняя плашка текущего хода с золотым сиянием */}
      {isActiveTurn && (
        <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-amber-500/25 via-gold/35 to-amber-500/25 text-gold-light text-xs font-black uppercase tracking-wider shadow-sm rounded-t-glass-lg -mx-3 -mt-2 mb-2 border-b border-gold/40 select-none">
          <span className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 fill-gold text-gold animate-pulse flex-shrink-0" />
            <span className="font-extrabold tracking-widest leading-none text-white drop-shadow-sm">
              {isEn ? 'CURRENT TURN' : 'ТЕКУЩИЙ ХОД'}
            </span>
          </span>
          <span className="text-[10px] font-mono font-bold text-amber-200/90 hidden sm:inline leading-none">
            {isEn ? 'Hotkey: Space' : 'Горячая клавиша: Пробел'}
          </span>
        </div>
      )}`;

const newHeaderBanner = `      {/* Верхняя плашка текущего хода в едином стиле Dark Swiss */}
      {isActiveTurn && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-gold/15 border-b border-gold/30 text-gold-light text-xs font-bold uppercase tracking-wider rounded-t-glass-lg -mx-3 -mt-2 mb-2 select-none shadow-sm backdrop-blur-sm">
          <span className="flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-[#f5b920] flex-shrink-0" />
            <span className="font-extrabold tracking-wider leading-none text-white">
              {isEn ? 'CURRENT TURN' : 'ТЕКУЩИЙ ХОД'}
            </span>
          </span>
          <span className="text-[10px] font-mono font-medium text-amber-200/80 hidden sm:inline leading-none">
            {isEn ? 'Hotkey: Space' : 'Горячая клавиша: Пробел'}
          </span>
        </div>
      )}`;

if (header.includes(oldHeaderBanner)) {
  header = header.replace(oldHeaderBanner, newHeaderBanner);
} else {
  // Replace just the Zap inside the banner
  header = header.replace('<Zap className="h-3.5 w-3.5 fill-gold text-gold animate-pulse flex-shrink-0" />', '<Flame className="h-3.5 w-3.5 text-[#f5b920] flex-shrink-0" />');
}

fs.writeFileSync(headerPath, isHeaderCRLF ? header.replace(/\n/g, '\r\n') : header, 'utf8');
console.log('Fixed CombatantHeader: replaced Zap with Flame and updated banner styling');

// 3. CombatQuickInputHud.tsx
const hudPath = path.resolve('src/components/combat/CombatQuickInputHud.tsx');
let hud = fs.readFileSync(hudPath, 'utf8');
const isHudCRLF = hud.includes('\r\n');
hud = hud.replace(/\r\n/g, '\n');

// Replace Zap icon with Crosshair
hud = hud.replace(
  "import { Zap, Skull, Check, CornerDownLeft, X, ArrowUpDown, Swords, Heart, Shield } from 'lucide-react';",
  "import { Crosshair, Skull, Check, CornerDownLeft, X, ArrowUpDown, Swords, Heart, Shield } from 'lucide-react';"
);
hud = hud.replace(
  '<Zap className="w-3 h-3 text-[#f5b920] animate-pulse" />',
  '<Crosshair className="w-3 h-3 text-[#f5b920] flex-shrink-0" />'
);

// Fix layout collision by hiding wide shortcuts on narrow container widths and avoiding overlap
hud = hud.replace(
  '<div className="hidden md:flex items-center gap-2 text-[11px] text-gray-400">',
  '<div className="hidden xl:flex items-center gap-2 text-[11px] text-gray-400 flex-shrink-0">'
);

// Ensure target indicator capsule truncates nicely
hud = hud.replace(
  '<div className="flex items-center gap-2 min-w-0">',
  '<div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">'
);
hud = hud.replace(
  '<div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[11px] text-gray-300">',
  '<div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[11px] text-gray-300 min-w-0 truncate">'
);

fs.writeFileSync(hudPath, isHudCRLF ? hud.replace(/\n/g, '\r\n') : hud, 'utf8');
console.log('Fixed CombatQuickInputHud: replaced Zap with Crosshair and solved layout overlap');

// 4. PlayerActionResultPanel.tsx
const actionPanelPath = path.resolve('src/components/tracker/PlayerActionResultPanel.tsx');
let ap = fs.readFileSync(actionPanelPath, 'utf8');
const isApCRLF = ap.includes('\r\n');
ap = ap.replace(/\r\n/g, '\n');

// Replace Zap with Sparkles and Activity in imports
ap = ap.replace(
  "import {\n  Swords,\n  Heart,\n  Zap,\n  Check,\n  Crosshair,\n  ChevronRight,\n  Sparkles,\n  BookOpen,\n  ChevronUp,\n  ChevronDown,\n} from 'lucide-react';",
  "import {\n  Swords,\n  Heart,\n  Activity,\n  Check,\n  Crosshair,\n  ChevronRight,\n  Sparkles,\n  BookOpen,\n  ChevronUp,\n  ChevronDown,\n} from 'lucide-react';"
);

// Replace condition tab icon
ap = ap.replace(
  '<Zap className="h-3.5 w-3.5 text-sapphire flex-shrink-0" />',
  '<Activity className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />'
);

// Replace Nat 20 icon
ap = ap.replace(
  '<Zap className="h-3 w-3 text-amber-400 inline" />',
  '<Sparkles className="h-3 w-3 text-amber-400 inline" />'
);

// Replace apply condition icon
ap = ap.replace(
  '<Zap className="h-4 w-4 flex-shrink-0" />',
  '<Check className="h-4 w-4 flex-shrink-0" />'
);

// Upgrade damage input styling to Dark Swiss glass tokens
ap = ap.replace(
  'className="w-full bg-surface border-2 border-gold/40 focus:border-gold text-lg font-bold font-mono px-3 pr-9 py-1.5 rounded-lg text-gold-light outline-none"',
  'className="w-full min-h-[38px] bg-[rgba(10,14,22,0.65)] border border-[rgba(255,255,255,0.14)] focus:border-[#f5b920] text-base font-bold font-mono px-3 pr-9 py-1.5 rounded-glass text-gold-light outline-none transition-colors"'
);

// Upgrade quick buttons
const oldBtns = `<button
                  type="button"
                  onClick={() => addDamageDelta(1)}
                  className="min-w-[28px] px-2 py-1.5 bg-surface border border-border-subtle hover:border-gold rounded font-mono text-xs text-gray-200 font-bold text-center cursor-pointer"
                  title={isEn ? "+1 damage" : "+1 к урону"}
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => addDamageDelta(5)}
                  className="min-w-[28px] px-2 py-1.5 bg-surface border border-border-subtle hover:border-gold rounded font-mono text-xs text-gray-200 font-bold text-center cursor-pointer"
                  title={isEn ? "+5 damage" : "+5 к урону"}
                >
                  +5
                </button>
                <button
                  type="button"
                  onClick={() => addDamageDelta(10)}
                  className="min-w-[28px] px-2 py-1.5 bg-surface border border-border-subtle hover:border-gold rounded font-mono text-xs text-gray-200 font-bold text-center cursor-pointer"
                  title={isEn ? "+10 damage" : "+10 к урону"}
                >
                  +10
                </button>
                <button
                  type="button"
                  onClick={halveDamage}
                  className="min-w-[28px] px-2 py-1.5 bg-surface border border-border-subtle hover:border-amber rounded font-mono text-xs text-amber-300 font-bold text-center cursor-pointer"
                  title={isEn ? "Half damage (on successful save)" : "Половина урона (при успешном спасброске)"}
                >
                  ½
                </button>
                <button
                  type="button"
                  onClick={() => setDamageInput('0')}
                  className="min-w-[28px] px-2 py-1.5 bg-surface border border-border-subtle hover:border-red-500 rounded font-mono text-xs text-gray-400 hover:text-red-300 text-center cursor-pointer"
                  title={isEn ? "Reset damage to 0" : "Сбросить урон в 0"}
                >
                  C
                </button>`;

const newBtns = `<button
                  type="button"
                  onClick={() => addDamageDelta(1)}
                  className="min-h-[34px] min-w-[32px] px-2.5 py-1 bg-white/5 border border-white/10 hover:border-gold/50 hover:bg-white/10 rounded-glass font-mono text-xs text-gray-200 font-bold text-center transition-all cursor-pointer"
                  title={isEn ? "+1 damage" : "+1 к урону"}
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => addDamageDelta(5)}
                  className="min-h-[34px] min-w-[32px] px-2.5 py-1 bg-white/5 border border-white/10 hover:border-gold/50 hover:bg-white/10 rounded-glass font-mono text-xs text-gray-200 font-bold text-center transition-all cursor-pointer"
                  title={isEn ? "+5 damage" : "+5 к урону"}
                >
                  +5
                </button>
                <button
                  type="button"
                  onClick={() => addDamageDelta(10)}
                  className="min-h-[34px] min-w-[32px] px-2.5 py-1 bg-white/5 border border-white/10 hover:border-gold/50 hover:bg-white/10 rounded-glass font-mono text-xs text-gray-200 font-bold text-center transition-all cursor-pointer"
                  title={isEn ? "+10 damage" : "+10 к урону"}
                >
                  +10
                </button>
                <button
                  type="button"
                  onClick={halveDamage}
                  className="min-h-[34px] min-w-[32px] px-2.5 py-1 bg-white/5 border border-white/10 hover:border-amber-400/50 hover:bg-white/10 rounded-glass font-mono text-xs text-amber-300 font-bold text-center transition-all cursor-pointer"
                  title={isEn ? "Half damage (on successful save)" : "Половина урона (при успешном спасброске)"}
                >
                  ½
                </button>
                <button
                  type="button"
                  onClick={() => setDamageInput('0')}
                  className="min-h-[34px] min-w-[32px] px-2.5 py-1 bg-white/5 border border-white/10 hover:border-red-500/50 hover:bg-red-950/30 rounded-glass font-mono text-xs text-gray-400 hover:text-red-300 text-center transition-all cursor-pointer"
                  title={isEn ? "Reset damage to 0" : "Сбросить урон в 0"}
                >
                  C
                </button>`;

ap = ap.replace(oldBtns, newBtns);

// Upgrade select and roll input
ap = ap.replace(
  'className="w-full bg-surface border border-border-subtle text-xs rounded-lg px-2 py-1 text-gray-200 outline-none truncate"',
  'className="w-full min-h-[34px] bg-[rgba(10,14,22,0.65)] border border-[rgba(255,255,255,0.12)] focus:border-[#f5b920] text-xs rounded-glass px-2.5 py-1 text-gray-200 outline-none truncate transition-colors"'
);
ap = ap.replace(
  'className="w-full bg-surface border border-border-subtle text-xs rounded-lg px-2 py-1 text-gray-200 outline-none font-mono"',
  'className="w-full min-h-[34px] bg-[rgba(10,14,22,0.65)] border border-[rgba(255,255,255,0.12)] focus:border-[#f5b920] text-xs rounded-glass px-2.5 py-1 text-gray-200 outline-none font-mono transition-colors"'
);

// Upgrade damage box container
ap = ap.replace(
  'className="bg-card p-3 rounded-lg border border-border-subtle space-y-2.5"',
  'className="bg-[rgba(20,26,38,0.7)] backdrop-blur-md p-3.5 rounded-glass-xl border border-[rgba(255,255,255,0.08)] space-y-3 shadow-sm"'
);

fs.writeFileSync(actionPanelPath, isApCRLF ? ap.replace(/\n/g, '\r\n') : ap, 'utf8');
console.log('Fixed PlayerActionResultPanel: replaced Zap and modernized design tokens');
