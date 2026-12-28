/**
 * Pure, deterministic seasonal expansion logic for BLOOD CIRCUIT: FROZEN BLOOD
 * WinterJam 2026–2027.
 * Zero DOM dependencies — verified directly with node:test.
 */

export const FROZEN_BLOOD_EVENT_ID = 'winterjam_2026_2027';
export const FROZEN_BLOOD_STORAGE_KEY = 'bloodCircuitFrozenBlood_v1';
export const FROZEN_BLOOD_END_ISO = '2027-02-28T23:59:59Z';

export type WinterMissionCategory = 'daily' | 'weekly' | 'special';
export type WinterShopCategory = 'skins' | 'accessories' | 'victory' | 'profile' | 'arena' | 'special';
export type WinterBossPhase = 1 | 2 | 3;

export interface WinterStoryChapter {
  id: string;
  order: number;
  title: string;
  speaker: string;
  text: string;
  unlockRequirement: string;
}

export interface WinterTournamentBout {
  id: string;
  roundNumber: 1 | 2 | 3 | 4;
  roundTitle: string;
  boutTitle: string;
  arenaId: 'frostfall' | 'citadel' | 'dock';
  fighterId: string;
  opponentName: string;
  skinId: string;
  difficulty: 'normal' | 'hard' | 'psycho';
  hpMult: number;
  dmgMult: number;
  rewardFrostCoins: number;
  rewardXp: number;
  isFinal: boolean;
  introLine: string;
}

export interface WinterMissionDef {
  id: string;
  category: WinterMissionCategory;
  title: string;
  desc: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'ELITE';
  metric:
    | 'wins'
    | 'matches'
    | 'frostfallWins'
    | 'combos4'
    | 'tournamentCleared'
    | 'eliteWins'
    | 'survivalWave3'
    | 'breachDiscovered'
    | 'bossDefeated'
    | 'cosmeticUnlocked'
    | 'secretsFound';
  target: number;
  rewardFrostCoins: number;
  rewardXp: number;
}

export interface WinterShopItemDef {
  id: string;
  category: WinterShopCategory;
  name: string;
  desc: string;
  price: number;
  accentHex: string;
  secondaryHex: string;
  fighterId?: string;
  skinId?: string;
  requiresSecretId?: string;
  requiresBossDefeated?: boolean;
  requiresEventLevel?: number;
  requiresTournamentClear?: boolean;
}

export interface WinterPassLevelDef {
  level: number;
  xpRequired: number;
  rewardName: string;
  rewardDesc: string;
  rewardFrostCoins: number;
  unlockItemId?: string;
  titleGrant?: string;
  badgeColor: string;
}

export interface FrozenSecretDef {
  id: string;
  code: string;
  title: string;
  location: string;
  hint: string;
  documentText: string;
  rewardFrostCoins: number;
  rewardXp: number;
  discoveryMode: 'interactive' | 'gameplay';
}

export interface FrozenBloodState {
  version: 1;
  eventId: string;
  introSeen: boolean;
  frostCoins: number;
  totalFrostCoinsEarned: number;
  eventXp: number;
  eventWins: number;
  dailyDateKey: string;
  weeklyKey: string;
  dailyProgress: Record<string, number>;
  weeklyProgress: Record<string, number>;
  specialProgress: Record<string, number>;
  claimedMissions: string[];
  claimedPassLevels: number[];
  ownedShopItems: string[];
  equippedCosmetics: {
    accessory: string;
    victory: string;
    profile: string;
    arena: string;
    title: string;
  };
  tournamentClearedBouts: string[];
  tournamentCompletedCount: number;
  bossDefeatedCount: number;
  discoveredSecrets: string[];
  claimedRewardsLog: string[];
  lastUpdatedAt: number;
}

export interface WinterLeaderboardRow {
  rank: number;
  name: string;
  eventWins: number;
  tournamentProgress: string;
  eventXp: number;
  totalFrostCoins: number;
  title: string;
  isCurrentPlayer: boolean;
}

export const WINTER_STORY_CHAPTERS: readonly WinterStoryChapter[] = [
  {
    id: 'ch_01',
    order: 1,
    title: 'The Frozen Breach',
    speaker: 'CIRCUIT DISPATCH',
    text: 'Seismic sensors beneath No Mercy Pit ruptured at 02:14. Sub-zero vapor is pouring out of a sealed sub-basement no fighter has ever seen.',
    unlockRequirement: 'Enter Frozen Blood'
  },
  {
    id: 'ch_02',
    order: 2,
    title: 'Facility Frostfall',
    speaker: 'ARCHIVIST K.',
    text: 'The ice-locked chambers aren’t natural. Power conduits stamped SECTOR 00 just booted back online after twenty years of silence.',
    unlockRequirement: 'Clear Frozen Qualifiers'
  },
  {
    id: 'ch_03',
    order: 3,
    title: 'Cold Signal',
    speaker: 'SIGNAL LOG',
    text: 'Telemetry inside Frostfall shows a single heartbeat inside Cryo Vault 09. It rises every time a fighter lands a finishing blow upstairs.',
    unlockRequirement: 'Discover 2 Hidden Secrets'
  },
  {
    id: 'ch_04',
    order: 4,
    title: 'The Unknown Challenger',
    speaker: 'SYSTEM OVERRIDE',
    text: 'Bracket lock broken. Someone forged their entry through the frozen freight lift—armored in black steel and radiating liquid-nitrogen frost.',
    unlockRequirement: 'Reach the Final Round'
  },
  {
    id: 'ch_05',
    order: 5,
    title: 'Absolute Zero',
    speaker: 'THE CRYO OVERLORD',
    text: 'You mistook this circuit for a sport. You were only generating power to wake me. Now show me whether blood burns hotter than ice.',
    unlockRequirement: 'Defeat The Cryo Overlord'
  }
];

