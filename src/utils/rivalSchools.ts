import type {
  DuelStatistics,
  OpponentConfig,
  PlayerProfile,
  RivalryProgress,
} from '../types/game';
import { isRivalSchoolOpponentId, RIVAL_SCHOOL_OPPONENT_ID, RIVAL_SCHOOL_REMATCH_OPPONENTS } from '../data/rivalSchools';

export type RivalSchoolChallengeState = 'available' | 'awaiting_retry' | 'completed';

export interface ResolvedRivalryProgress {
  stage: 'first_challenge' | 'completed';
  attempts: number;
  wins: number;
  losses: number;
  completed: boolean;
  lastOutcome?: 'win' | 'loss';
}

export interface ResolvedRivalSchoolRematchProgress {
  unlocked: boolean;
  stage: number;
  attempts: number;
  wins: number;
  losses: number;
  completed: boolean;
  lastOutcome?: 'win' | 'loss';
  nextOpponent: OpponentConfig | null;
}


export interface RivalDuelExclusions {
  exhibition?: boolean;
  grudge?: boolean;
}

function safeCount(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

/**
 * Read the optional save record defensively. A malformed or partial record is
 * never interpreted as a victory; only an explicit, internally consistent
 * completed record is accepted.
 */
export function resolveRivalryProgress(
  profile: PlayerProfile | null | undefined
): ResolvedRivalryProgress {
  const stored = profile?.story?.rivalry as unknown;
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
    return {
      stage: 'first_challenge',
      attempts: 0,
      wins: 0,
      losses: 0,
      completed: false,
    };
  }

  const raw = stored as Record<string, unknown>;
  const wins = safeCount(raw.wins);
  const losses = safeCount(raw.losses);
  const attempts = Math.max(safeCount(raw.attempts), wins + losses);
  const lastOutcome = raw.lastOutcome === 'win' || raw.lastOutcome === 'loss'
    ? raw.lastOutcome
    : undefined;
  const completed =
    raw.completed === true &&
    raw.stage === 'completed' &&
    wins > 0 &&
    lastOutcome === 'win';

  return {
    stage: completed ? 'completed' : 'first_challenge',
    attempts,
    wins,
    losses,
    completed,
    lastOutcome,
  };
}

/** Read the three-step post-victory circuit without changing the Chapter 2 gate. */
export function resolveRivalSchoolRematchProgress(
  profile: PlayerProfile | null | undefined
): ResolvedRivalSchoolRematchProgress {
  const initial = resolveRivalryProgress(profile);
  if (!initial.completed) {
    return { unlocked: false, stage: 0, attempts: 0, wins: 0, losses: 0, completed: false, nextOpponent: null };
  }
  const raw = (profile?.story?.rivalry ?? {}) as Record<string, unknown>;
  const wins = safeCount(raw.rematchWins);
  const losses = safeCount(raw.rematchLosses);
  const attempts = Math.max(safeCount(raw.rematchAttempts), wins + losses);
  const lastOutcome = raw.lastRematchOutcome === 'win' || raw.lastRematchOutcome === 'loss'
    ? raw.lastRematchOutcome
    : undefined;
  const completed = raw.rematchCompleted === true
    && raw.rematchStage === 3
    && wins >= 3
    && lastOutcome === 'win';
  const stage = completed ? 3 : Math.min(2, wins);
  return {
    unlocked: true,
    stage,
    attempts,
    wins,
    losses,
    completed,
    lastOutcome,
    nextOpponent: completed ? null : (RIVAL_SCHOOL_REMATCH_OPPONENTS[stage] ?? null),
  };
}

export function rivalSchoolChallengeState(
  profile: PlayerProfile | null | undefined
): RivalSchoolChallengeState {
  const progress = resolveRivalryProgress(profile);
  if (progress.completed) return 'completed';
  return progress.attempts > 0 ? 'awaiting_retry' : 'available';
}

export function isRivalSchoolChallengeWon(
  profile: PlayerProfile | null | undefined
): boolean {
  return resolveRivalryProgress(profile).completed;
}

