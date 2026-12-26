import { format, isValid, parseISO } from 'date-fns';
import { Crosshair, Lock, Play, RotateCcw, Square } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { useAxionStore } from '../../stores/useAxionStore';
import type { ReflexDurationSec, ReflexSessionResult } from '../../types/axion';
import { isOverdueTask, isTodayTask } from '../../utils/dates';
import {
  buildReflexSessionResult,
  computeBoundedTargetPoint,
  computeReactionStats,
  computeReflexAccuracy,
  computeTotalScore,
  formatTimerDisplay,
  REFLEX_DURATIONS,
  type ReflexPoint,
} from '../../utils/reflex';
import { isTaskArchived } from '../../utils/tasks';
import styles from './ReflexLabPage.module.css';

type ArenaPhase = 'ready' | 'countdown' | 'active' | 'complete';

const COUNTDOWN_STEP_MS = 800;
const COUNTDOWN_STEPS = 3;

function formatHistoryDate(iso: string): string {
  const parsed = parseISO(iso);
  if (!isValid(parsed)) return iso;
  return format(parsed, 'MMM d · HH:mm');
}

export function ReflexLabPage() {
  const tasks = useAxionStore((s) => s.tasks);
  const gateEnabled = useAxionStore((s) => s.reflexLabGateEnabled);
  const setGateEnabled = useAxionStore((s) => s.setReflexLabGateEnabled);
  const durationSec = useAxionStore((s) => s.reflexDurationSec);
  const setDurationSec = useAxionStore((s) => s.setReflexDurationSec);
  const lastSession = useAxionStore((s) => s.reflexLastSession);
  const history = useAxionStore((s) => s.reflexHistory);
  const bestScore = useAxionStore((s) => s.reflexBestScore);
  const recordReflexSession = useAxionStore((s) => s.recordReflexSession);
  const setActiveRoute = useAxionStore((s) => s.setActiveRoute);

  const arenaRef = useRef<HTMLDivElement>(null);
  const spawnTimeRef = useRef<number>(0);
  const lastTargetRef = useRef<ReflexPoint | null>(null);
  const activeLockRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const countdownEndRef = useRef<number>(0);
  const sessionEndRef = useRef<number>(0);

  // Imperative mirrors prevent stale-closure scoring bugs near 00:00
  const hitsRef = useRef(0);
  const missesRef = useRef(0);
  const spawnedRef = useRef(0);
  const reactionTimesRef = useRef<number[]>([]);
  const activeDurationRef = useRef<ReflexDurationSec>(durationSec);

  const [phase, setPhase] = useState<ArenaPhase>('ready');
  const [countdownNum, setCountdownNum] = useState<number>(COUNTDOWN_STEPS);
  const [remainingMs, setRemainingMs] = useState<number>(durationSec * 1000);
  const [target, setTarget] = useState<ReflexPoint>({ x: 380, y: 210 });
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [spawned, setSpawned] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [sessionResult, setSessionResult] =
    useState<ReflexSessionResult | null>(null);
  const [wasNewBest, setWasNewBest] = useState(false);

  const activeTasks = useMemo(
    () => tasks.filter((t) => !isTaskArchived(t)),
    [tasks]
  );

  const mainQuest = useMemo(
    () =>
      activeTasks.find((t) => t.isMainQuest) ??
      activeTasks.find((t) => isTodayTask(t) || isOverdueTask(t)) ??
      null,
    [activeTasks]
  );

  const isMainQuestDone = mainQuest ? mainQuest.completed : true;
  const isLocked = gateEnabled && !isMainQuestDone;

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      activeLockRef.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  // Keep idle remaining display aligned when user changes duration selector
  useEffect(() => {
    if (phase === 'ready') {
      setRemainingMs(durationSec * 1000);
    }
  }, [durationSec, phase]);

  const spawnNextTarget = useCallback(() => {
    if (!activeLockRef.current) return;
    const el = arenaRef.current;
    const width = el ? el.clientWidth : 760;
    const height = el ? el.clientHeight : 440;
    const nextPoint = computeBoundedTargetPoint(
      width,
      height,
      lastTargetRef.current
    );
    lastTargetRef.current = nextPoint;
    spawnedRef.current += 1;
    setSpawned(spawnedRef.current);
    setTarget(nextPoint);
    spawnTimeRef.current = performance.now();
  }, []);

  const finalizeSession = useCallback(() => {
    if (!activeLockRef.current) return;
    activeLockRef.current = false;
    clearTimers();
    setRemainingMs(0);

    const prevBest = useAxionStore.getState().reflexBestScore;
    const summary = buildReflexSessionResult({
      durationSec: activeDurationRef.current,
      spawned: spawnedRef.current,
      hits: hitsRef.current,
      misses: missesRef.current,
      reactionTimesMs: reactionTimesRef.current,
    });

    setWasNewBest(prevBest === null || summary.score > prevBest);
    setSessionResult(summary);
    setPhase('complete');
    recordReflexSession(summary);
  }, [clearTimers, recordReflexSession]);

  const beginActiveSession = useCallback(
    (chosenDuration: ReflexDurationSec) => {
      clearTimers();
      activeDurationRef.current = chosenDuration;
      hitsRef.current = 0;
      missesRef.current = 0;
      spawnedRef.current = 0;
      reactionTimesRef.current = [];
      lastTargetRef.current = null;

      setHits(0);
      setMisses(0);
      setSpawned(0);
      setReactionTimes([]);
      setScore(0);
      setSessionResult(null);
      setWasNewBest(false);
      setRemainingMs(chosenDuration * 1000);

      activeLockRef.current = true;
      sessionEndRef.current = performance.now() + chosenDuration * 1000;
      setPhase('active');
      spawnNextTarget();

      timerRef.current = window.setInterval(() => {
        if (!activeLockRef.current) return;
        const left = sessionEndRef.current - performance.now();
        if (left <= 0) {
          finalizeSession();
        } else {
          setRemainingMs(left);
        }
      }, 50);
    },
    [clearTimers, finalizeSession, spawnNextTarget]
  );

  const startSession = useCallback(() => {
    if (isLocked) return;
    clearTimers();
    activeLockRef.current = false;
    const chosenDuration = durationSec;
    activeDurationRef.current = chosenDuration;
    hitsRef.current = 0;
    missesRef.current = 0;
    spawnedRef.current = 0;
    reactionTimesRef.current = [];

    setHits(0);
    setMisses(0);
    setSpawned(0);
    setReactionTimes([]);
    setScore(0);
    setSessionResult(null);
    setWasNewBest(false);
    setRemainingMs(chosenDuration * 1000);
    setCountdownNum(COUNTDOWN_STEPS);
    setPhase('countdown');

    const totalMs = COUNTDOWN_STEPS * COUNTDOWN_STEP_MS;
    countdownEndRef.current = performance.now() + totalMs;

    timerRef.current = window.setInterval(() => {
      const left = countdownEndRef.current - performance.now();
      if (left <= 0) {
        beginActiveSession(chosenDuration);
      } else {
        setCountdownNum(Math.max(1, Math.ceil(left / COUNTDOWN_STEP_MS)));
      }
    }, 50);
  }, [beginActiveSession, clearTimers, durationSec, isLocked]);

  const abortToReady = useCallback(() => {
    activeLockRef.current = false;
    clearTimers();
    setPhase('ready');
    setRemainingMs(durationSec * 1000);
  }, [clearTimers, durationSec]);

  const handleTargetClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!activeLockRef.current || phase !== 'active') return;
    if (performance.now() >= sessionEndRef.current) {
      finalizeSession();
      return;
    }

    const rt = Math.max(1, Math.round(performance.now() - spawnTimeRef.current));
    hitsRef.current += 1;
    reactionTimesRef.current = [...reactionTimesRef.current, rt];

    setHits(hitsRef.current);
    setReactionTimes(reactionTimesRef.current);
    setScore(computeTotalScore(reactionTimesRef.current, missesRef.current));
    spawnNextTarget();
  };

  const handleArenaClick = () => {
    if (!activeLockRef.current || phase !== 'active') return;
    if (performance.now() >= sessionEndRef.current) {
      finalizeSession();
      return;
    }
    missesRef.current += 1;
    setMisses(missesRef.current);
    setScore(computeTotalScore(reactionTimesRef.current, missesRef.current));
  };

  const currentStats = useMemo(
    () => computeReactionStats(reactionTimes),
    [reactionTimes]
  );

  const displayHits =
    phase === 'complete' && sessionResult
      ? sessionResult.hits
      : phase === 'ready' && lastSession
        ? lastSession.hits
        : hits;
  const displaySpawned =
    phase === 'complete' && sessionResult
      ? sessionResult.spawned
      : phase === 'ready' && lastSession
        ? lastSession.spawned
        : spawned;
  const displayMisses =
    phase === 'complete' && sessionResult
      ? sessionResult.misses
      : phase === 'ready' && lastSession
        ? lastSession.misses
        : misses;
  const displayScore =
    phase === 'complete' && sessionResult
      ? sessionResult.score
      : phase === 'ready' && lastSession
        ? lastSession.score
        : score;
  const displayAvgMs =
    phase === 'complete' && sessionResult
      ? sessionResult.avgReactionMs
      : phase === 'ready' && lastSession
        ? lastSession.avgReactionMs
        : currentStats.avgReactionMs;
  const displayBestMs =
    phase === 'complete' && sessionResult
      ? sessionResult.bestReactionMs
      : phase === 'ready' && lastSession
        ? lastSession.bestReactionMs
        : currentStats.bestReactionMs;
  const displayAccuracy =
    phase === 'complete' && sessionResult
      ? sessionResult.accuracy
      : phase === 'ready' && lastSession
        ? lastSession.accuracy
        : computeReflexAccuracy(hits, misses);

  const isLowTime = phase === 'active' && remainingMs <= 10_000;
  const controlsDisabled = phase === 'countdown' || phase === 'active';

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <p className="section-eyebrow">Precision &amp; Reaction Training</p>
        <h1
          id="main-heading"
          tabIndex={-1}
          className={`editorial-title ${styles.title}`}
        >
          Reflex Lab
        </h1>
        <p className={styles.subtitle}>
          Short, finite precision drills with monotonic reaction timing. Designed as a calm cognitive reset between focused blocks—no endless loops or streak pressure.
        </p>
      </header>

      {/* Configurable Main Quest Gating Bar */}
      <div className={styles.policyBar}>
        <div className={styles.policyInfo}>
          <span className={styles.policyTitle}>
            Optional priority gate: Unlock after completing today’s Main Quest
          </span>
          <span className={styles.policyDesc}>
            Main Quest status: {isMainQuestDone ? 'Completed' : 'In progress'} · Configurable anytime; never restricts Overview, Tasks, Calendar, or Settings.
          </span>
        </div>
        <div className={styles.policyControls}>
          <button
            type="button"
            className="ax-btn ax-btn-subtle"
            aria-pressed={gateEnabled}
            onClick={() => {
              const nextEnabled = !gateEnabled;
              setGateEnabled(nextEnabled);
              if (nextEnabled && !isMainQuestDone && phase !== 'ready') {
                abortToReady();
              }
            }}
          >
            <Lock size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>{gateEnabled ? 'Gate enabled' : 'Gate disabled'}</span>
          </button>
        </div>
      </div>

      {/* Session Configuration & Summary Row */}
      <div className={styles.configRow}>
        <div className={styles.durationGroup}>
          <span className={styles.configLabel}>Session Duration</span>
          <div
            className={styles.durationSwitcher}
            role="group"
            aria-label="Session duration"
          >
            {REFLEX_DURATIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={controlsDisabled}
                aria-pressed={durationSec === sec}
                className={`${styles.durationBtn} tabular-nums ${
                  durationSec === sec ? styles.durationBtnActive : ''
                }`}
                onClick={() => setDurationSec(sec)}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <div className={styles.summaryMeta}>
          <span className={`${styles.summaryPill} tabular-nums`}>
            Best score: {bestScore !== null ? bestScore : '—'}
          </span>
          {lastSession && (
            <span className={`${styles.summaryPill} tabular-nums`}>
              Last: {lastSession.score} pts · {lastSession.accuracy}% ·{' '}
              {lastSession.avgReactionMs > 0
                ? `${lastSession.avgReactionMs} ms`
                : '—'}{' '}
              ({lastSession.durationSec}s)
            </span>
          )}
        </div>
      </div>

      {/* Live Telemetry Strip */}
      <div className={styles.telemetryStrip} aria-label="Session telemetry">
        <div className={styles.metricCell}>
          <span
            data-testid="reflex-timer"
            className={`${styles.metricValue} tabular-nums ${
              isLowTime ? styles.metricValueAmber : ''
            }`}
          >
            {formatTimerDisplay(remainingMs)}
          </span>
          <span className={styles.metricLabel}>Remaining</span>
        </div>

        <div className={styles.metricCell}>
          <span
            data-testid="reflex-score"
            className={`${styles.metricValue} tabular-nums`}
          >
            {displayScore}
          </span>
          <span className={styles.metricLabel}>
            Score{bestScore !== null ? ` · Best ${bestScore}` : ''}
          </span>
        </div>

        <div className={styles.metricCell}>
          <span
            data-testid="reflex-hits"
            className={`${styles.metricValue} tabular-nums`}
          >
            {displayHits}
          </span>
          <span className={styles.metricLabel}>
            Hits{displaySpawned > 0 ? ` · ${displaySpawned} spawned` : ''}
          </span>
        </div>

        <div className={styles.metricCell}>
          <span
            data-testid="reflex-accuracy"
            className={`${styles.metricValue} tabular-nums`}
          >
            {displayHits + displayMisses > 0 ? `${displayAccuracy}%` : '—'}
          </span>
          <span className={styles.metricLabel}>
            Accuracy{displayMisses > 0 ? ` · ${displayMisses} missed` : ''}
          </span>
        </div>

        <div className={styles.metricCell}>
          <span
            data-testid="reflex-avg-rt"
            className={`${styles.metricValue} tabular-nums`}
          >
            {displayAvgMs > 0 ? `${displayAvgMs} ms` : '—'}
          </span>
          <span className={styles.metricLabel}>
            Avg Reaction{displayBestMs !== null ? ` · Best ${displayBestMs} ms` : ''}
          </span>
        </div>
      </div>

      {/* Training Arena */}
      <section className={styles.arenaWrap} aria-label="Precision training arena">
        <div className={styles.arenaMeta}>
          <span className="section-eyebrow">
            {phase === 'countdown'
              ? 'Get ready'
              : phase === 'active'
                ? `Active session · ${activeDurationRef.current}s drill`
                : phase === 'complete'
                  ? 'Session complete'
                  : isLocked
                    ? 'Paused by priority gate'
                    : `Ready · ${durationSec}s drill`}
          </span>
          {(phase === 'countdown' || phase === 'active') && (
            <button type="button" className="ax-btn" onClick={abortToReady}>
              <Square size={12} strokeWidth={1.6} aria-hidden="true" />
              <span>{phase === 'countdown' ? 'Cancel' : 'End early'}</span>
            </button>
          )}
        </div>

        <div
          ref={arenaRef}
          data-testid="reflex-arena"
          data-phase={phase}
          className={`${styles.arena} ${
            phase === 'active' ? styles.arenaActive : ''
          }`}
          onClick={handleArenaClick}
        >
          {isLocked && phase === 'ready' && (
            <div className={styles.overlay}>
              <Lock size={20} strokeWidth={1.5} color="#A3B18A" aria-hidden="true" />
              <h2 className={styles.overlayTitle}>
                Reflex Lab is waiting for today’s Main Quest
              </h2>
              <p className={styles.overlayText}>
                {mainQuest
                  ? `Your current priority is “${mainQuest.title}”. Complete it when ready—or turn off the optional gate if you want to practice now.`
                  : 'Complete your designated daily priority to unlock this session, or turn off the optional gate.'}
              </p>
              <div className={styles.overlayActions}>
                <button
                  type="button"
                  className="ax-btn ax-btn-primary"
                  onClick={() => setActiveRoute('overview')}
                >
                  Go to Overview
                </button>
                <button
                  type="button"
                  className="ax-btn ax-btn-subtle"
                  onClick={() => setGateEnabled(false)}
                >
                  Disable gate
                </button>
              </div>
            </div>
          )}

          {!isLocked && phase === 'ready' && (
            <div className={styles.overlay}>
              <Crosshair
                size={22}
                strokeWidth={1.4}
                color="#A3B18A"
                aria-hidden="true"
              />
              <h2 className={styles.overlayTitle}>
                {durationSec}-Second Precision Calibration
              </h2>
              <p className={styles.overlayText}>
                Click each reticle target cleanly as it appears. Accuracy = hits ÷ (hits + misses). Reaction time is measured with a monotonic browser clock.
              </p>
              <div className={styles.overlayActions}>
                <button
                  type="button"
                  className="ax-btn ax-btn-primary"
                  onClick={startSession}
                >
                  <Play size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>Start Session</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'countdown' && (
            <div className={styles.overlay} role="status" aria-live="polite">
              <span className="section-eyebrow">Starting in</span>
              <span
                data-testid="reflex-countdown"
                className={`${styles.countdownNum} tabular-nums`}
              >
                {countdownNum}
              </span>
              <p className={styles.overlayText}>
                Focus near the center of the arena.
              </p>
            </div>
          )}

          {phase === 'active' && (
            <button
              type="button"
              data-testid="reflex-target"
              className={styles.targetBtn}
              style={{
                insetInlineStart: `${target.x}px`,
                insetBlockStart: `${target.y}px`,
              }}
              onClick={handleTargetClick}
              aria-label={`Target ${hits + 1}`}
            >
              <span className={styles.targetCore} aria-hidden="true" />
            </button>
          )}

          {phase === 'complete' && sessionResult && (
            <div className={styles.overlay} data-testid="reflex-results">
              <span className="section-eyebrow">
                {sessionResult.durationSec}s Calibration Complete
                {wasNewBest ? ' · New Best' : ''}
              </span>
              <h2 className={styles.overlayTitle}>Session Results</h2>
              <div className={styles.summaryGrid}>
                <div className={styles.summaryStat}>
                  <span className={`${styles.summaryNum} tabular-nums`}>
                    {sessionResult.score}
                  </span>
                  <span className={styles.summaryLabel}>Total Score</span>
                </div>
                <div className={styles.summaryStat}>
                  <span className={`${styles.summaryNum} tabular-nums`}>
                    {sessionResult.accuracy}%
                  </span>
                  <span className={styles.summaryLabel}>Accuracy</span>
                </div>
                <div className={styles.summaryStat}>
                  <span className={`${styles.summaryNum} tabular-nums`}>
                    {sessionResult.avgReactionMs > 0
                      ? `${sessionResult.avgReactionMs} ms`
                      : '—'}
                  </span>
                  <span className={styles.summaryLabel}>Avg Reaction</span>
                </div>
                <div className={styles.summaryStat}>
                  <span className={`${styles.summaryNum} tabular-nums`}>
                    {sessionResult.bestReactionMs !== null
                      ? `${sessionResult.bestReactionMs} ms`
                      : '—'}
                  </span>
                  <span className={styles.summaryLabel}>Best Reaction</span>
                </div>
                <div className={styles.summaryStat}>
                  <span className={`${styles.summaryNum} tabular-nums`}>
                    {sessionResult.hits} / {sessionResult.spawned}
                  </span>
                  <span className={styles.summaryLabel}>
                    Hit / Spawned · {sessionResult.misses} miss
                  </span>
                </div>
              </div>
              <div className={styles.overlayActions}>
                <button
                  type="button"
                  className="ax-btn ax-btn-primary"
                  onClick={startSession}
                >
                  <RotateCcw size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>Retry Session</span>
                </button>
                <button
                  type="button"
                  className="ax-btn ax-btn-subtle"
                  onClick={abortToReady}
                >
                  Return to Reflex Lab
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Recent Performance History */}
      <section
        className={styles.historySection}
        aria-labelledby="reflex-history-heading"
      >
        <div className={styles.historyHeader}>
          <h2 id="reflex-history-heading" className="section-eyebrow">
            Recent Performance History
          </h2>
          <span className={`${styles.historyMeta} tabular-nums`}>
            {history.length} {history.length === 1 ? 'session' : 'sessions'} stored locally
          </span>
        </div>

        {history.length > 0 ? (
          <div className={styles.historyTableWrap}>
            <table className={styles.historyTable}>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Duration</th>
                  <th scope="col">Score</th>
                  <th scope="col">Accuracy</th>
                  <th scope="col">Avg RT</th>
                  <th scope="col">Best RT</th>
                  <th scope="col">Hits</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 8).map((item) => (
                  <tr key={item.id}>
                    <td className="tabular-nums">
                      {formatHistoryDate(item.completedAt)}
                    </td>
                    <td className="tabular-nums">{item.durationSec}s</td>
                    <td className={`${styles.scoreCell} tabular-nums`}>
                      {item.score}
                    </td>
                    <td className="tabular-nums">{item.accuracy}%</td>
                    <td className="tabular-nums">
                      {item.avgReactionMs > 0 ? `${item.avgReactionMs} ms` : '—'}
                    </td>
                    <td className="tabular-nums">
                      {item.bestReactionMs !== null
                        ? `${item.bestReactionMs} ms`
                        : '—'}
                    </td>
                    <td className="tabular-nums">
                      {item.hits} / {item.spawned}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.emptyHistory}>
            No completed sessions yet. Start a 60s or 90s calibration round to log your baseline.
          </p>
        )}
      </section>

      <p className={styles.footerNote}>
        Scoring notes: Accuracy = hits ÷ (hits + misses). Score combines monotonic reaction speed (<code>performance.now()</code>) with a 25-point miss penalty, floored at 0. Only compact session summaries are stored locally.
      </p>
    </div>
  );
}