export const WINTER_TOURNAMENT_BOUTS: readonly WinterTournamentBout[] = [
  {
    id: 'wt_r1_1',
    roundNumber: 1,
    roundTitle: 'Round 1 — Frozen Qualifiers',
    boutTitle: 'Qualifier I · Sub-Zero Entry',
    arenaId: 'frostfall',
    fighterId: 'frost',
    opponentName: 'FROST',
    skinId: 'frost',
    difficulty: 'normal',
    hpMult: 0.96,
    dmgMult: 0.94,
    rewardFrostCoins: 65,
    rewardXp: 120,
    isFinal: false,
    introLine: 'The breach dropped the pit below freezing. Stay sharp or shatter.'
  },
  {
    id: 'wt_r1_2',
    roundNumber: 1,
    roundTitle: 'Round 1 — Frozen Qualifiers',
    boutTitle: 'Qualifier II · Cryo Echo',
    arenaId: 'frostfall',
    fighterId: 'siren',
    opponentName: 'SIREN',
    skinId: 'frost',
    difficulty: 'normal',
    hpMult: 1.0,
    dmgMult: 0.98,
    rewardFrostCoins: 75,
    rewardXp: 140,
    isFinal: false,
    introLine: 'Listen to the ice crack—my sonic arcs travel faster in cold air.'
  },
  {
    id: 'wt_r2_1',
    roundNumber: 2,
    roundTitle: 'Round 2 — Arctic Championship',
    boutTitle: 'Arctic Semifinal I · Blade in the Frost',
    arenaId: 'frostfall',
    fighterId: 'ronin',
    opponentName: 'ARCTIC PHANTOM',
    skinId: 'arctic_phantom',
    difficulty: 'hard',
    hpMult: 1.08,
    dmgMult: 1.04,
    rewardFrostCoins: 105,
    rewardXp: 185,
    isFinal: false,
    introLine: 'No crowd noise down here. Only steel cutting through mist.'
  },
  {
    id: 'wt_r2_2',
    roundNumber: 2,
    roundTitle: 'Round 2 — Arctic Championship',
    boutTitle: 'Arctic Semifinal II · Iron Glacier',
    arenaId: 'frostfall',
    fighterId: 'bastion',
    opponentName: 'GLACIER TITAN',
    skinId: 'glacier_titan',
    difficulty: 'hard',
    hpMult: 1.14,
    dmgMult: 1.06,
    rewardFrostCoins: 120,
    rewardXp: 210,
    isFinal: false,
    introLine: 'Sector 00 stays sealed. Turn back while your hands still work.'
  },
  {
    id: 'wt_r3_1',
    roundNumber: 3,
    roundTitle: 'Round 3 — The Frozen Elite',
    boutTitle: 'Frozen Elite · Zero Sightline',
    arenaId: 'citadel',
    fighterId: 'cobalt',
    opponentName: 'ZERO-LINE',
    skinId: 'frost',
    difficulty: 'psycho',
    hpMult: 1.2,
    dmgMult: 1.1,
    rewardFrostCoins: 160,
    rewardXp: 280,
    isFinal: false,
    introLine: 'One ricochet off frozen steel decides who descends into Vault 09.'
  },
  {
    id: 'wt_final',
    roundNumber: 4,
    roundTitle: 'Final Round — The Unknown Challenger',
    boutTitle: 'Winter Final · Breach Sovereign',
    arenaId: 'frostfall',
    fighterId: 'wraith',
    opponentName: 'UNKNOWN CHALLENGER',
    skinId: 'frost_reaper',
    difficulty: 'psycho',
    hpMult: 1.32,
    dmgMult: 1.14,
    rewardFrostCoins: 260,
    rewardXp: 420,
    isFinal: true,
    introLine: 'The ice did not trap me. It preserved me until the circuit was ready.'
  }
];

export const CRYO_OVERLORD_BOSS = {
  id: 'cryo_overlord',
  name: 'THE CRYO OVERLORD',
  subtitle: 'Sector 00 · Absolute Zero Sovereign',
  baseFighterId: 'titan',
  arenaId: 'frostfall' as const,
  skinId: 'cryo_overlord',
  hpMult: 1.55,
  dmgMult: 1.18,
  difficulty: 'psycho' as const,
  rewardFrostCoins: 420,
  rewardXp: 650,
  phases: [
    {
      phase: 1 as WinterBossPhase,
      name: 'PHASE 1 · FROZEN AWAKENING',
      hpThreshold: 1,
      line: 'Containment offline. Assessment begins.'
    },
    {
      phase: 2 as WinterBossPhase,
      name: 'PHASE 2 · CRYOGENIC POWER',
      hpThreshold: 0.66,
      line: 'Core pressure rising. Let us test your resolve.'
    },
    {
      phase: 3 as WinterBossPhase,
      name: 'PHASE 3 · ABSOLUTE ZERO',
      hpThreshold: 0.33,
      line: 'Temperature critical. Nothing escapes zero.'
    }
  ]
} as const;

