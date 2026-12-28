/**
 * Pure, deterministic combat math & rule helpers for ASTRA.
 * Used both at runtime inside the browser canvas engine and verified with node:test.
 */

export interface DamageInput {
  baseDamage: number;
  comboHits: number;
  isCounterHit: boolean;
  isBlocked: boolean;
  isParry: boolean;
  isSpecial: boolean;
  isGuardBreakPunish: boolean;
  isRageActive?: boolean;
  isOneHitMode?: boolean;
  attackerDmgMult?: number;
}

export interface DamageResult {
  damage: number;
  scalingMultiplier: number;
  hitstopBonus: number;
  meterAttacker: number;
  meterDefender: number;
  guardDamage: number;
}

export type ComboGrade = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';
export type GameMode = 'versus' | 'arcade' | 'survival' | 'training' | 'tag' | 'tournament' | 'trials';
export type SkinId = 'classic' | 'eclipse' | 'frost' | 'sovereign' | 'frost_reaper' | 'arctic_phantom' | 'glacier_titan' | 'cryo_viper' | 'cryo_overlord';
export type DummyMode = 'stand' | 'guard' | 'counter' | 'jump';
export type FinishType = 'KO' | 'PERFECT' | 'WALL_BREAK' | 'OVERDRIVE' | 'BRUTAL';

export type WeaponAuraId = 'none' | 'crimson_flame' | 'voltaic_arc' | 'frost_nova' | 'void_rift' | 'solar_gold';
export type KoVfxId = 'classic' | 'meteor_shatter' | 'lightning_pillar' | 'frost_burst' | 'abyssal_implosion';

export interface MatchModifiers {
  turbo: boolean;
  lowGravity: boolean;
  oneHit: boolean;
  hazardsEnabled: boolean;
}

export interface ArenaDef {
  id: 'pit' | 'foundry' | 'dock' | 'rooftop' | 'caldera' | 'citadel' | 'frostfall';
  name: string;
  subtitle: string;
  accentHex: string;
  lightRgbA: string;
  lightRgbB: string;
  floorHex: string;
  signText: string;
}

export interface HazardConfig {
  arenaId: ArenaDef['id'];
  name: string;
  color: string;
  telegraphFrames: number;
  activeFrames: number;
  cooldownFrames: number;
  width: number;
  damage: number;
}

export interface SkinPaletteDef {
  id: SkinId;
  label: string;
  swatch: string;
  mode: 'base' | 'replace' | 'mix';
  primaryHex?: string;
  accentHex?: string;
}

export interface ArcadeStageDef {
  stage: number;
  arenaId: ArenaDef['id'];
  fighterIdx: number;
  title: string;
  opponentName: string;
  skinId: SkinId;
  difficulty: 'normal' | 'hard' | 'psycho';
  hpMult: number;
  dmgMult: number;
  isBoss: boolean;
}

export interface TrophyDef {
  id: string;
  name: string;
  desc: string;
  rewardCoins: number;
  target: number;
  metric: keyof CareerTotals;
}

export interface CareerTotals {
  wins: number;
  losses: number;
  kos: number;
  perfectRounds: number;
  parries: number;
  guardBreaks: number;
  wallBreaks: number;
  overdriveWins: number;
  arcadeClears: number;
  survivalBestWave: number;
  highestCombo: number;
  bestStreak: number;
  modifierWins: number;
  tagWins: number;
  tournamentWins: number;
  trialsCleared: number;
}

export interface MatchLogEntry {
  id: string;
  mode: GameMode;
  arenaName: string;
  p1Fighter: string;
  p2Fighter: string;
  score: string;
  maxCombo: number;
  won: boolean;
  finishType: FinishType;
  timestamp: number;
}

export interface FighterCareerRecord {
  uses: number;
  wins: number;
  maxCombo: number;
}

export interface CareerProfile {
  totals: CareerTotals;
  trophies: Record<string, number>;
  matchHistory: MatchLogEntry[];
  fighterStats: Record<string, FighterCareerRecord>;
}

export const ARENAS: readonly ArenaDef[] = [
  {
    id: 'pit',
    name: 'No Mercy Pit',
    subtitle: 'Underground Crimson Cage',
    accentHex: '#ef4444',
    lightRgbA: '220, 38, 38',
    lightRgbB: '245, 158, 11',
    floorHex: '#15151b',
    signText: 'NO MERCY PIT'
  },
  {
    id: 'foundry',
    name: 'Iron Foundry',
    subtitle: 'Molten Slag Furnace',
    accentHex: '#f59e0b',
    lightRgbA: '249, 115, 22',
    lightRgbB: '250, 204, 21',
    floorHex: '#181210',
    signText: 'SECTOR 09 SMELTER'
  },
  {
    id: 'dock',
    name: 'Frostbite Dock',
    subtitle: 'Sub-Zero Steel Pier',
    accentHex: '#38bdf8',
    lightRgbA: '14, 165, 233',
    lightRgbB: '186, 230, 253',
    floorHex: '#101620',
    signText: 'PIER 44 · SUB-ZERO'
  },
  {
    id: 'rooftop',
    name: 'Deadfall Roof',
    subtitle: 'Midnight Storm Skyline',
    accentHex: '#a855f7',
    lightRgbA: '168, 85, 247',
    lightRgbB: '244, 63, 94',
    floorHex: '#12101a',
    signText: 'DEADFALL TOWER'
  },
  {
    id: 'caldera',
    name: 'Caldera Altar',
    subtitle: 'Active Volcanic Shrine',
    accentHex: '#f97316',
    lightRgbA: '234, 88, 12',
    lightRgbB: '251, 146, 60',
    floorHex: '#190f0c',
    signText: 'CALDERA ALTAR'
  },
  {
    id: 'citadel',
    name: 'Sky Citadel',
    subtitle: 'Tempest Mountain Shrine',
    accentHex: '#38bdf8',
    lightRgbA: '56, 189, 248',
    lightRgbB: '244, 63, 94',
    floorHex: '#0f1622',
    signText: 'SKY CITADEL'
  },
  {
    id: 'frostfall',
    name: 'Frostfall',
    subtitle: 'The Abandoned Facility',
    accentHex: '#22d3ee',
    lightRgbA: '34, 211, 238',
    lightRgbB: '148, 163, 184',
    floorHex: '#0b1018',
    signText: 'FROSTFALL · SECTOR 00'
  }
];

export const HAZARD_CONFIGS: Record<ArenaDef['id'], HazardConfig> = {
  pit: {
    arenaId: 'pit',
    name: 'SHOCK GRID',
    color: '#ef4444',
    telegraphFrames: 68,
    activeFrames: 26,
    cooldownFrames: 540,
    width: 170,
    damage: 90
  },
  foundry: {
    arenaId: 'foundry',
    name: 'SLAG GEYSER',
    color: '#f97316',
    telegraphFrames: 72,
    activeFrames: 30,
    cooldownFrames: 520,
    width: 150,
    damage: 110
  },
  dock: {
    arenaId: 'dock',
    name: 'CRYO SURGE',
    color: '#38bdf8',
    telegraphFrames: 64,
    activeFrames: 42,
    cooldownFrames: 560,
    width: 210,
    damage: 75
  },
  rooftop: {
    arenaId: 'rooftop',
    name: 'STORM BOLT',
    color: '#c084fc',
    telegraphFrames: 60,
    activeFrames: 20,
    cooldownFrames: 480,
    width: 120,
    damage: 120
  },
  caldera: {
    arenaId: 'caldera',
    name: 'LAVA ERUPTION',
    color: '#fb923c',
    telegraphFrames: 62,
    activeFrames: 32,
    cooldownFrames: 470,
    width: 165,
    damage: 125
  },
  citadel: {
    arenaId: 'citadel',
    name: 'TEMPEST STRIKE',
    color: '#7dd3fc',
    telegraphFrames: 56,
    activeFrames: 22,
    cooldownFrames: 460,
    width: 135,
    damage: 115
  },
  frostfall: {
    arenaId: 'frostfall',
    name: 'CRYO BREACH',
    color: '#22d3ee',
    telegraphFrames: 64,
    activeFrames: 34,
    cooldownFrames: 510,
    width: 175,
    damage: 85
  }
};