export function isRivalSchoolOpponent(
  opponent: OpponentConfig | null | undefined
): boolean {
  return !!opponent &&
    isRivalSchoolOpponentId(opponent.id) &&
    opponent.isBoss !== true &&
    opponent.featureBout !== true &&
    opponent.bountyBout !== true &&
    opponent.grudge === undefined;
}

function validStats(stats: DuelStatistics | null | undefined): stats is DuelStatistics {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return false;
  const required: (keyof DuelStatistics)[] = [
    'damageDealt',
    'damageTaken',
    'durationSeconds',
    'goldEarned',
    'fameEarned',
    'xpEarned',
  ];
  return required.every((key) => {
    const value = stats[key];
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
  });
}

/** A confirmed withdrawal is a genuine loss; technical exits never call this seam. */
export function isValidRivalDuelOutcome(
  opponent: OpponentConfig | null | undefined,
  didWin: boolean,
  rewardSettlementAccepted: boolean,
  stats: DuelStatistics | null | undefined,
  exclusions: RivalDuelExclusions = {}
): boolean {
  if (!isRivalSchoolOpponent(opponent)) return false;
  if (exclusions.exhibition || exclusions.grudge) return false;
  if (typeof didWin !== 'boolean' || !validStats(stats)) return false;
  if (stats.outcome !== undefined && stats.outcome !== 'withdrawn') return false;
  if (didWin && (stats.outcome === 'withdrawn' || !rewardSettlementAccepted)) return false;
  return true;
}

/**
 * Record one genuine result in the same profile transaction as the duel.
 * Losses (including a confirmed withdrawal) remain retryable. A completed
 * challenge is identity-stable, so duplicate result delivery cannot pay twice.
 */
export function settleRivalSchoolBout(
  profile: PlayerProfile,
  opponent: OpponentConfig | null | undefined,
  didWin: boolean,
  rewardSettlementAccepted: boolean,
  stats: DuelStatistics | null | undefined,
  exclusions: RivalDuelExclusions = {}
): PlayerProfile {
  if (!isValidRivalDuelOutcome(opponent, didWin, rewardSettlementAccepted, stats, exclusions) || !opponent) {
    return profile;
  }

  const rematchIndex = RIVAL_SCHOOL_REMATCH_OPPONENTS.findIndex((row) => row.id === opponent.id);
  if (rematchIndex >= 0) {
    const current = resolveRivalSchoolRematchProgress(profile);
    if (!current.unlocked || current.completed || current.nextOpponent?.id !== opponent.id) return profile;
    const attempts = current.attempts + 1;
    const wins = current.wins + (didWin ? 1 : 0);
    const losses = current.losses + (didWin ? 0 : 1);
    const stage = didWin ? Math.min(3, current.stage + 1) : current.stage;
    const completed = didWin && stage === 3;
    const next: RivalryProgress = {
      ...(profile.story?.rivalry ?? {}),
      rematchAttempts: attempts,
      rematchWins: wins,
      rematchLosses: losses,
      rematchStage: stage,
      rematchCompleted: completed,
      lastRematchOutcome: didWin ? 'win' : 'loss',
    };
    return {
      ...profile,
      story: {
        ...(profile.story ?? {}),
        rivalry: next,
      },
    };
  }

  if (opponent.id !== RIVAL_SCHOOL_OPPONENT_ID) return profile;
  const current = resolveRivalryProgress(profile);
  if (current.completed) return profile;

  const attempts = current.attempts + 1;
  const wins = current.wins + (didWin ? 1 : 0);
  const losses = current.losses + (didWin ? 0 : 1);
  const next: RivalryProgress = {
    stage: didWin ? 'completed' : 'first_challenge',
    attempts,
    wins,
    losses,
    completed: didWin,
    lastOutcome: didWin ? 'win' : 'loss',
    rematchStage: 0,
    rematchAttempts: 0,
    rematchWins: 0,
    rematchLosses: 0,
    rematchCompleted: false,
  };

  return {
    ...profile,
    story: {
      ...(profile.story ?? {}),
      rivalry: next,
    },
  };
}