export const WINTER_MISSIONS: readonly WinterMissionDef[] = [
  // Daily
  {
    id: 'wm_d_win2',
    category: 'daily',
    title: 'Cold Blood',
    desc: 'Win 2 fights in any mode today.',
    difficulty: 'EASY',
    metric: 'wins',
    target: 2,
    rewardFrostCoins: 75,
    rewardXp: 110
  },
  {
    id: 'wm_d_match3',
    category: 'daily',
    title: 'Sub-Zero Stamina',
    desc: 'Complete 3 matches today.',
    difficulty: 'EASY',
    metric: 'matches',
    target: 3,
    rewardFrostCoins: 65,
    rewardXp: 95
  },
  {
    id: 'wm_d_frostfall',
    category: 'daily',
    title: 'Facility Sweep',
    desc: 'Win 1 match inside Frostfall: The Abandoned Facility.',
    difficulty: 'MEDIUM',
    metric: 'frostfallWins',
    target: 1,
    rewardFrostCoins: 90,
    rewardXp: 130
  },
  {
    id: 'wm_d_combo',
    category: 'daily',
    title: 'Ice Shatter Combo',
    desc: 'Land 3 combos of 4+ hits today.',
    difficulty: 'MEDIUM',
    metric: 'combos4',
    target: 3,
    rewardFrostCoins: 95,
    rewardXp: 135
  },
  // Weekly
  {
    id: 'wm_w_win10',
    category: 'weekly',
    title: 'Winter Dominator',
    desc: 'Win 10 fights this week.',
    difficulty: 'HARD',
    metric: 'wins',
    target: 10,
    rewardFrostCoins: 220,
    rewardXp: 340
  },
  {
    id: 'wm_w_tourney',
    category: 'weekly',
    title: 'Frost Champion',
    desc: 'Complete the Winter Tournament.',
    difficulty: 'ELITE',
    metric: 'tournamentCleared',
    target: 1,
    rewardFrostCoins: 300,
    rewardXp: 460
  },
  {
    id: 'wm_w_elite',
    category: 'weekly',
    title: 'Elite Breaker',
    desc: 'Defeat 2 Arctic or Frozen Elite opponents.',
    difficulty: 'HARD',
    metric: 'eliteWins',
    target: 2,
    rewardFrostCoins: 190,
    rewardXp: 290
  },
  {
    id: 'wm_w_survival',
    category: 'weekly',
    title: 'Endure the Blizzard',
    desc: 'Reach Wave 3 in Survival mode.',
    difficulty: 'MEDIUM',
    metric: 'survivalWave3',
    target: 1,
    rewardFrostCoins: 165,
    rewardXp: 250
  },
  // Special Event
  {
    id: 'wm_s_breach',
    category: 'special',
    title: 'Discover the Frozen Breach',
    desc: 'Inspect the Breach energy anomaly in the Event Hub.',
    difficulty: 'EASY',
    metric: 'breachDiscovered',
    target: 1,
    rewardFrostCoins: 110,
    rewardXp: 180
  },
  {
    id: 'wm_s_cosmetic',
    category: 'special',
    title: 'Winter Armory',
    desc: 'Unlock any winter cosmetic in the Event Shop or Pass.',
    difficulty: 'EASY',
    metric: 'cosmeticUnlocked',
    target: 1,
    rewardFrostCoins: 100,
    rewardXp: 160
  },
  {
    id: 'wm_s_elite_clear',
    category: 'special',
    title: 'Clear The Frozen Elite',
    desc: 'Defeat the Round 3 Frozen Elite challenger.',
    difficulty: 'HARD',
    metric: 'eliteWins',
    target: 3,
    rewardFrostCoins: 240,
    rewardXp: 360
  },
  {
    id: 'wm_s_secrets',
    category: 'special',
    title: 'Facility Investigator',
    desc: 'Uncover 3 hidden discoveries in Frozen Blood.',
    difficulty: 'MEDIUM',
    metric: 'secretsFound',
    target: 3,
    rewardFrostCoins: 210,
    rewardXp: 320
  },
  {
    id: 'wm_s_boss',
    category: 'special',
    title: 'Absolute Zero Conquered',
    desc: 'Defeat the secret boss: THE CRYO OVERLORD.',
    difficulty: 'ELITE',
    metric: 'bossDefeated',
    target: 1,
    rewardFrostCoins: 500,
    rewardXp: 750
  }
];