export const SKIN_PALETTES: readonly SkinPaletteDef[] = [
  { id: 'classic', label: 'Classic', swatch: '#dc2626', mode: 'base' },
  { id: 'eclipse', label: 'Eclipse', swatch: '#7c3aed', mode: 'replace', primaryHex: '#6d28d9', accentHex: '#f43f5e' },
  { id: 'frost', label: 'Frost', swatch: '#0ea5e9', mode: 'replace', primaryHex: '#0284c7', accentHex: '#bae6fd' },
  { id: 'sovereign', label: 'Sovereign', swatch: '#eab308', mode: 'replace', primaryHex: '#d97706', accentHex: '#fef08a' },
  { id: 'frost_reaper', label: 'Frost Reaper', swatch: '#22d3ee', mode: 'replace', primaryHex: '#0f172a', accentHex: '#22d3ee' },
  { id: 'arctic_phantom', label: 'Arctic Phantom', swatch: '#cbd5e1', mode: 'replace', primaryHex: '#334155', accentHex: '#7dd3fc' },
  { id: 'glacier_titan', label: 'Glacier Titan', swatch: '#94a3b8', mode: 'replace', primaryHex: '#475569', accentHex: '#e0f2fe' },
  { id: 'cryo_viper', label: 'Cryo Viper', swatch: '#06b6d4', mode: 'replace', primaryHex: '#0e1726', accentHex: '#38bdf8' },
  { id: 'cryo_overlord', label: 'Cryo Overlord', swatch: '#67e8f9', mode: 'replace', primaryHex: '#08101c', accentHex: '#67e8f9' }
];

export const ARCADE_LADDER: readonly ArcadeStageDef[] = [
  { stage: 1, arenaId: 'pit', fighterIdx: 0, title: 'Opening Bout', opponentName: 'RAZOR', skinId: 'classic', difficulty: 'normal', hpMult: 0.9, dmgMult: 0.9, isBoss: false },
  { stage: 2, arenaId: 'dock', fighterIdx: 2, title: 'Pier Ambush', opponentName: 'VIPER', skinId: 'frost', difficulty: 'normal', hpMult: 1.0, dmgMult: 0.95, isBoss: false },
  { stage: 3, arenaId: 'foundry', fighterIdx: 1, title: 'Smelter Clash', opponentName: 'BUTCHER', skinId: 'eclipse', difficulty: 'hard', hpMult: 1.05, dmgMult: 1.0, isBoss: false },
  { stage: 4, arenaId: 'citadel', fighterIdx: 4, title: 'Storm Sanctuary', opponentName: 'SPECTRE', skinId: 'frost', difficulty: 'hard', hpMult: 1.1, dmgMult: 1.05, isBoss: false },
  { stage: 5, arenaId: 'caldera', fighterIdx: 5, title: 'Semifinal', opponentName: 'TITAN', skinId: 'sovereign', difficulty: 'psycho', hpMult: 1.15, dmgMult: 1.08, isBoss: false },
  { stage: 6, arenaId: 'rooftop', fighterIdx: 3, title: 'Final Boss', opponentName: 'OVERLORD', skinId: 'sovereign', difficulty: 'psycho', hpMult: 1.38, dmgMult: 1.16, isBoss: true }
];

export const TROPHIES: readonly TrophyDef[] = [
  { id: 'first_blood', name: 'First Blood', desc: 'Win your first match against AI.', rewardCoins: 50, target: 1, metric: 'wins' },
  { id: 'veteran_brawler', name: 'Pit Veteran', desc: 'Claim 10 total victories.', rewardCoins: 150, target: 10, metric: 'wins' },
  { id: 'parry_master', name: 'Iron Reflex', desc: 'Land 5 Perfect Parries.', rewardCoins: 120, target: 5, metric: 'parries' },
  { id: 'guard_crusher', name: 'Guard Crusher', desc: 'Trigger 5 Guard Breaks.', rewardCoins: 120, target: 5, metric: 'guardBreaks' },
  { id: 'wall_breaker', name: 'Cage Breaker', desc: 'Shatter the corner wall 3 times.', rewardCoins: 140, target: 3, metric: 'wallBreaks' },
  { id: 'overdrive_win', name: 'Last Stand', desc: 'Win a match with an Overdrive finish.', rewardCoins: 150, target: 1, metric: 'overdriveWins' },
  { id: 'perfect_round', name: 'Untouchable', desc: 'Win 3 Perfect Rounds.', rewardCoins: 160, target: 3, metric: 'perfectRounds' },
  { id: 'combo_a', name: 'Combo Artist', desc: 'Land a 5+ hit combo.', rewardCoins: 90, target: 5, metric: 'highestCombo' },
  { id: 'combo_sss', name: 'SSS Execution', desc: 'Land a 10+ hit combo.', rewardCoins: 240, target: 10, metric: 'highestCombo' },
  { id: 'arcade_clear', name: 'Boss Slayer', desc: 'Clear the 6-stage Arcade Ladder.', rewardCoins: 300, target: 1, metric: 'arcadeClears' },
  { id: 'survival_5', name: 'Endurance', desc: 'Reach Wave 5 in Survival Gauntlet.', rewardCoins: 180, target: 5, metric: 'survivalBestWave' },
  { id: 'modifier_win', name: 'Chaos Champion', desc: 'Win a match with a modifier enabled.', rewardCoins: 100, target: 1, metric: 'modifierWins' },
  { id: 'tag_commander', name: 'Squad Captain', desc: 'Win a 3v3 Tag-Team battle.', rewardCoins: 140, target: 1, metric: 'tagWins' },
  { id: 'tournament_champ', name: 'Cup Champion', desc: 'Win an 8-fighter Tournament Cup.', rewardCoins: 320, target: 1, metric: 'tournamentWins' },
  { id: 'trial_master', name: 'Dojo Graduate', desc: 'Clear 4 Combo Trials.', rewardCoins: 200, target: 4, metric: 'trialsCleared' }
];

export const MAX_GUARD = 100;
export const PARRY_WINDOW_FRAMES = 9;
export const GUARD_REGEN_PER_FRAME = 0.14;
export const THROW_RANGE = 96;
export const THROW_DAMAGE = 135;
export const RAGE_THRESHOLD_RATIO = 0.28;
export const RAGE_DAMAGE_MULT = 1.18;
export const RAGE_METER_MULT = 1.35;
export const WALL_MAX_HEALTH = 260;
export const WALL_BREAK_BONUS_DAMAGE = 140;
export const MAX_MATCH_HISTORY = 20;

