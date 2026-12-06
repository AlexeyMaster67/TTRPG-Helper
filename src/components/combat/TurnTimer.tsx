import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Timer,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { broadcastService } from '../../services/broadcastService';
import { useTranslation } from '../../i18n';
import { Button, Popover } from '../ui';

// Procedural audio warning synthesizer using Web Audio API (100% offline, 0 asset dependencies)
function playBeep(frequency = 600, duration = 0.15, count = 1) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    for (let i = 0; i < count; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime + i * (duration + 0.08));

      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * (duration + 0.08));
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * (duration + 0.08) + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + i * (duration + 0.08));
      osc.stop(ctx.currentTime + i * (duration + 0.08) + duration);
    }
  } catch {
    // Audio might be blocked by browser policy until user interaction
  }
}

export function TurnTimer() {
  const { t } = useTranslation();
  const currentTurnIndex = useCombatStore((s) => s.currentTurnIndex);
  const combatantsCount = useCombatStore((s) => s.combatants.length);

  const [totalSeconds, setTotalSeconds] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('dnd_turn_timer_seconds');
      return saved ? parseInt(saved, 10) : 90;
    } catch {
      return 90;
    }
  });

  const [secondsLeft, setSecondsLeft] = useState<number>(totalSeconds);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dnd_turn_timer_sound') !== 'false';
    } catch {
      return true;
    }
  });

  const prevTurnIndexRef = useRef<number>(currentTurnIndex);

  // Auto-reset when current combatant turn changes
  useEffect(() => {
    if (combatantsCount > 0 && prevTurnIndexRef.current !== currentTurnIndex) {
      prevTurnIndexRef.current = currentTurnIndex;
      setSecondsLeft(totalSeconds);
      setIsRunning(true);
    }
  }, [currentTurnIndex, combatantsCount, totalSeconds]);

  // Countdown tick effect
  useEffect(() => {
    if (!isRunning || secondsLeft <= 0 || combatantsCount === 0) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);

        if (next === 10 && soundEnabled) {
          playBeep(700, 0.12, 2);
        }

        if (next === 0 && soundEnabled) {
          playBeep(450, 0.25, 3);
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, secondsLeft, combatantsCount, soundEnabled]);

  // Sync turn timer state with Player Display View via BroadcastChannel
  useEffect(() => {
    broadcastService.send({
      type: 'SYNC_TURN_TIMER',
      payload: {
        secondsLeft,
        totalSeconds,
        isRunning,
      },
    });
  }, [secondsLeft, totalSeconds, isRunning]);

  const handleSelectPreset = (sec: number) => {
    setTotalSeconds(sec);
    setSecondsLeft(sec);
    setIsRunning(true);
    try {
      localStorage.setItem('dnd_turn_timer_seconds', String(sec));
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    try {
      localStorage.setItem('dnd_turn_timer_sound', String(nextVal));
    } catch {
      // Ignore storage errors
    }
  };

  const handleReset = useCallback(() => {
    setSecondsLeft(totalSeconds);
    setIsRunning(true);
  }, [totalSeconds]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const progressRatio = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;
  const percent = Math.round(progressRatio * 100);

  const isExpired = secondsLeft === 0;
  const isWarning = secondsLeft > 0 && secondsLeft <= 15;

  const presets = [
    { sec: 60, label: t('combat.timerPreset60') },
    { sec: 90, label: t('combat.timerPreset90') },
    { sec: 120, label: t('combat.timerPreset120') },
    { sec: 180, label: t('combat.timerPreset180') },
  ];

  return (
    <div
      className="flex items-center gap-1 rounded-full border border-hairline bg-elevated px-2 py-0.5 text-xs select-none"
      title={t('combat.timerTooltip', { time: timeFormatted, total: totalSeconds })}
    >
      <Timer
        className={`h-3.5 w-3.5 shrink-0 ${
          isExpired
            ? 'text-semantic-damage'
            : isWarning
            ? 'text-semantic-warning'
            : 'text-accent'
        }`}
      />

      <Popover
        align="right"
        panelClassName="w-56 p-1.5"
        trigger={
          <Button
            variant="ghost"
            size="xs"
            className="h-6 px-1.5 gap-1"
            title={t('combat.timerConfigureTitle')}
          >
            <span
              className={`font-mono font-bold text-xs tabular-nums leading-none tracking-tight ${
                isExpired
                  ? 'text-semantic-damage'
                  : isWarning
                  ? 'text-semantic-warning'
                  : 'text-primary'
              }`}
            >
              {timeFormatted}
            </span>
            <ChevronDown className="h-2.5 w-2.5 text-muted" />
          </Button>
        }
      >
        {(close) => (
          <div className="flex flex-col gap-0.5 text-xs">
            <span className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
              {t('combat.timerLimitHeading')}
            </span>
            {presets.map((preset) => (
              <Button
                key={preset.sec}
                variant="ghost"
                size="xs"
                active={totalSeconds === preset.sec}
                className="w-full justify-between px-2.5 py-1.5 text-left"
                onClick={() => {
                  handleSelectPreset(preset.sec);
                  close();
                }}
              >
                <span>{preset.label}</span>
                {totalSeconds === preset.sec && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
              </Button>
            ))}
          </div>
        )}
      </Popover>

      <div className="h-1.5 w-10 sm:w-12 shrink-0 overflow-hidden rounded-full border border-hairline bg-canvas">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isExpired
              ? 'bg-semantic-damage'
              : isWarning
              ? 'bg-semantic-warning'
              : progressRatio > 0.5
              ? 'bg-semantic-heal'
              : 'bg-accent'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <Button
        variant="icon"
        size="xs"
        onClick={() => setIsRunning((prev) => !prev)}
        disabled={combatantsCount === 0}
        title={isRunning ? t('combat.timerPauseTitle') : t('combat.timerStartTitle')}
        className="h-6 w-6"
      >
        {isRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 text-accent" />}
      </Button>

      <Button
        variant="icon"
        size="xs"
        onClick={handleReset}
        disabled={combatantsCount === 0}
        title={t('combat.timerResetTitle')}
        className="h-6 w-6"
      >
        <RotateCcw className="h-2.5 w-2.5" />
      </Button>

      <Button
        variant="icon"
        size="xs"
        onClick={handleToggleSound}
        title={soundEnabled ? t('combat.timerSoundOnTitle') : t('combat.timerSoundOffTitle')}
        className="h-6 w-6"
      >
        {soundEnabled ? (
          <Volume2 className="h-3 w-3 text-semantic-heal" />
        ) : (
          <VolumeX className="h-3 w-3 text-muted" />
        )}
      </Button>
    </div>
  );
}