export const WINTER_SHOP_ITEMS: readonly WinterShopItemDef[] = [
  // Winter Skins
  {
    id: 'ws_skin_frost_reaper',
    category: 'skins',
    name: 'Frost Reaper',
    desc: 'Dark winter combat armor with cyan edge runes for Grim.',
    price: 220,
    accentHex: '#38bdf8',
    secondaryHex: '#0f172a',
    fighterId: 'grim',
    skinId: 'frost_reaper'
  },
  {
    id: 'ws_skin_arctic_phantom',
    category: 'skins',
    name: 'Arctic Phantom',
    desc: 'Silver-black sub-zero stealth suit for Ronin & Wraith.',
    price: 260,
    accentHex: '#bae6fd',
    secondaryHex: '#1e293b',
    fighterId: 'ronin',
    skinId: 'arctic_phantom'
  },
  {
    id: 'ws_skin_glacier_titan',
    category: 'skins',
    name: 'Glacier Titan',
    desc: 'Heavy forged iceplate chassis with metallic silver trim.',
    price: 300,
    accentHex: '#7dd3fc',
    secondaryHex: '#334155',
    fighterId: 'titan',
    skinId: 'glacier_titan'
  },
  {
    id: 'ws_skin_cryo_viper',
    category: 'skins',
    name: 'Cryo Viper',
    desc: 'Tactical winter ops gear with glowing cyan visor trails.',
    price: 240,
    accentHex: '#22d3ee',
    secondaryHex: '#083344',
    fighterId: 'viper',
    skinId: 'cryo_viper'
  },
  // Accessories
  {
    id: 'ws_acc_cryo_halo',
    category: 'accessories',
    name: 'Cryo Visor Halo',
    desc: 'Cool cyan ring accent displayed with your fighter card.',
    price: 120,
    accentHex: '#38bdf8',
    secondaryHex: '#0284c7'
  },
  {
    id: 'ws_acc_frost_core',
    category: 'accessories',
    name: 'Zero-Point Core',
    desc: 'Miniature Frostfall reactor badge for your fighter profile.',
    price: 160,
    accentHex: '#67e8f9',
    secondaryHex: '#0e7490'
  },
  // Victory Animations
  {
    id: 'ws_vic_cryo_shatter',
    category: 'victory',
    name: 'Cryo Shatter Finish',
    desc: 'Frost-ring burst callout banner on every winter victory.',
    price: 180,
    accentHex: '#7dd3fc',
    secondaryHex: '#e0f2fe'
  },
  {
    id: 'ws_vic_abs_zero',
    category: 'victory',
    name: 'Absolute Zero Salute',
    desc: 'High-contrast crystalline ice flare finish.',
    price: 280,
    accentHex: '#bae6fd',
    secondaryHex: '#0284c7',
    requiresBossDefeated: true
  },
  // Profile Decorations
  {
    id: 'ws_prof_breach_emblem',
    category: 'profile',
    name: 'Frozen Breach Emblem',
    desc: 'Official WinterJam 2026–2027 triangular cryo crest.',
    price: 100,
    accentHex: '#38bdf8',
    secondaryHex: '#0f172a'
  },
  {
    id: 'ws_prof_overlord_frame',
    category: 'profile',
    name: 'Overlord Frost Frame',
    desc: 'Gilded metallic silver-cyan border around your Winter Rank.',
    price: 250,
    accentHex: '#e0f2fe',
    secondaryHex: '#0369a1',
    requiresEventLevel: 5
  },
  // Arena Effects
  {
    id: 'ws_arena_blizzard',
    category: 'arena',
    name: 'Sub-Zero Snowfall Boost',
    desc: 'Intensifies drifting snow depth inside Frostfall arena.',
    price: 150,
    accentHex: '#bae6fd',
    secondaryHex: '#0c4a6e'
  },
  {
    id: 'ws_arena_aurora',
    category: 'arena',
    name: 'Aurora Core Pulse',
    desc: 'Enhances cyan reactor glow waves across the abandoned lab.',
    price: 220,
    accentHex: '#22d3ee',
    secondaryHex: '#155e75',
    requiresEventLevel: 4
  },
  // Special Rewards
  {
    id: 'ws_spec_champion_banner',
    category: 'special',
    name: 'Winter Champion Banner',
    desc: 'Exclusive banner for clearing the full Winter Tournament.',
    price: 320,
    accentHex: '#e0f2fe',
    secondaryHex: '#38bdf8',
    requiresTournamentClear: true
  },
  {
    id: 'ws_spec_archive_key',
    category: 'special',
    name: 'Breach Archive Key',
    desc: 'Decrypts Sector 00 classified metadata inside the Hub.',
    price: 140,
    accentHex: '#38bdf8',
    secondaryHex: '#0f172a',
    requiresSecretId: 'sec_01'
  }
];

export const WINTER_PASS_LEVELS: readonly WinterPassLevelDef[] = [
  { level: 1, xpRequired: 0, rewardName: 'Winter Profile Badge', rewardDesc: 'Starter Frost emblem + 50 Frost Coins', rewardFrostCoins: 50, unlockItemId: 'ws_prof_breach_emblem', badgeColor: '#38bdf8' },
  { level: 2, xpRequired: 180, rewardName: '120 Frost Coins', rewardDesc: 'Seasonal currency cache for the Winter Shop.', rewardFrostCoins: 120, badgeColor: '#0ea5e9' },
  { level: 3, xpRequired: 420, rewardName: 'Cryo Visor Halo', rewardDesc: 'Winter accessory unlocked automatically.', rewardFrostCoins: 80, unlockItemId: 'ws_acc_cryo_halo', badgeColor: '#22d3ee' },
  { level: 4, xpRequired: 720, rewardName: 'Cryo Shatter Victory', rewardDesc: 'Exclusive crystalline victory effect.', rewardFrostCoins: 90, unlockItemId: 'ws_vic_cryo_shatter', badgeColor: '#67e8f9' },
  { level: 5, xpRequired: 1100, rewardName: 'Frost Reaper Skin', rewardDesc: 'Winter armor variant for Grim.', rewardFrostCoins: 100, unlockItemId: 'ws_skin_frost_reaper', badgeColor: '#7dd3fc' },
  { level: 6, xpRequired: 1550, rewardName: '200 Frost Coins', rewardDesc: 'Mid-season Frostfall bonus cache.', rewardFrostCoins: 200, badgeColor: '#38bdf8' },
  { level: 7, xpRequired: 2050, rewardName: 'Aurora Core Pulse', rewardDesc: 'Upgraded Frostfall reactor lighting effect.', rewardFrostCoins: 120, unlockItemId: 'ws_arena_aurora', badgeColor: '#22d3ee' },
  { level: 8, xpRequired: 2650, rewardName: 'Arctic Phantom Skin', rewardDesc: 'Silver-black sub-zero combat skin.', rewardFrostCoins: 140, unlockItemId: 'ws_skin_arctic_phantom', badgeColor: '#bae6fd' },
  { level: 9, xpRequired: 3350, rewardName: 'Overlord Frost Frame', rewardDesc: 'Exclusive high-tier profile decoration.', rewardFrostCoins: 180, unlockItemId: 'ws_prof_overlord_frame', badgeColor: '#e0f2fe' },
  { level: 10, xpRequired: 4200, rewardName: 'Frozen Blood Champion', rewardDesc: 'Prestige title + 350 Frost Coins finale cache.', rewardFrostCoins: 350, titleGrant: 'Frozen Blood Champion', badgeColor: '#ffffff' }
];