export function getDefaultModifiers(): MatchModifiers {
  return { turbo: false, lowGravity: false, oneHit: false, hazardsEnabled: true };
}

export function hasActiveModifier(mods: MatchModifiers): boolean {
  return Boolean(mods.turbo || mods.lowGravity || mods.oneHit);
}

export function getPhysicsMultipliers(mods: MatchModifiers): {
  gravityMult: number;
  speedMult: number;
  isOneHit: boolean;
} {
  return {
    gravityMult: mods.lowGravity ? 0.58 : 1,
    speedMult: mods.turbo ? 1.32 : 1,
    isOneHit: mods.oneHit
  };
}

export function isRageActive(hp: number, maxHp: number): boolean {
  return maxHp > 0 && hp > 0 && hp / maxHp <= RAGE_THRESHOLD_RATIO;
}

export function resolveSkinPalette(baseColor: string, baseAccent: string, skinId: SkinId): {
  color: string;
  accent: string;
  label: string;
} {
  const def = SKIN_PALETTES.find((s) => s.id === skinId) || SKIN_PALETTES[0];
  if (def.mode === 'base' || !def.primaryHex || !def.accentHex) {
    return { color: baseColor, accent: baseAccent, label: def.label };
  }
  return { color: def.primaryHex, accent: def.accentHex, label: def.label };
}

export function evaluateWallBreak(opts: {
  currentWallHealth: number;
  impactDamage: number;
  atCorner: boolean;
  isHeavyOrSpecial: boolean;
  alreadyBrokenThisRound: boolean;
}): { nextWallHealth: number; triggered: boolean; bonusDamage: number } {
  if (!opts.atCorner || !opts.isHeavyOrSpecial || opts.alreadyBrokenThisRound) {
    return { nextWallHealth: opts.currentWallHealth, triggered: false, bonusDamage: 0 };
  }
  const nextWallHealth = Math.max(0, opts.currentWallHealth - Math.max(40, opts.impactDamage));
  const triggered = nextWallHealth <= 0 && opts.currentWallHealth > 0;
  return {
    nextWallHealth,
    triggered,
    bonusDamage: triggered ? WALL_BREAK_BONUS_DAMAGE : 0
  };
}

export function getSurvivalWaveConfig(wave: number): {
  arenaId: ArenaDef['id'];
  difficulty: 'normal' | 'hard' | 'psycho';
  hpMult: number;
  dmgMult: number;
  skinId: SkinId;
} {
  const safeWave = Math.max(1, Math.floor(wave));
  const arenas: ArenaDef['id'][] = ['pit', 'foundry', 'dock', 'caldera', 'citadel', 'rooftop'];
  const skins: SkinId[] = ['classic', 'eclipse', 'frost', 'sovereign'];
  const difficulty: 'normal' | 'hard' | 'psycho' =
    safeWave <= 2 ? 'normal' : safeWave <= 5 ? 'hard' : 'psycho';
  return {
    arenaId: arenas[(safeWave - 1) % arenas.length],
    difficulty,
    hpMult: Math.min(1.5, Math.round((0.82 + (safeWave - 1) * 0.09) * 100) / 100),
    dmgMult: Math.min(1.28, Math.round((0.85 + (safeWave - 1) * 0.05) * 100) / 100),
    skinId: skins[(safeWave - 1) % skins.length]
  };
}

export function getSurvivalHealAmount(maxHp: number, waveCleared: number): number {
  const ratio = Math.max(0.14, 0.28 - (Math.max(1, waveCleared) - 1) * 0.015);
  return Math.round(maxHp * ratio);
}

/**
 * Classic fighting-game combo scaling so long strings feel rewarding without 100-0 cheese.
 * 1st hit: 1.00, 2nd: 0.92, 3rd: 0.84 ... floor 0.35 (specials never dip below 0.50).
 */
export function getComboScaling(comboHits: number, isSpecial: boolean): number {
  const step = Math.max(0, comboHits - 1);
  const raw = 1 - step * 0.08;
  const floor = isSpecial ? 0.5 : 0.35;
  return Math.max(floor, Math.round(raw * 100) / 100);
}

/**
 * Computes final damage, guard depletion, hitstop bonus, and meter gain for any strike.
 */
export function calculateStrikeDamage(input: DamageInput): DamageResult {
  if (input.isParry) {
    return {
      damage: 0,
      scalingMultiplier: 0,
      hitstopBonus: 5,
      meterAttacker: 2,
      meterDefender: 22,
      guardDamage: 0
    };
  }

  const scalingMultiplier = input.isBlocked
    ? 1
    : getComboScaling(input.comboHits, input.isSpecial);

  const rageMult = input.isRageActive ? RAGE_DAMAGE_MULT : 1;
  const extMult = input.attackerDmgMult ?? 1;

  if (input.isBlocked) {
    const chipRatio = input.isSpecial ? 0.28 : 0.16;
    const damage = Math.max(1, Math.round(input.baseDamage * chipRatio * rageMult * extMult));
    const guardDamage = input.isSpecial
      ? 28
      : Math.min(34, Math.max(10, Math.round(input.baseDamage * 0.22)));
    return {
      damage,
      scalingMultiplier: chipRatio,
      hitstopBonus: 0,
      meterAttacker: Math.round(damage * 0.16 * (input.isRageActive ? RAGE_METER_MULT : 1) * 100) / 100,
      meterDefender: Math.round(damage * 0.2 * 100) / 100,
      guardDamage
    };
  }

  if (input.isOneHitMode) {
    return {
      damage: 9999,
      scalingMultiplier: 1,
      hitstopBonus: 6,
      meterAttacker: 100,
      meterDefender: 0,
      guardDamage: 0
    };
  }

  const counterMult = input.isCounterHit ? 1.2 : 1;
  const breakMult = input.isGuardBreakPunish ? 1.25 : 1;
  const damage = Math.max(
    1,
    Math.round(input.baseDamage * scalingMultiplier * counterMult * breakMult * rageMult * extMult)
  );

  return {
    damage,
    scalingMultiplier: Math.round(scalingMultiplier * counterMult * breakMult * rageMult * extMult * 100) / 100,
    hitstopBonus: (input.isCounterHit ? 4 : input.isGuardBreakPunish ? 3 : 0) + (input.isRageActive ? 2 : 0),
    meterAttacker: Math.round(damage * (input.isCounterHit ? 0.22 : 0.17) * (input.isRageActive ? RAGE_METER_MULT : 1) * 100) / 100,
    meterDefender: Math.round(damage * 0.21 * 100) / 100,
    guardDamage: 0
  };
}

export function isPerfectParry(guardFramesHeld: number, isGrounded: boolean): boolean {
  return isGrounded && guardFramesHeld > 0 && guardFramesHeld <= PARRY_WINDOW_FRAMES;
}

export function applyGuardDamage(currentGuard: number, amount: number): {
  nextGuard: number;
  broken: boolean;
} {
  const nextGuard = Math.max(0, currentGuard - amount);
  return { nextGuard, broken: nextGuard <= 0 && currentGuard > 0 };
}

export function getComboGrade(hits: number): ComboGrade {
  if (hits >= 12) return 'SSS';
  if (hits >= 9) return 'SS';
  if (hits >= 7) return 'S';
  if (hits >= 5) return 'A';
  if (hits >= 4) return 'B';
  if (hits >= 3) return 'C';
  return 'D';
}

