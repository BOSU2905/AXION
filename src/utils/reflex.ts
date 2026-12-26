import type { ReflexDurationSec, ReflexSessionResult } from '../types/axion';

export const REFLEX_DURATIONS: readonly ReflexDurationSec[] = [60, 90];
export const DEFAULT_REFLEX_DURATION: ReflexDurationSec = 60;
export const TARGET_DIAMETER_PX = 40;
export const ARENA_EDGE_PADDING_PX = 36;
export const MISS_PENALTY_POINTS = 25;

export interface ReflexPoint {
  x: number;
  y: number;
}

/**
 * Documented Accuracy Formula:
 * Accuracy (%) = round((hits / (hits + misses)) * 100), or 0 if no clicks occurred.
 */
export function computeReflexAccuracy(hits: number, misses: number): number {
  const safeHits = Math.max(0, hits);
  const safeMisses = Math.max(0, misses);
  const totalAttempts = safeHits + safeMisses;
  if (totalAttempts <= 0) return 0;
  return Math.round((safeHits / totalAttempts) * 100);
}

/**
 * Deterministic reaction scoring per hit:
 * Faster monotonic reaction times yield up to 932 pts; floor is 150 pts.
 */
export function computeHitPoints(reactionMs: number): number {
  const clampedMs = Math.max(80, reactionMs);
  return Math.max(150, Math.round(1000 - Math.min(850, clampedMs * 0.85)));
}

/**
 * Total deterministic session score minus miss penalties (floored at 0).
 */
export function computeTotalScore(
  reactionTimesMs: number[],
  misses: number
): number {
  const hitSum = reactionTimesMs.reduce(
    (sum, rt) => sum + computeHitPoints(rt),
    0
  );
  const penalty = Math.max(0, misses) * MISS_PENALTY_POINTS;
  return Math.max(0, hitSum - penalty);
}

export function computeReactionStats(reactionTimesMs: number[]): {
  avgReactionMs: number;
  bestReactionMs: number | null;
} {
  if (reactionTimesMs.length === 0) {
    return { avgReactionMs: 0, bestReactionMs: null };
  }
  const sum = reactionTimesMs.reduce((acc, v) => acc + v, 0);
  const best = Math.min(...reactionTimesMs);
  return {
    avgReactionMs: Math.round(sum / reactionTimesMs.length),
    bestReactionMs: Math.round(best),
  };
}

/**
 * Computes a randomized target center strictly bounded inside the play area
 * so the full target circle (radius = TARGET_DIAMETER_PX / 2) never clips an edge.
 */
export function computeBoundedTargetPoint(
  width: number,
  height: number,
  previous?: ReflexPoint | null
): ReflexPoint {
  const minX = ARENA_EDGE_PADDING_PX;
  const maxX = Math.max(minX, width - ARENA_EDGE_PADDING_PX);
  const minY = ARENA_EDGE_PADDING_PX;
  const maxY = Math.max(minY, height - ARENA_EDGE_PADDING_PX);

  const rangeX = Math.max(0, maxX - minX);
  const rangeY = Math.max(0, maxY - minY);

  let candidate: ReflexPoint = {
    x: minX + Math.random() * rangeX,
    y: minY + Math.random() * rangeY,
  };

  if (previous && (rangeX >= 80 || rangeY >= 80)) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const next: ReflexPoint = {
        x: minX + Math.random() * rangeX,
        y: minY + Math.random() * rangeY,
      };
      const dist = Math.hypot(next.x - previous.x, next.y - previous.y);
      candidate = next;
      if (dist >= 68) break;
    }
  }

  return {
    x: Math.round(candidate.x),
    y: Math.round(candidate.y),
  };
}

export function buildReflexSessionResult(params: {
  durationSec: ReflexDurationSec;
  spawned: number;
  hits: number;
  misses: number;
  reactionTimesMs: number[];
  completedAt?: string;
}): ReflexSessionResult {
  const { avgReactionMs, bestReactionMs } = computeReactionStats(
    params.reactionTimesMs
  );
  const accuracy = computeReflexAccuracy(params.hits, params.misses);
  const score = computeTotalScore(params.reactionTimesMs, params.misses);

  return {
    id: `reflex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    completedAt: params.completedAt ?? new Date().toISOString(),
    durationSec: params.durationSec,
    spawned: Math.max(params.hits, params.spawned),
    hits: params.hits,
    misses: params.misses,
    accuracy,
    avgReactionMs,
    bestReactionMs,
    score,
  };
}

export function formatTimerDisplay(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