export const FROZEN_SECRETS: readonly FrozenSecretDef[] = [
  {
    id: 'sec_01',
    code: 'LOG-00A',
    title: 'Frozen Research Document',
    location: 'Event Hub Terminal',
    hint: 'Inspect the encrypted lab log directly in the Hidden tab.',
    documentText: '“Sector 00 sealed on Director’s order. Cryo specimen responds to kinetic impact overhead. Do NOT restore auxiliary power.”',
    rewardFrostCoins: 60,
    rewardXp: 100,
    discoveryMode: 'interactive'
  },
  {
    id: 'sec_02',
    code: 'BRCH-02',
    title: 'Breach Energy Signature',
    location: 'Frozen Breach Node',
    hint: 'Click the glowing cyan Breach anomaly scanner in the Event Hub.',
    documentText: '“Readings spike to -196°C every 90 seconds. The energy signature is identical to a fighter’s Overdrive surge.”',
    rewardFrostCoins: 75,
    rewardXp: 120,
    discoveryMode: 'interactive'
  },
  {
    id: 'sec_03',
    code: 'CHMB-03',
    title: 'Locked Research Chamber',
    location: 'Frostfall Arena',
    hint: 'Win a match inside Frostfall: The Abandoned Facility.',
    documentText: '“Behind bulkhead C4 lies a cryogenic sarcophagus ringed with glowing conduits. Frost cracked the glass from the inside.”',
    rewardFrostCoins: 90,
    rewardXp: 150,
    discoveryMode: 'gameplay'
  },
  {
    id: 'sec_04',
    code: 'REF-04',
    title: 'Hidden Fighter Reference',
    location: 'Seasonal Track',
    hint: 'Reach Frozen Blood Event Level 2.',
    documentText: '“Subject Zero was originally registered in the pit under a redacted name before vanishing during the blackout tournament.”',
    rewardFrostCoins: 90,
    rewardXp: 150,
    discoveryMode: 'gameplay'
  },
  {
    id: 'sec_05',
    code: 'CORE-05',
    title: 'Sub-Zero Energy Core',
    location: 'Winter Tournament',
    hint: 'Clear both Round 1 Frozen Qualifiers bouts.',
    documentText: '“Two coolant pillars stabilize the chamber. Shattering the breach resonance awakens the vault guardian.”',
    rewardFrostCoins: 110,
    rewardXp: 180,
    discoveryMode: 'gameplay'
  },
  {
    id: 'sec_06',
    code: 'ZERO-06',
    title: 'Cryo Overlord Blueprint',
    location: 'Absolute Zero Encounter',
    hint: 'Defeat The Cryo Overlord secret boss.',
    documentText: '“Design complete. Armor woven with liquid-nitrogen fins. Verdict: unstoppable unless challenged with relentless blood heat.”',
    rewardFrostCoins: 180,
    rewardXp: 260,
    discoveryMode: 'gameplay'
  }
];

export function getWinterDateKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

export function getWinterWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createDefaultFrozenBloodState(now = new Date()): FrozenBloodState {
  return {
    version: 1,
    eventId: FROZEN_BLOOD_EVENT_ID,
    introSeen: false,
    frostCoins: 0,
    totalFrostCoinsEarned: 0,
    eventXp: 0,
    eventWins: 0,
    dailyDateKey: getWinterDateKey(now),
    weeklyKey: getWinterWeekKey(now),
    dailyProgress: {},
    weeklyProgress: {},
    specialProgress: {},
    claimedMissions: [],
    claimedPassLevels: [],
    ownedShopItems: [],
    equippedCosmetics: {
      accessory: '',
      victory: '',
      profile: '',
      arena: '',
      title: 'Pit Contender'
    },
    tournamentClearedBouts: [],
    tournamentCompletedCount: 0,
    bossDefeatedCount: 0,
    discoveredSecrets: [],
    claimedRewardsLog: [],
    lastUpdatedAt: now.getTime()
  };
}

export function normalizeFrozenBloodState(raw: unknown, now = new Date()): FrozenBloodState {
  const def = createDefaultFrozenBloodState(now);
  if (!raw || typeof raw !== 'object') return def;
  const src = raw as Partial<FrozenBloodState>;
  const todayKey = getWinterDateKey(now);
  const weekKey = getWinterWeekKey(now);
  const isSameDay = src.dailyDateKey === todayKey;
  const isSameWeek = src.weeklyKey === weekKey;

  const dailyIds = new Set(WINTER_MISSIONS.filter((m) => m.category === 'daily').map((m) => m.id));
  const weeklyIds = new Set(WINTER_MISSIONS.filter((m) => m.category === 'weekly').map((m) => m.id));
  const prevClaimed = Array.isArray(src.claimedMissions) ? src.claimedMissions.filter((id) => typeof id === 'string') : [];
  const keptClaimed = prevClaimed.filter((id) => {
    if (dailyIds.has(id)) return isSameDay;
    if (weeklyIds.has(id)) return isSameWeek;
    return true;
  });

  return {
    version: 1,
    eventId: FROZEN_BLOOD_EVENT_ID,
    introSeen: Boolean(src.introSeen),
    frostCoins: Number.isFinite(src.frostCoins) ? Math.max(0, Math.floor(src.frostCoins!)) : 0,
    totalFrostCoinsEarned: Number.isFinite(src.totalFrostCoinsEarned) ? Math.max(0, Math.floor(src.totalFrostCoinsEarned!)) : 0,
    eventXp: Number.isFinite(src.eventXp) ? Math.max(0, Math.floor(src.eventXp!)) : 0,
    eventWins: Number.isFinite(src.eventWins) ? Math.max(0, Math.floor(src.eventWins!)) : 0,
    dailyDateKey: todayKey,
    weeklyKey: weekKey,
    dailyProgress: isSameDay && src.dailyProgress && typeof src.dailyProgress === 'object' ? { ...src.dailyProgress } : {},
    weeklyProgress: isSameWeek && src.weeklyProgress && typeof src.weeklyProgress === 'object' ? { ...src.weeklyProgress } : {},
    specialProgress: src.specialProgress && typeof src.specialProgress === 'object' ? { ...src.specialProgress } : {},
    claimedMissions: Array.from(new Set(keptClaimed)),
    claimedPassLevels: Array.isArray(src.claimedPassLevels)
      ? Array.from(new Set(src.claimedPassLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= 10)))
      : [],
    ownedShopItems: Array.isArray(src.ownedShopItems)
      ? Array.from(new Set(src.ownedShopItems.filter((id) => typeof id === 'string')))
      : [],
    equippedCosmetics: {
      accessory: src.equippedCosmetics?.accessory || '',
      victory: src.equippedCosmetics?.victory || '',
      profile: src.equippedCosmetics?.profile || '',
      arena: src.equippedCosmetics?.arena || '',
      title: src.equippedCosmetics?.title || 'Pit Contender'
    },
    tournamentClearedBouts: Array.isArray(src.tournamentClearedBouts)
      ? Array.from(new Set(src.tournamentClearedBouts.filter((id) => typeof id === 'string')))
      : [],
    tournamentCompletedCount: Number.isFinite(src.tournamentCompletedCount) ? Math.max(0, Math.floor(src.tournamentCompletedCount!)) : 0,
    bossDefeatedCount: Number.isFinite(src.bossDefeatedCount) ? Math.max(0, Math.floor(src.bossDefeatedCount!)) : 0,
    discoveredSecrets: Array.isArray(src.discoveredSecrets)
      ? Array.from(new Set(src.discoveredSecrets.filter((id) => typeof id === 'string')))
      : [],
    claimedRewardsLog: Array.isArray(src.claimedRewardsLog)
      ? Array.from(new Set(src.claimedRewardsLog.filter((id) => typeof id === 'string'))).slice(-120)
      : [],
    lastUpdatedAt: Number.isFinite(src.lastUpdatedAt) ? src.lastUpdatedAt! : now.getTime()
  };
}