export function classifyFinishType(opts: {
  winnerHp: number;
  winnerMaxHp: number;
  isWallBreakKill: boolean;
  isOverdriveKill: boolean;
  isBrutalSpecialOrHeavy: boolean;
}): FinishType {
  if (opts.winnerHp >= opts.winnerMaxHp) return 'PERFECT';
  if (opts.isWallBreakKill) return 'WALL_BREAK';
  if (opts.isOverdriveKill) return 'OVERDRIVE';
  if (opts.isBrutalSpecialOrHeavy && opts.winnerHp > opts.winnerMaxHp * 0.55) return 'BRUTAL';
  return 'KO';
}

export function formatFrameAdvantage(advantage: number): string {
  if (advantage > 0) return `+${advantage}`;
  return String(advantage);
}

export function createDefaultCareer(): CareerProfile {
  return {
    totals: {
      wins: 0,
      losses: 0,
      kos: 0,
      perfectRounds: 0,
      parries: 0,
      guardBreaks: 0,
      wallBreaks: 0,
      overdriveWins: 0,
      arcadeClears: 0,
      survivalBestWave: 0,
      highestCombo: 0,
      bestStreak: 0,
      modifierWins: 0,
      tagWins: 0,
      tournamentWins: 0,
      trialsCleared: 0
    },
    trophies: {},
    matchHistory: [],
    fighterStats: {}
  };
}

export function getWinRate(totals: CareerTotals): number {
  const total = totals.wins + totals.losses;
  if (total <= 0) return 0;
  return Math.round((totals.wins / total) * 100);
}

export function evaluateNewTrophies(career: CareerProfile): TrophyDef[] {
  const unlocked: TrophyDef[] = [];
  for (const t of TROPHIES) {
    if (career.trophies[t.id]) continue;
    const val = career.totals[t.metric] ?? 0;
    if (val >= t.target) {
      unlocked.push(t);
    }
  }
  return unlocked;
}

export function recordMatchToCareer(
  career: CareerProfile,
  entry: Omit<MatchLogEntry, 'id' | 'timestamp'>,
  extras: {
    kos?: number;
    perfectRounds?: number;
    parries?: number;
    guardBreaks?: number;
    wallBreaks?: number;
    overdriveWin?: boolean;
    arcadeClear?: boolean;
    survivalWave?: number;
    winStreak?: number;
    usedModifier?: boolean;
    tagWin?: boolean;
    tournamentWin?: boolean;
    trialsCleared?: number;
    nowTs?: number;
  } = {}
): { nextCareer: CareerProfile; newTrophies: TrophyDef[] } {
  const next: CareerProfile = {
    totals: {
      ...career.totals,
      tagWins: career.totals.tagWins ?? 0,
      tournamentWins: career.totals.tournamentWins ?? 0,
      trialsCleared: career.totals.trialsCleared ?? 0
    },
    trophies: { ...career.trophies },
    matchHistory: [...career.matchHistory],
    fighterStats: { ...career.fighterStats }
  };
  const nowTs = extras.nowTs ?? Date.now();
  if (entry.mode !== 'training' && entry.mode !== 'trials') {
    if (entry.won) next.totals.wins += 1;
    else next.totals.losses += 1;
    next.totals.kos += extras.kos ?? (entry.won ? 1 : 0);
    next.totals.perfectRounds += extras.perfectRounds ?? 0;
    next.totals.parries += extras.parries ?? 0;
    next.totals.guardBreaks += extras.guardBreaks ?? 0;
    next.totals.wallBreaks += extras.wallBreaks ?? 0;
    if (extras.overdriveWin && entry.won) next.totals.overdriveWins += 1;
    if (extras.arcadeClear && entry.won) next.totals.arcadeClears += 1;
    if (extras.tagWin && entry.won) next.totals.tagWins += 1;
    if (extras.tournamentWin && entry.won) next.totals.tournamentWins += 1;
    if (extras.survivalWave && extras.survivalWave > next.totals.survivalBestWave) {
      next.totals.survivalBestWave = extras.survivalWave;
    }
    if (entry.maxCombo > next.totals.highestCombo) next.totals.highestCombo = entry.maxCombo;
    if (extras.winStreak && extras.winStreak > next.totals.bestStreak) {
      next.totals.bestStreak = extras.winStreak;
    }
    if (extras.usedModifier && entry.won) next.totals.modifierWins += 1;

    const prevF = next.fighterStats[entry.p1Fighter] || { uses: 0, wins: 0, maxCombo: 0 };
    next.fighterStats[entry.p1Fighter] = {
      uses: prevF.uses + 1,
      wins: prevF.wins + (entry.won ? 1 : 0),
      maxCombo: Math.max(prevF.maxCombo, entry.maxCombo)
    };

    const fullEntry: MatchLogEntry = {
      ...entry,
      id: `${nowTs}-${next.matchHistory.length}`,
      timestamp: nowTs
    };
    next.matchHistory.unshift(fullEntry);
    if (next.matchHistory.length > MAX_MATCH_HISTORY) {
      next.matchHistory = next.matchHistory.slice(0, MAX_MATCH_HISTORY);
    }
  }

  const newTrophies = evaluateNewTrophies(next);
  for (const t of newTrophies) {
    next.trophies[t.id] = nowTs;
  }
  return { nextCareer: next, newTrophies };
}

export function calculateMatchReward(opts: {
  isAI: boolean;
  won: boolean;
  difficulty: 'normal' | 'hard' | 'psycho';
  unlimitedRounds: boolean;
  winDelta: number;
  perfectRounds: number;
  maxCombo: number;
  winStreak: number;
  isBossClear?: boolean;
  survivalWave?: number;
}): { total: number; base: number; streakBonus: number; perfectBonus: number; comboBonus: number } {
  if (!opts.isAI || (!opts.won && !opts.survivalWave)) {
    return { total: 0, base: 0, streakBonus: 0, perfectBonus: 0, comboBonus: 0 };
  }
  const baseTable = { normal: 75, hard: 125, psycho: 200 };
  const perWinTable = { normal: 35, hard: 60, psycho: 95 };
  let base = opts.survivalWave
    ? Math.min(600, opts.survivalWave * 45)
    : opts.unlimitedRounds
      ? Math.min(500, Math.max(0, opts.winDelta) * perWinTable[opts.difficulty])
      : baseTable[opts.difficulty];
  if (opts.isBossClear) base += 250;
  const streakBonus = Math.min(120, Math.max(0, opts.winStreak - 1) * 20);
  const perfectBonus = Math.max(0, opts.perfectRounds) * 35;
  const comboBonus = opts.maxCombo >= 5 ? Math.min(60, (opts.maxCombo - 4) * 10) : 0;
  return {
    total: base + streakBonus + perfectBonus + comboBonus,
    base,
    streakBonus,
    perfectBonus,
    comboBonus
  };
}

