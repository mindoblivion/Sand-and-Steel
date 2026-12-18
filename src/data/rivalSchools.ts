import type { OpponentConfig } from '../types/game';
import type { BeatLine } from '../utils/storyBeats';

/**
 * Rival Schools — first vertical slice.
 * The public identity is deliberately a configurable placeholder until the
 * rival's final name, school and visual identity are approved.
 */
export const RIVAL_SCHOOL_CONFIG = {
  schoolName: 'Rival Ludus',
  challengeTitle: 'Rival Schools Challenge',
  opponentId: 'rival_school_champion',
} as const;

export const RIVAL_SCHOOL_OPPONENT_ID = RIVAL_SCHOOL_CONFIG.opponentId;

export const RIVAL_SCHOOL_BRIEFING: readonly BeatLine[] = [
  {
    speaker: 'Herald',
    line: 'A champion from a rival ludus has called for your school. This is no ladder rung and no staged exhibition. Win, and your name will be carried beyond these walls; fall, and you may return to answer the challenge.',
  },
];

export const RIVAL_SCHOOL_OPPONENT: OpponentConfig = {
  id: RIVAL_SCHOOL_OPPONENT_ID,
  name: 'The Rival Champion',
  title: 'Champion of the Rival Ludus',
  tier: 1,
  fightIndex: 0,
  difficulty: 'veteran',
  weaponType: 'sword_shield',
  personality: 'Tricky',
  recommendedLevel: 3,
  stats: {
    strength: 13,
    agility: 12,
    staminaMax: 108,
    staminaRegen: 16,
    defense: 5,
    healthMax: 138,
  },
  skinColor: '#a56f55',
  hairColor: '#292524',
  tunicColor: '#4c1d24',
  armorColor: '#9a7b4f',
  aggression: 0.56,
  blockChance: 0.4,
  dodgeChance: 0.24,
  rewardGold: 70,
  rewardFame: 20,
  rewardXp: 90,
  clothingStyle: 'gladiator_sash',
};

/** Three increasingly dangerous rematch contenders; each is offered only after the previous is defeated. */
export const RIVAL_SCHOOL_REMATCH_OPPONENTS: readonly OpponentConfig[] = [
  {
    ...RIVAL_SCHOOL_OPPONENT,
    id: 'rival_school_rematch_1',
    name: 'The Rival Veteran',
    title: 'Second Blade of the Rival Ludus',
    tier: 2,
    fightIndex: 1,
    weaponType: 'spear',
    recommendedLevel: 5,
    stats: { strength: 15, agility: 14, staminaMax: 124, staminaRegen: 17, defense: 6, healthMax: 160 },
    aggression: 0.61,
    blockChance: 0.43,
    dodgeChance: 0.27,
    rewardGold: 105,
    rewardFame: 32,
    rewardXp: 125,
  },
  {
    ...RIVAL_SCHOOL_OPPONENT,
    id: 'rival_school_rematch_2',
    name: 'The Rival Doctore',
    title: 'Weapons Master of the Rival Ludus',
    tier: 3,
    fightIndex: 2,
    weaponType: 'dual_blades',
    recommendedLevel: 8,
    stats: { strength: 18, agility: 16, staminaMax: 144, staminaRegen: 18, defense: 7, healthMax: 184 },
    aggression: 0.67,
    blockChance: 0.47,
    dodgeChance: 0.31,
    rewardGold: 155,
    rewardFame: 48,
    rewardXp: 175,
  },
  {
    ...RIVAL_SCHOOL_OPPONENT,
    id: 'rival_school_rematch_3',
    name: 'The Rival Primus',
    title: 'First Sword of the Rival Ludus',
    tier: 4,
    fightIndex: 3,
    weaponType: 'mace',
    recommendedLevel: 11,
    stats: { strength: 21, agility: 18, staminaMax: 166, staminaRegen: 19, defense: 8, healthMax: 212 },
    aggression: 0.73,
    blockChance: 0.52,
    dodgeChance: 0.34,
    rewardGold: 235,
    rewardFame: 72,
    rewardXp: 245,
  },
];

export function isRivalSchoolOpponentId(id: string): boolean {
  return id === RIVAL_SCHOOL_OPPONENT_ID || RIVAL_SCHOOL_REMATCH_OPPONENTS.some((opponent) => opponent.id === id);
}