export function getWinterLevelFromXp(xp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
  progressRatio: number;
  isMax: boolean;
} {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  let cur = WINTER_PASS_LEVELS[0];
  for (const lvl of WINTER_PASS_LEVELS) {
    if (safeXp >= lvl.xpRequired) cur = lvl;
  }
  const next = WINTER_PASS_LEVELS.find((l) => l.level === cur.level + 1);
  if (!next) {
    return { level: cur.level, currentXp: safeXp, nextLevelXp: cur.xpRequired, progressRatio: 1, isMax: true };
  }
  const span = Math.max(1, next.xpRequired - cur.xpRequired);
  const ratio = Math.max(0, Math.min(1, (safeXp - cur.xpRequired) / span));
  return { level: cur.level, currentXp: safeXp, nextLevelXp: next.xpRequired, progressRatio: ratio, isMax: false };
}

export function getWinterMissionProgress(state: FrozenBloodState, def: WinterMissionDef): number {
  if (def.category === 'daily') return Math.min(def.target, Math.max(0, state.dailyProgress[def.metric] || 0));
  if (def.category === 'weekly') return Math.min(def.target, Math.max(0, state.weeklyProgress[def.metric] || 0));
  if (def.metric === 'cosmeticUnlocked') return Math.min(def.target, state.ownedShopItems.length);
  if (def.metric === 'secretsFound') return Math.min(def.target, state.discoveredSecrets.length);
  if (def.metric === 'bossDefeated') return Math.min(def.target, state.bossDefeatedCount);
  if (def.metric === 'tournamentCleared') return Math.min(def.target, state.tournamentCompletedCount);
  return Math.min(def.target, Math.max(0, state.specialProgress[def.metric] || 0));
}