export function computeDynamicCamera(opts: {
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  canvasW: number;
  canvasH: number;
  groundY: number;
  specialActive: boolean;
  koActive: boolean;
}): { cx: number; cy: number; zoom: number } {
  const dist = Math.abs(opts.p1x - opts.p2x);
  const midX = (opts.p1x + opts.p2x) * 0.5;
  const midY = Math.min(opts.groundY - 120, (opts.p1y + opts.p2y) * 0.5 - 95);

  let targetZoom = 1.0;
  if (opts.koActive) {
    targetZoom = 1.24;
  } else if (opts.specialActive) {
    targetZoom = 1.14;
  } else if (dist < 250) {
    targetZoom = 1.11;
  } else if (dist < 420) {
    targetZoom = 1.05;
  } else if (dist > 780) {
    targetZoom = 1.0;
  } else {
    targetZoom = 1 + ((780 - dist) / 360) * 0.05;
  }

  const halfViewW = (opts.canvasW * 0.5) / targetZoom;
  const halfViewH = (opts.canvasH * 0.5) / targetZoom;

  const cx = Math.max(halfViewW, Math.min(opts.canvasW - halfViewW, midX));
  const cy = Math.max(halfViewH, Math.min(opts.canvasH - halfViewH, midY + 70));

  return {
    cx: Math.round(cx * 100) / 100,
    cy: Math.round(cy * 100) / 100,
    zoom: Math.round(targetZoom * 1000) / 1000
  };
}

// =========================================================================
// JUGGLE LAUNCHERS, GROUND BOUNCE & WALL-SPLAT
// =========================================================================
export const MAX_JUGGLE_HITS = 8;

export function computeJugglePhysics(opts: {
  airHits: number;
  baseVy: number;
  baseGravity: number;
  isLauncher?: boolean;
}): { vy: number; gravityScale: number; dropped: boolean } {
  const safeAirHits = Number.isFinite(opts.airHits) ? opts.airHits : 0;
  const safeBaseVy = Number.isFinite(opts.baseVy) ? Math.abs(opts.baseVy) : 7.5;
  const hits = Math.max(0, Math.floor(safeAirHits));
  if (hits >= MAX_JUGGLE_HITS && !opts.isLauncher) {
    return { vy: -2.0, gravityScale: 1.85, dropped: true };
  }
  const decay = Math.max(0.46, 1 - hits * 0.085);
  const rawVy = opts.isLauncher ? Math.max(safeBaseVy, 15.8) : safeBaseVy * decay;
  const gravityScale = Math.round((1 + hits * 0.14) * 100) / 100;
  return {
    vy: Math.round(rawVy * 100) / 100,
    gravityScale,
    dropped: false
  };
}

export function evaluateGroundBounce(opts: {
  airborne: boolean;
  vy: number;
  isDownSlam: boolean;
  alreadyBouncedThisCombo: boolean;
  bouncePower?: number;
}): { triggered: boolean; bounceVy: number; hitstunFrames: number } {
  if (!opts.airborne || !opts.isDownSlam || opts.alreadyBouncedThisCombo || opts.vy < 1.5) {
    return { triggered: false, bounceVy: 0, hitstunFrames: 0 };
  }
  const bounceVy = Math.max(10.5, Math.min(15.0, opts.bouncePower ?? 12.6));
  return { triggered: true, bounceVy, hitstunFrames: 34 };
}

export function evaluateWallSplat(opts: {
  atCorner: boolean;
  isHeavyOrSpecial: boolean;
  alreadySplattedThisCombo: boolean;
  alreadyBrokenThisRound: boolean;
}): { triggered: boolean; splatFrames: number; reboundVx: number } {
  if (!opts.atCorner || !opts.isHeavyOrSpecial || opts.alreadySplattedThisCombo || opts.alreadyBrokenThisRound) {
    return { triggered: false, splatFrames: 0, reboundVx: 0 };
  }
  return { triggered: true, splatFrames: 32, reboundVx: 5.2 };
}

// =========================================================================
// BOSS PHASE-2 TRANSFORMATIONS
// =========================================================================
export const BOSS_PHASE2_HP_RATIO = 0.5;

export function isSurvivalBossWave(wave: number): boolean {
  const w = Math.max(1, Math.floor(wave));
  return w % 3 === 0;
}

export function shouldTriggerBossPhase2(
  hp: number,
  maxHp: number,
  alreadyTriggered: boolean,
  isBoss: boolean
): boolean {
  if (!isBoss || alreadyTriggered || maxHp <= 0 || hp <= 0) return false;
  return hp / maxHp <= BOSS_PHASE2_HP_RATIO;
}

// =========================================================================
// 3v3 TAG-TEAM SQUAD RULES
// =========================================================================
export const TAG_SWAP_COOLDOWN_FRAMES = 180;
export const ASSIST_COOLDOWN_FRAMES = 270;
export const TAG_RECOVERY_HP_PER_SEC = 34;

export interface TagSlotState {
  fighterIdx: number;
  skinId: SkinId;
  hp: number;
  maxHp: number;
  redHp: number; // recoverable blue-bar ceiling
  ko: boolean;
}

export interface TagTeamState {
  slots: [TagSlotState, TagSlotState, TagSlotState];
  activeIdx: 0 | 1 | 2;
  swapCooldown: number;
  assistCooldown: number;
}

export function createTagTeam(
  fighterIdxs: [number, number, number],
  maxHps: [number, number, number],
  skins: [SkinId, SkinId, SkinId] = ['classic', 'classic', 'classic']
): TagTeamState {
  const mk = (i: 0 | 1 | 2): TagSlotState => ({
    fighterIdx: fighterIdxs[i],
    skinId: skins[i],
    hp: Math.max(1, maxHps[i]),
    maxHp: Math.max(1, maxHps[i]),
    redHp: Math.max(1, maxHps[i]),
    ko: false
  });
  return {
    slots: [mk(0), mk(1), mk(2)],
    activeIdx: 0,
    swapCooldown: 0,
    assistCooldown: 0
  };
}

export function tickTagRecovery(team: TagTeamState, dtSec: number): TagTeamState {
  const nextSlots = team.slots.map((s, idx) => {
    if (idx === team.activeIdx || s.ko || s.hp >= s.redHp) return s;
    const nextHp = Math.min(s.redHp, s.hp + TAG_RECOVERY_HP_PER_SEC * Math.max(0, dtSec));
    return { ...s, hp: Math.round(nextHp * 100) / 100 };
  }) as [TagSlotState, TagSlotState, TagSlotState];
  return {
    ...team,
    slots: nextSlots,
    swapCooldown: Math.max(0, team.swapCooldown - 1),
    assistCooldown: Math.max(0, team.assistCooldown - 1)
  };
}

export function canTagSwap(team: TagTeamState, targetIdx: 0 | 1 | 2): boolean {
  if (targetIdx === team.activeIdx) return false;
  if (team.swapCooldown > 0) return false;
  const target = team.slots[targetIdx];
  return Boolean(target && !target.ko && target.hp > 0);
}

export function findNextAliveTagSlot(team: TagTeamState): (0 | 1 | 2) | null {
  for (let offset = 1; offset <= 2; offset++) {
    const idx = ((team.activeIdx + offset) % 3) as 0 | 1 | 2;
    if (!team.slots[idx].ko && team.slots[idx].hp > 0) return idx;
  }
  return null;
}

export function swapTagActive(
  team: TagTeamState,
  targetIdx: 0 | 1 | 2,
  force = false
): { nextTeam: TagTeamState; swapped: boolean; outgoing: TagSlotState; incoming: TagSlotState } {
  if (!force && !canTagSwap(team, targetIdx)) {
    const cur = team.slots[team.activeIdx];
    return { nextTeam: team, swapped: false, outgoing: cur, incoming: cur };
  }
  const outgoing = team.slots[team.activeIdx];
  const incoming = team.slots[targetIdx];
  return {
    nextTeam: {
      ...team,
      activeIdx: targetIdx,
      swapCooldown: force ? 60 : TAG_SWAP_COOLDOWN_FRAMES
    },
    swapped: true,
    outgoing,
    incoming
  };
}

export function isTagTeamDefeated(team: TagTeamState): boolean {
  return team.slots.every((s) => s.ko || s.hp <= 0);
}

// =========================================================================
// LOCAL 8-FIGHTER TOURNAMENT BRACKET
// =========================================================================
export interface TournamentMatch {
  id: string;
  round: 0 | 1 | 2; // 0=QF, 1=SF, 2=GF
  slotA: number | null; // fighter index
  slotB: number | null;
  winner: number | null;
  isPlayerA: boolean;
  isPlayerB: boolean;
  arenaId: ArenaDef['id'];
}

export interface TournamentState {
  matches: TournamentMatch[];
  currentMatchIdx: number;
  championFighterIdx: number | null;
  championIsPlayer: boolean;
  is2P: boolean;
}

export function createTournamentBracket(
  totalFighters: number,
  playerSeedIdx: number,
  is2P = false
): TournamentState {
  const safeCount = Math.max(4, Math.floor(totalFighters));
  const used = new Set<number>([playerSeedIdx % safeCount]);
  const seeds: number[] = [playerSeedIdx % safeCount];
  let cursor = (playerSeedIdx + 3) % safeCount;
  while (seeds.length < 8) {
    if (!used.has(cursor) || used.size >= safeCount) {
      used.add(cursor);
      seeds.push(cursor);
    }
    cursor = (cursor + 3) % safeCount;
  }
  const arenas: ArenaDef['id'][] = ['pit', 'foundry', 'dock', 'rooftop', 'caldera', 'citadel', 'caldera'];
  const matches: TournamentMatch[] = [
    { id: 'QF1', round: 0, slotA: seeds[0], slotB: seeds[1], winner: null, isPlayerA: true, isPlayerB: is2P, arenaId: arenas[0] },
    { id: 'QF2', round: 0, slotA: seeds[2], slotB: seeds[3], winner: null, isPlayerA: false, isPlayerB: false, arenaId: arenas[1] },
    { id: 'QF3', round: 0, slotA: seeds[4], slotB: seeds[5], winner: null, isPlayerA: false, isPlayerB: false, arenaId: arenas[2] },
    { id: 'QF4', round: 0, slotA: seeds[6], slotB: seeds[7], winner: null, isPlayerA: false, isPlayerB: false, arenaId: arenas[3] },
    { id: 'SF1', round: 1, slotA: null, slotB: null, winner: null, isPlayerA: false, isPlayerB: false, arenaId: arenas[4] },
    { id: 'SF2', round: 1, slotA: null, slotB: null, winner: null, isPlayerA: false, isPlayerB: false, arenaId: arenas[5] },
    { id: 'GF', round: 2, slotA: null, slotB: null, winner: null, isPlayerA: false, isPlayerB: false, arenaId: arenas[6] }
  ];
  return {
    matches,
    currentMatchIdx: 0,
    championFighterIdx: null,
    championIsPlayer: false,
    is2P
  };
}

export function getCurrentTournamentMatch(state: TournamentState): TournamentMatch | null {
  if (state.championFighterIdx !== null) return null;
  return state.matches[state.currentMatchIdx] || null;
}

export function advanceTournamentMatch(state: TournamentState, winnerSide: 'A' | 'B'): TournamentState {
  const nextMatches = state.matches.map((m) => ({ ...m }));
  const m = nextMatches[state.currentMatchIdx];
  if (!m || m.slotA === null || m.slotB === null) return state;

  const winnerFighter = winnerSide === 'A' ? m.slotA : m.slotB;
  const winnerIsPlayer = winnerSide === 'A' ? m.isPlayerA : m.isPlayerB;
  m.winner = winnerFighter;

  if (state.currentMatchIdx < 4) {
    const sfIdx = 4 + Math.floor(state.currentMatchIdx / 2);
    const isTop = state.currentMatchIdx % 2 === 0;
    if (isTop) {
      nextMatches[sfIdx].slotA = winnerFighter;
      nextMatches[sfIdx].isPlayerA = winnerIsPlayer;
    } else {
      nextMatches[sfIdx].slotB = winnerFighter;
      nextMatches[sfIdx].isPlayerB = winnerIsPlayer;
    }
  } else if (state.currentMatchIdx < 6) {
    const isTop = state.currentMatchIdx === 4;
    if (isTop) {
      nextMatches[6].slotA = winnerFighter;
      nextMatches[6].isPlayerA = winnerIsPlayer;
    } else {
      nextMatches[6].slotB = winnerFighter;
      nextMatches[6].isPlayerB = winnerIsPlayer;
    }
  } else {
    return {
      ...state,
      matches: nextMatches,
      championFighterIdx: winnerFighter,
      championIsPlayer: winnerIsPlayer
    };
  }

  return {
    ...state,
    matches: nextMatches,
    currentMatchIdx: state.currentMatchIdx + 1
  };
}

// =========================================================================
// COMBO TRIALS DOJO
// =========================================================================
export type TrialMoveTag = 'LIGHT' | 'HEAVY' | 'LAUNCHER' | 'AIR_HEAVY' | 'SPECIAL' | 'WALL_SPLAT' | 'PARRY' | 'THROW';

export interface ComboTrialStep {
  tag: TrialMoveTag;
  label: string;
}

export interface ComboTrialDef {
  id: string;
  name: string;
  difficulty: 'ROOKIE' | 'ADEPT' | 'MASTER';
  fighterIdx: number;
  arenaId: ArenaDef['id'];
  rewardCoins: number;
  desc: string;
  steps: readonly ComboTrialStep[];
}