export function recordWinterMatchEvent(
  state: FrozenBloodState,
  event: {
    won: boolean;
    arenaId: string;
    comboCount4Plus: number;
    isWinterBout?: boolean;
    isEliteBout?: boolean;
    isBossBout?: boolean;
    survivalWave?: number;
    tournamentBoutId?: string;
    tournamentCompleted?: boolean;
  }
): { nextState: FrozenBloodState; frostCoinsEarned: number; xpEarned: number; leveledUpTo: number | null; newlyDiscoveredSecrets: string[] } {
  const prevLvl = getWinterLevelFromXp(state.eventXp).level;
  const next: FrozenBloodState = {
    ...state,
    dailyProgress: { ...state.dailyProgress },
    weeklyProgress: { ...state.weeklyProgress },
    specialProgress: { ...state.specialProgress },
    tournamentClearedBouts: state.tournamentClearedBouts.slice(),
    discoveredSecrets: state.discoveredSecrets.slice(),
    lastUpdatedAt: Date.now()
  };

  next.dailyProgress.matches = (next.dailyProgress.matches || 0) + 1;
  next.weeklyProgress.matches = (next.weeklyProgress.matches || 0) + 1;

  if (event.comboCount4Plus > 0) {
    next.dailyProgress.combos4 = (next.dailyProgress.combos4 || 0) + event.comboCount4Plus;
  }

  let frostCoinsEarned = 18;
  let xpEarned = 35;

  if (event.won) {
    next.eventWins += 1;
    next.dailyProgress.wins = (next.dailyProgress.wins || 0) + 1;
    next.weeklyProgress.wins = (next.weeklyProgress.wins || 0) + 1;
    frostCoinsEarned += event.arenaId === 'frostfall' ? 32 : 20;
    xpEarned += event.arenaId === 'frostfall' ? 60 : 40;

    if (event.arenaId === 'frostfall') {
      next.dailyProgress.frostfallWins = (next.dailyProgress.frostfallWins || 0) + 1;
    }
    if (event.isEliteBout) {
      next.weeklyProgress.eliteWins = (next.weeklyProgress.eliteWins || 0) + 1;
      next.specialProgress.eliteWins = (next.specialProgress.eliteWins || 0) + 1;
    }
    if (event.tournamentBoutId && !next.tournamentClearedBouts.includes(event.tournamentBoutId)) {
      next.tournamentClearedBouts.push(event.tournamentBoutId);
    }
    if (event.tournamentCompleted) {
      next.tournamentCompletedCount += 1;
      next.weeklyProgress.tournamentCleared = (next.weeklyProgress.tournamentCleared || 0) + 1;
    }
    if (event.isBossBout) {
      next.bossDefeatedCount += 1;
    }
  }

  if ((event.survivalWave || 0) >= 3) {
    next.weeklyProgress.survivalWave3 = Math.max(next.weeklyProgress.survivalWave3 || 0, 1);
  }

  next.frostCoins += frostCoinsEarned;
  next.totalFrostCoinsEarned += frostCoinsEarned;
  next.eventXp += xpEarned;

  const newlyDiscoveredSecrets: string[] = [];
  const trySecret = (secretId: string) => {
    if (!next.discoveredSecrets.includes(secretId)) {
      const def = FROZEN_SECRETS.find((s) => s.id === secretId);
      if (def) {
        next.discoveredSecrets.push(secretId);
        next.frostCoins += def.rewardFrostCoins;
        next.totalFrostCoinsEarned += def.rewardFrostCoins;
        next.eventXp += def.rewardXp;
        frostCoinsEarned += def.rewardFrostCoins;
        xpEarned += def.rewardXp;
        newlyDiscoveredSecrets.push(secretId);
      }
    }
  };

  if (event.won && event.arenaId === 'frostfall') trySecret('sec_03');
  if (getWinterLevelFromXp(next.eventXp).level >= 2) trySecret('sec_04');
  if (next.tournamentClearedBouts.includes('wt_r1_1') && next.tournamentClearedBouts.includes('wt_r1_2')) {
    trySecret('sec_05');
  }
  if (event.won && event.isBossBout) trySecret('sec_06');

  const newLvl = getWinterLevelFromXp(next.eventXp).level;
  return {
    nextState: next,
    frostCoinsEarned,
    xpEarned,
    leveledUpTo: newLvl > prevLvl ? newLvl : null,
    newlyDiscoveredSecrets
  };
}

export function claimWinterMissionReward(
  state: FrozenBloodState,
  missionId: string
): { ok: boolean; reason?: string; nextState: FrozenBloodState; frostCoinsGranted: number; xpGranted: number } {
  const def = WINTER_MISSIONS.find((m) => m.id === missionId);
  if (!def) return { ok: false, reason: 'Mission not found.', nextState: state, frostCoinsGranted: 0, xpGranted: 0 };
  if (state.claimedMissions.includes(missionId)) {
    return { ok: false, reason: 'Already claimed.', nextState: state, frostCoinsGranted: 0, xpGranted: 0 };
  }
  const prog = getWinterMissionProgress(state, def);
  if (prog < def.target) {
    return { ok: false, reason: 'Objective incomplete.', nextState: state, frostCoinsGranted: 0, xpGranted: 0 };
  }
  const nextState: FrozenBloodState = {
    ...state,
    frostCoins: state.frostCoins + def.rewardFrostCoins,
    totalFrostCoinsEarned: state.totalFrostCoinsEarned + def.rewardFrostCoins,
    eventXp: state.eventXp + def.rewardXp,
    claimedMissions: [...state.claimedMissions, missionId],
    claimedRewardsLog: [...state.claimedRewardsLog, `mission:${missionId}:${state.dailyDateKey}`].slice(-120),
    lastUpdatedAt: Date.now()
  };
  return { ok: true, nextState, frostCoinsGranted: def.rewardFrostCoins, xpGranted: def.rewardXp };
}

export function claimWinterPassLevelReward(
  state: FrozenBloodState,
  level: number
): { ok: boolean; reason?: string; nextState: FrozenBloodState; frostCoinsGranted: number } {
  const def = WINTER_PASS_LEVELS.find((l) => l.level === level);
  if (!def) return { ok: false, reason: 'Level not found.', nextState: state, frostCoinsGranted: 0 };
  if (state.claimedPassLevels.includes(level)) {
    return { ok: false, reason: 'Already claimed.', nextState: state, frostCoinsGranted: 0 };
  }
  const curLevel = getWinterLevelFromXp(state.eventXp).level;
  if (curLevel < level) {
    return { ok: false, reason: `Reach Event Level ${level} first.`, nextState: state, frostCoinsGranted: 0 };
  }
  const owned = new Set(state.ownedShopItems);
  if (def.unlockItemId) owned.add(def.unlockItemId);
  const equipped = { ...state.equippedCosmetics };
  if (def.titleGrant) equipped.title = def.titleGrant;
  const nextState: FrozenBloodState = {
    ...state,
    frostCoins: state.frostCoins + def.rewardFrostCoins,
    totalFrostCoinsEarned: state.totalFrostCoinsEarned + def.rewardFrostCoins,
    claimedPassLevels: [...state.claimedPassLevels, level],
    ownedShopItems: Array.from(owned),
    equippedCosmetics: equipped,
    claimedRewardsLog: [...state.claimedRewardsLog, `pass:${level}`].slice(-120),
    lastUpdatedAt: Date.now()
  };
  return { ok: true, nextState, frostCoinsGranted: def.rewardFrostCoins };
}