export const COMBO_TRIALS: readonly ComboTrialDef[] = [
  {
    id: 'trial_rush',
    name: 'Street Rush',
    difficulty: 'ROOKIE',
    fighterIdx: 0,
    arenaId: 'pit',
    rewardCoins: 80,
    desc: 'Chain two light strikes into a heavy finisher.',
    steps: [
      { tag: 'LIGHT', label: 'Light Strike (F)' },
      { tag: 'LIGHT', label: 'Light Strike (F)' },
      { tag: 'HEAVY', label: 'Heavy Strike (G)' }
    ]
  },
  {
    id: 'trial_cancel',
    name: 'Special Cancel',
    difficulty: 'ROOKIE',
    fighterIdx: 1,
    arenaId: 'foundry',
    rewardCoins: 100,
    desc: 'Cancel a heavy hit directly into your signature Special.',
    steps: [
      { tag: 'LIGHT', label: 'Light Strike (F)' },
      { tag: 'HEAVY', label: 'Heavy Strike (G)' },
      { tag: 'SPECIAL', label: 'Special Art (R)' }
    ]
  },
  {
    id: 'trial_launch',
    name: 'Sky Launcher',
    difficulty: 'ADEPT',
    fighterIdx: 4,
    arenaId: 'citadel',
    rewardCoins: 130,
    desc: 'Launch the dummy airborne with Down+Heavy (S+G) then slam down.',
    steps: [
      { tag: 'LIGHT', label: 'Light Confirm (F)' },
      { tag: 'LAUNCHER', label: 'Launcher (S+G)' },
      { tag: 'AIR_HEAVY', label: 'Air Heavy Slam (Jump+G)' }
    ]
  },
  {
    id: 'trial_throw',
    name: 'Breaker Throw',
    difficulty: 'ROOKIE',
    fighterIdx: 2,
    arenaId: 'dock',
    rewardCoins: 90,
    desc: 'Open up a guard with a grapple Throw.',
    steps: [
      { tag: 'THROW', label: 'Grapple Throw (T)' },
      { tag: 'SPECIAL', label: 'Follow-up Special (R)' }
    ]
  },
  {
    id: 'trial_wall',
    name: 'Corner Crush',
    difficulty: 'ADEPT',
    fighterIdx: 5,
    arenaId: 'caldera',
    rewardCoins: 150,
    desc: 'Pin the foe against the cage wall and punish with a Special.',
    steps: [
      { tag: 'HEAVY', label: 'Heavy Strike (G)' },
      { tag: 'WALL_SPLAT', label: 'Corner Wall-Splat' },
      { tag: 'SPECIAL', label: 'Special Finisher (R)' }
    ]
  },
  {
    id: 'trial_master',
    name: 'Apex Execution',
    difficulty: 'MASTER',
    fighterIdx: 3,
    arenaId: 'rooftop',
    rewardCoins: 240,
    desc: 'Full juggle string from Launcher into Air Heavy and Special.',
    steps: [
      { tag: 'LIGHT', label: 'Light Strike (F)' },
      { tag: 'LAUNCHER', label: 'Launcher (S+G)' },
      { tag: 'AIR_HEAVY', label: 'Air Heavy (Jump+G)' },
      { tag: 'SPECIAL', label: 'Ultimate Special (R)' }
    ]
  }
];

export function evaluateTrialStep(
  trial: ComboTrialDef,
  currentStep: number,
  tag: TrialMoveTag,
  comboCount: number
): { nextStep: number; advanced: boolean; completed: boolean } {
  const expected = trial.steps[currentStep];
  if (!expected) {
    return { nextStep: currentStep, advanced: false, completed: true };
  }
  const comboOk = currentStep === 0 || comboCount >= 1 || expected.tag === 'THROW' || expected.tag === 'PARRY' || expected.tag === 'WALL_SPLAT';
  if (tag === expected.tag && comboOk) {
    const nextStep = currentStep + 1;
    return {
      nextStep,
      advanced: true,
      completed: nextStep >= trial.steps.length
    };
  }
  // If starting hit matches step 0 again, allow clean restart at step 1
  if (tag === trial.steps[0].tag) {
    return { nextStep: 1, advanced: false, completed: false };
  }
  return { nextStep: currentStep, advanced: false, completed: false };
}

// =========================================================================
// DAILY BOUNTIES
// =========================================================================
export type BountyMetric = 'wins' | 'combos5' | 'specials' | 'parries' | 'wallBreaks' | 'tagWins' | 'trials';

export interface DailyBountyDef {
  id: string;
  title: string;
  desc: string;
  metric: BountyMetric;
  target: number;
  rewardCoins: number;
}

export interface DailyBountiesState {
  dateKey: string;
  progress: Record<BountyMetric, number>;
  claimed: Record<string, boolean>;
}

export const DAILY_BOUNTIES_POOL: readonly DailyBountyDef[] = [
  { id: 'db_win_2', title: 'Arena Challenger', desc: 'Win 2 matches today.', metric: 'wins', target: 2, rewardCoins: 140 },
  { id: 'db_combo_2', title: 'Clean Execution', desc: 'Land 5+ hit combos 2 times.', metric: 'combos5', target: 2, rewardCoins: 120 },
  { id: 'db_special_4', title: 'Overcharge', desc: 'Unleash 4 Special Arts.', metric: 'specials', target: 4, rewardCoins: 110 },
  { id: 'db_parry_2', title: 'Steel Nerves', desc: 'Land 2 Perfect Parries.', metric: 'parries', target: 2, rewardCoins: 150 },
  { id: 'db_wall_1', title: 'Cage Shatter', desc: 'Break a corner wall once.', metric: 'wallBreaks', target: 1, rewardCoins: 130 },
  { id: 'db_tag_1', title: 'Squad Synergy', desc: 'Win a 3v3 Tag-Team match.', metric: 'tagWins', target: 1, rewardCoins: 160 },
  { id: 'db_trial_1', title: 'Dojo Drill', desc: 'Clear any Combo Trial.', metric: 'trials', target: 1, rewardCoins: 120 },
  { id: 'db_win_4', title: 'Pit Dominator', desc: 'Claim 4 victories today.', metric: 'wins', target: 4, rewardCoins: 240 }
];

export function getDailyBountyKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyBountiesForDate(dateKey: string): DailyBountyDef[] {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const pool = [...DAILY_BOUNTIES_POOL];
  const chosen: DailyBountyDef[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = Math.abs(hash + i * 31) % pool.length;
    chosen.push(pool.splice(idx, 1)[0]);
  }
  return chosen;
}

export function createDefaultDailyState(dateKey: string): DailyBountiesState {
  return {
    dateKey,
    progress: { wins: 0, combos5: 0, specials: 0, parries: 0, wallBreaks: 0, tagWins: 0, trials: 0 },
    claimed: {}
  };
}

export function claimDailyBounty(
  state: DailyBountiesState,
  bountyId: string,
  dateKey: string
): { nextState: DailyBountiesState; coinsEarned: number; ok: boolean } {
  const active = getDailyBountiesForDate(dateKey);
  const def = active.find((b) => b.id === bountyId);
  if (!def || state.dateKey !== dateKey || state.claimed[bountyId]) {
    return { nextState: state, coinsEarned: 0, ok: false };
  }
  const cur = state.progress[def.metric] ?? 0;
  if (cur < def.target) {
    return { nextState: state, coinsEarned: 0, ok: false };
  }
  return {
    nextState: {
      ...state,
      claimed: { ...state.claimed, [bountyId]: true }
    },
    coinsEarned: def.rewardCoins,
    ok: true
  };
}

// =========================================================================
// COSMETIC ARMORY SHOP (Weapon Auras & KO Finisher VFX)
// =========================================================================
export interface WeaponAuraDef {
  id: WeaponAuraId;
  name: string;
  desc: string;
  color: string;
  secondaryColor: string;
  price: number;
}

export interface KoVfxDef {
  id: KoVfxId;
  name: string;
  desc: string;
  color: string;
  secondaryColor: string;
  price: number;
}

export interface CosmeticsState {
  ownedAuras: WeaponAuraId[];
  ownedKoVfx: KoVfxId[];
  equippedAura: WeaponAuraId;
  equippedKoVfx: KoVfxId;
}

export const WEAPON_AURAS: readonly WeaponAuraDef[] = [
  { id: 'none', name: 'Natural Steel', desc: 'Standard weathered edge.', color: '#e2e8f0', secondaryColor: '#94a3b8', price: 0 },
  { id: 'crimson_flame', name: 'Crimson Flame', desc: 'Molten hellfire ring around limbs & steel.', color: '#ef4444', secondaryColor: '#fb923c', price: 220 },
  { id: 'voltaic_arc', name: 'Voltaic Arc', desc: 'Crackling high-voltage azure halo.', color: '#38bdf8', secondaryColor: '#e0f2fe', price: 280 },
  { id: 'frost_nova', name: 'Frost Nova', desc: 'Sub-zero crystalline mist ring.', color: '#7dd3fc', secondaryColor: '#bae6fd', price: 300 },
  { id: 'void_rift', name: 'Void Rift', desc: 'Abyssal ultraviolet fracture aura.', color: '#a855f7', secondaryColor: '#f43f5e', price: 380 },
  { id: 'solar_gold', name: 'Solar Gold', desc: 'Radiant sovereign golden mantle.', color: '#facc15', secondaryColor: '#fef08a', price: 520 }
];

export const KO_VFX_STYLES: readonly KoVfxDef[] = [
  { id: 'classic', name: 'Impact Burst', desc: 'Classic shockwave finisher.', color: '#ef4444', secondaryColor: '#f59e0b', price: 0 },
  { id: 'meteor_shatter', name: 'Meteor Shatter', desc: 'Magma eruption column & ember rain.', color: '#f97316', secondaryColor: '#fef08a', price: 260 },
  { id: 'lightning_pillar', name: 'Lightning Pillar', desc: 'Sky-splitting storm bolt strike on KO.', color: '#38bdf8', secondaryColor: '#ffffff', price: 340 },
  { id: 'frost_burst', name: 'Frost Burst', desc: 'Expanding cryogenic shatter rings.', color: '#7dd3fc', secondaryColor: '#e0f2fe', price: 320 },
  { id: 'abyssal_implosion', name: 'Abyssal Implosion', desc: 'Dark-matter singularity collapse.', color: '#a855f7', secondaryColor: '#f43f5e', price: 460 }
];

export function createDefaultCosmetics(): CosmeticsState {
  return {
    ownedAuras: ['none'],
    ownedKoVfx: ['classic'],
    equippedAura: 'none',
    equippedKoVfx: 'classic'
  };
}

export function purchaseCosmetic(
  state: CosmeticsState,
  coins: number,
  kind: 'aura' | 'koVfx',
  id: string
): { nextState: CosmeticsState; nextCoins: number; ok: boolean; error?: string } {
  if (kind === 'aura') {
    const def = WEAPON_AURAS.find((a) => a.id === id);
    if (!def) return { nextState: state, nextCoins: coins, ok: false, error: 'Item not found' };
    if (state.ownedAuras.includes(def.id)) {
      return { nextState: { ...state, equippedAura: def.id }, nextCoins: coins, ok: true };
    }
    if (coins < def.price) return { nextState: state, nextCoins: coins, ok: false, error: 'Not enough coins' };
    return {
      nextState: {
        ...state,
        ownedAuras: [...state.ownedAuras, def.id],
        equippedAura: def.id
      },
      nextCoins: coins - def.price,
      ok: true
    };
  }
  const def = KO_VFX_STYLES.find((k) => k.id === id);
  if (!def) return { nextState: state, nextCoins: coins, ok: false, error: 'Item not found' };
  if (state.ownedKoVfx.includes(def.id)) {
    return { nextState: { ...state, equippedKoVfx: def.id }, nextCoins: coins, ok: true };
  }
  if (coins < def.price) return { nextState: state, nextCoins: coins, ok: false, error: 'Not enough coins' };
  return {
    nextState: {
      ...state,
      ownedKoVfx: [...state.ownedKoVfx, def.id],
      equippedKoVfx: def.id
    },
    nextCoins: coins - def.price,
    ok: true
  };
}

export function equipCosmetic(
  state: CosmeticsState,
  kind: 'aura' | 'koVfx',
  id: string
): CosmeticsState {
  if (kind === 'aura' && state.ownedAuras.includes(id as WeaponAuraId)) {
    return { ...state, equippedAura: id as WeaponAuraId };
  }
  if (kind === 'koVfx' && state.ownedKoVfx.includes(id as KoVfxId)) {
    return { ...state, equippedKoVfx: id as KoVfxId };
  }
  return state;
}

// =========================================================================
// UNIQUE SPECIAL ATTACK TRAJECTORIES (FINITE & STAGE-SAFE)
// =========================================================================
export function computeParabolicArcPoint(opts: {
  startX: number;
  startY: number;
  targetX: number;
  groundY: number;
  peakHeight: number;
  t: number;
}): { x: number; y: number } {
  const safeT = Number.isFinite(opts.t) ? Math.max(0, Math.min(1, opts.t)) : 0;
  const sX = Number.isFinite(opts.startX) ? opts.startX : 640;
  const sY = Number.isFinite(opts.startY) ? opts.startY : 500;
  const eX = Number.isFinite(opts.targetX) ? opts.targetX : sX;
  const gY = Number.isFinite(opts.groundY) ? opts.groundY : 610;
  const peak = Number.isFinite(opts.peakHeight) ? Math.max(40, opts.peakHeight) : 180;
  const x = sX + (eX - sX) * safeT;
  const linearY = sY + (gY - sY) * safeT;
  const arcLift = 4 * peak * safeT * (1 - safeT);
  return { x, y: linearY - arcLift };
}

export function computeBoomerangOffset(maxDist: number, t: number): number {
  const safeDist = Number.isFinite(maxDist) ? Math.max(0, maxDist) : 0;
  const safeT = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;
  if (safeT <= 0 || safeT >= 1) return 0;
  if (safeT < 0.42) {
    const p = safeT / 0.42;
    return safeDist * Math.max(0, 1 - (1 - p) * (1 - p));
  }
  if (safeT <= 0.58) {
    return safeDist;
  }
  const p = Math.min(1, (safeT - 0.58) / 0.42);
  return safeDist * Math.max(0, 1 - p * p);
}

export function computeVortexPullVelocity(opts: {
  targetX: number;
  vortexX: number;
  radius: number;
  maxPull: number;
}): number {
  if (!Number.isFinite(opts.targetX) || !Number.isFinite(opts.vortexX)) return 0;
  const radius = Number.isFinite(opts.radius) && opts.radius > 0 ? opts.radius : 280;
  const maxPull = Number.isFinite(opts.maxPull) && opts.maxPull > 0 ? opts.maxPull : 7.5;
  const dx = opts.vortexX - opts.targetX;
  const dist = Math.abs(dx);
  if (dist < 10 || dist > radius) return 0;
  const strength = 0.35 + 0.65 * (1 - dist / radius);
  return Math.sign(dx) * Math.min(maxPull, maxPull * strength);
}

export function computeFissurePillarX(opts: {
  originX: number;
  facing: number;
  index: number;
  stageLeft: number;
  stageRight: number;
}): number {
  const dir = opts.facing >= 0 ? 1 : -1;
  const idx = Math.max(0, Math.floor(Number.isFinite(opts.index) ? opts.index : 0));
  const rawX = (Number.isFinite(opts.originX) ? opts.originX : 640) + dir * (105 + idx * 140);
  const lo = (Number.isFinite(opts.stageLeft) ? opts.stageLeft : 55) + 36;
  const hi = (Number.isFinite(opts.stageRight) ? opts.stageRight : 1225) - 36;
  return Math.max(lo, Math.min(hi, rawX));
}