export function isShopItemRequirementMet(state: FrozenBloodState, item: WinterShopItemDef): { met: boolean; label: string } {
  if (item.requiresBossDefeated && state.bossDefeatedCount <= 0) {
    return { met: false, label: 'Defeat The Cryo Overlord' };
  }
  if (item.requiresTournamentClear && state.tournamentCompletedCount <= 0) {
    return { met: false, label: 'Complete Winter Tournament' };
  }
  if (item.requiresEventLevel && getWinterLevelFromXp(state.eventXp).level < item.requiresEventLevel) {
    return { met: false, label: `Reach Event Level ${item.requiresEventLevel}` };
  }
  if (item.requiresSecretId && !state.discoveredSecrets.includes(item.requiresSecretId)) {
    return { met: false, label: 'Discover Frozen Research Log' };
  }
  return { met: true, label: '' };
}

export function purchaseWinterShopItem(
  state: FrozenBloodState,
  itemId: string
): { ok: boolean; reason?: string; nextState: FrozenBloodState } {
  const item = WINTER_SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'Item not found.', nextState: state };
  if (state.ownedShopItems.includes(itemId)) {
    return { ok: false, reason: 'Already owned.', nextState: state };
  }
  const req = isShopItemRequirementMet(state, item);
  if (!req.met) return { ok: false, reason: req.label, nextState: state };
  if (state.frostCoins < item.price) {
    return { ok: false, reason: `Need ${item.price - state.frostCoins} more Frost Coins.`, nextState: state };
  }
  const nextState: FrozenBloodState = {
    ...state,
    frostCoins: Math.max(0, state.frostCoins - item.price),
    ownedShopItems: [...state.ownedShopItems, itemId],
    claimedRewardsLog: [...state.claimedRewardsLog, `shop:${itemId}`].slice(-120),
    lastUpdatedAt: Date.now()
  };
  return { ok: true, nextState };
}

export function discoverFrozenSecret(
  state: FrozenBloodState,
  secretId: string
): { ok: boolean; alreadyFound?: boolean; nextState: FrozenBloodState; frostCoinsGranted: number; xpGranted: number } {
  const def = FROZEN_SECRETS.find((s) => s.id === secretId);
  if (!def) return { ok: false, nextState: state, frostCoinsGranted: 0, xpGranted: 0 };
  if (state.discoveredSecrets.includes(secretId)) {
    return { ok: false, alreadyFound: true, nextState: state, frostCoinsGranted: 0, xpGranted: 0 };
  }
  const special = { ...state.specialProgress };
  if (secretId === 'sec_02') {
    special.breachDiscovered = 1;
  }
  const nextState: FrozenBloodState = {
    ...state,
    frostCoins: state.frostCoins + def.rewardFrostCoins,
    totalFrostCoinsEarned: state.totalFrostCoinsEarned + def.rewardFrostCoins,
    eventXp: state.eventXp + def.rewardXp,
    specialProgress: special,
    discoveredSecrets: [...state.discoveredSecrets, secretId],
    claimedRewardsLog: [...state.claimedRewardsLog, `secret:${secretId}`].slice(-120),
    lastUpdatedAt: Date.now()
  };
  return { ok: true, nextState, frostCoinsGranted: def.rewardFrostCoins, xpGranted: def.rewardXp };
}

export function isCryoOverlordUnlocked(state: FrozenBloodState): {
  unlocked: boolean;
  checks: Array<{ label: string; done: boolean }>;
} {
  const tourneyDone = state.tournamentCompletedCount > 0 || state.tournamentClearedBouts.includes('wt_final');
  const breachFound = state.discoveredSecrets.includes('sec_02');
  const secretsOk = state.discoveredSecrets.length >= 2;
  const missionsOk = state.claimedMissions.length >= 2 || state.eventWins >= 4;
  return {
    unlocked: tourneyDone || (breachFound && secretsOk && missionsOk),
    checks: [
      { label: 'Complete the Winter Tournament', done: tourneyDone },
      { label: 'OR: Discover the Frozen Breach (Hidden Tab)', done: breachFound },
      { label: 'AND: Uncover 2+ Hidden Secrets', done: secretsOk },
      { label: 'AND: Win 4 Event Fights or Claim 2 Missions', done: missionsOk }
    ]
  };
}

export function evaluateCryoBossPhase(hpRatio: number): WinterBossPhase {
  if (hpRatio <= 0.33) return 3;
  if (hpRatio <= 0.66) return 2;
  return 1;
}

export function getWinterEventCompletionPercent(state: FrozenBloodState): number {
  const tourneyPct = Math.min(1, state.tournamentClearedBouts.length / WINTER_TOURNAMENT_BOUTS.length);
  const secretsPct = Math.min(1, state.discoveredSecrets.length / FROZEN_SECRETS.length);
  const passPct = Math.min(1, getWinterLevelFromXp(state.eventXp).level / WINTER_PASS_LEVELS.length);
  const bossPct = state.bossDefeatedCount > 0 ? 1 : 0;
  return Math.round(((tourneyPct * 0.35) + (secretsPct * 0.25) + (passPct * 0.25) + (bossPct * 0.15)) * 100);
}

export function buildLocalWinterLeaderboard(state: FrozenBloodState, playerName: string): WinterLeaderboardRow[] {
  return [
    {
      rank: 1,
      name: playerName || 'CONTENDER',
      eventWins: state.eventWins,
      tournamentProgress: `${Math.min(WINTER_TOURNAMENT_BOUTS.length, state.tournamentClearedBouts.length)}/${WINTER_TOURNAMENT_BOUTS.length}`,
      eventXp: state.eventXp,
      totalFrostCoins: state.totalFrostCoinsEarned,
      title: state.equippedCosmetics.title || 'Pit Contender',
      isCurrentPlayer: true
    }
  ];
}

export function getWinterCountdownLabel(nowMs = Date.now()): string {
  const endMs = Date.parse(FROZEN_BLOOD_END_ISO);
  const diff = Math.max(0, endMs - nowMs);
  if (diff <= 0) return 'EVENT CONCLUDED';
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${days}D ${String(hours).padStart(2, '0')}H ${String(mins).padStart(2, '0')}M`;
}
