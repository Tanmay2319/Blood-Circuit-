import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceTournamentMatch,
  ARCADE_LADDER,
  ARENAS,
  applyGuardDamage,
  BOSS_PHASE2_HP_RATIO,
  calculateMatchReward,
  calculateStrikeDamage,
  canTagSwap,
  claimDailyBounty,
  classifyFinishType,
  COMBO_TRIALS,
  computeBoomerangOffset,
  computeDynamicCamera,
  computeFissurePillarX,
  computeJugglePhysics,
  computeParabolicArcPoint,
  computeVortexPullVelocity,
  createDefaultCareer,
  createDefaultCosmetics,
  createDefaultDailyState,
  createTagTeam,
  createTournamentBracket,
  evaluateGroundBounce,
  evaluateTrialStep,
  evaluateWallBreak,
  evaluateWallSplat,
  findNextAliveTagSlot,
  formatFrameAdvantage,
  getComboGrade,
  getComboScaling,
  getCurrentTournamentMatch,
  getDailyBountiesForDate,
  getDailyBountyKey,
  getDefaultModifiers,
  getPhysicsMultipliers,
  getSurvivalHealAmount,
  getSurvivalWaveConfig,
  getWinRate,
  isPerfectParry,
  isRageActive,
  isSurvivalBossWave,
  isTagTeamDefeated,
  KO_VFX_STYLES,
  PARRY_WINDOW_FRAMES,
  purchaseCosmetic,
  recordMatchToCareer,
  resolveSkinPalette,
  shouldTriggerBossPhase2,
  swapTagActive,
  tickTagRecovery,
  TROPHIES,
  WALL_BREAK_BONUS_DAMAGE,
  WALL_MAX_HEALTH,
  WEAPON_AURAS
} from './combatMath';

test('combo scaling decreases smoothly and respects floor', () => {
  assert.equal(getComboScaling(1, false), 1);
  assert.equal(getComboScaling(2, false), 0.92);
  assert.equal(getComboScaling(3, false), 0.84);
  assert.equal(getComboScaling(20, false), 0.35);
  assert.equal(getComboScaling(20, true), 0.5);
});

test('perfect parry negates damage and grants defender meter', () => {
  assert.equal(isPerfectParry(1, true), true);
  assert.equal(isPerfectParry(PARRY_WINDOW_FRAMES, true), true);
  assert.equal(isPerfectParry(PARRY_WINDOW_FRAMES + 1, true), false);
  assert.equal(isPerfectParry(2, false), false);

  const res = calculateStrikeDamage({
    baseDamage: 120,
    comboHits: 1,
    isCounterHit: false,
    isBlocked: true,
    isParry: true,
    isSpecial: false,
    isGuardBreakPunish: false
  });
  assert.equal(res.damage, 0);
  assert.equal(res.guardDamage, 0);
  assert.equal(res.meterDefender, 22);
});

test('counter hit amplifies damage and adds hitstop bonus', () => {
  const normal = calculateStrikeDamage({
    baseDamage: 100,
    comboHits: 1,
    isCounterHit: false,
    isBlocked: false,
    isParry: false,
    isSpecial: false,
    isGuardBreakPunish: false
  });
  const counter = calculateStrikeDamage({
    baseDamage: 100,
    comboHits: 1,
    isCounterHit: true,
    isBlocked: false,
    isParry: false,
    isSpecial: false,
    isGuardBreakPunish: false
  });
  assert.equal(normal.damage, 100);
  assert.equal(counter.damage, 120);
  assert.equal(counter.hitstopBonus, 4);
});

test('guard break triggers when guard reaches zero', () => {
  const step1 = applyGuardDamage(20, 15);
  assert.equal(step1.nextGuard, 5);
  assert.equal(step1.broken, false);

  const step2 = applyGuardDamage(5, 18);
  assert.equal(step2.nextGuard, 0);
  assert.equal(step2.broken, true);
});

test('combo grade ranks escalate properly', () => {
  assert.equal(getComboGrade(1), 'D');
  assert.equal(getComboGrade(3), 'C');
  assert.equal(getComboGrade(5), 'A');
  assert.equal(getComboGrade(7), 'S');
  assert.equal(getComboGrade(12), 'SSS');
});

test('Rage Overdrive boosts damage and meter under 28% HP and One-Hit mode deals lethal damage', () => {
  assert.equal(isRageActive(500, 1650), false);
  assert.equal(isRageActive(400, 1650), true);
  assert.equal(isRageActive(0, 1650), false);

  const rageHit = calculateStrikeDamage({
    baseDamage: 100,
    comboHits: 1,
    isCounterHit: false,
    isBlocked: false,
    isParry: false,
    isSpecial: false,
    isGuardBreakPunish: false,
    isRageActive: true
  });
  assert.equal(rageHit.damage, 118);
  assert.ok(rageHit.hitstopBonus >= 2);

  const oneHit = calculateStrikeDamage({
    baseDamage: 45,
    comboHits: 1,
    isCounterHit: false,
    isBlocked: false,
    isParry: false,
    isSpecial: false,
    isGuardBreakPunish: false,
    isOneHitMode: true
  });
  assert.equal(oneHit.damage, 9999);
});

test('modifiers physics scaling and corner wall-break trigger correctly', () => {
  const base = getDefaultModifiers();
  assert.equal(getPhysicsMultipliers(base).gravityMult, 1);
  const modded = getPhysicsMultipliers({ turbo: true, lowGravity: true, oneHit: false, hazardsEnabled: false });
  assert.equal(modded.gravityMult, 0.58);
  assert.equal(modded.speedMult, 1.32);

  const mid = evaluateWallBreak({ currentWallHealth: WALL_MAX_HEALTH, impactDamage: 180, atCorner: false, isHeavyOrSpecial: true, alreadyBrokenThisRound: false });
  assert.equal(mid.triggered, false);

  const shatter = evaluateWallBreak({ currentWallHealth: 90, impactDamage: 120, atCorner: true, isHeavyOrSpecial: true, alreadyBrokenThisRound: false });
  assert.equal(shatter.triggered, true);
  assert.equal(shatter.bonusDamage, WALL_BREAK_BONUS_DAMAGE);

  const blockedRepeat = evaluateWallBreak({ currentWallHealth: 90, impactDamage: 120, atCorner: true, isHeavyOrSpecial: true, alreadyBrokenThisRound: true });
  assert.equal(blockedRepeat.triggered, false);
});

test('Arcade Ladder, Survival wave scaling, Skin Palettes, and Finish classification work deterministically', () => {
  assert.equal(ARCADE_LADDER.length, 6);
  assert.equal(ARCADE_LADDER[5].isBoss, true);
  assert.equal(ARCADE_LADDER[5].hpMult > 1.2, true);

  const w1 = getSurvivalWaveConfig(1);
  const w7 = getSurvivalWaveConfig(7);
  assert.equal(w1.difficulty, 'normal');
  assert.equal(w7.difficulty, 'psycho');
  assert.ok(w7.hpMult > w1.hpMult);
  assert.ok(getSurvivalHealAmount(1600, 1) > getSurvivalHealAmount(1600, 8));

  const classic = resolveSkinPalette('#dc2626', '#4d8a3c', 'classic');
  const frost = resolveSkinPalette('#dc2626', '#4d8a3c', 'frost');
  assert.equal(classic.color, '#dc2626');
  assert.notEqual(frost.color, '#dc2626');

  assert.equal(classifyFinishType({ winnerHp: 1500, winnerMaxHp: 1500, isWallBreakKill: false, isOverdriveKill: false, isBrutalSpecialOrHeavy: true }), 'PERFECT');
  assert.equal(classifyFinishType({ winnerHp: 500, winnerMaxHp: 1500, isWallBreakKill: true, isOverdriveKill: false, isBrutalSpecialOrHeavy: true }), 'WALL_BREAK');
  assert.equal(classifyFinishType({ winnerHp: 200, winnerMaxHp: 1500, isWallBreakKill: false, isOverdriveKill: true, isBrutalSpecialOrHeavy: true }), 'OVERDRIVE');
  assert.equal(formatFrameAdvantage(5), '+5');
  assert.equal(formatFrameAdvantage(-3), '-3');
});

test('career stats record matches, evaluate trophies, and ignore training mode', () => {
  const start = createDefaultCareer();
  const tr = recordMatchToCareer(start, {
    mode: 'training',
    arenaName: 'No Mercy Pit',
    p1Fighter: 'RAZOR',
    p2Fighter: 'BUTCHER',
    score: '0 - 0',
    maxCombo: 9,
    won: true,
    finishType: 'KO'
  });
  assert.equal(tr.nextCareer.totals.wins, 0);
  assert.equal(tr.newTrophies.length, 0);

  const real = recordMatchToCareer(
    start,
    {
      mode: 'arcade',
      arenaName: 'Deadfall Roof',
      p1Fighter: 'RAZOR',
      p2Fighter: 'OVERLORD',
      score: '2 - 0',
      maxCombo: 10,
      won: true,
      finishType: 'OVERDRIVE'
    },
    { arcadeClear: true, overdriveWin: true, parries: 5, usedModifier: true, winStreak: 3, nowTs: 1000 }
  );
  assert.equal(real.nextCareer.totals.wins, 1);
  assert.equal(getWinRate(real.nextCareer.totals), 100);
  assert.equal(real.nextCareer.matchHistory.length, 1);
  const ids = new Set(real.newTrophies.map((t) => t.id));
  assert.ok(ids.has('first_blood'));
  assert.ok(ids.has('arcade_clear'));
  assert.ok(ids.has('combo_sss'));
  assert.ok(ids.has('parry_master'));
  assert.ok(ids.has('overdrive_win'));
  assert.ok(ids.has('modifier_win'));
  assert.equal(TROPHIES.length, 15);
});

test('match reward grants bonuses for streaks, boss clears, survival waves, and AI wins only', () => {
  const local = calculateMatchReward({
    isAI: false,
    won: true,
    difficulty: 'psycho',
    unlimitedRounds: false,
    winDelta: 2,
    perfectRounds: 2,
    maxCombo: 8,
    winStreak: 4
  });
  assert.equal(local.total, 0);

  const bossWin = calculateMatchReward({
    isAI: true,
    won: true,
    difficulty: 'psycho',
    unlimitedRounds: false,
    winDelta: 2,
    perfectRounds: 1,
    maxCombo: 6,
    winStreak: 3,
    isBossClear: true
  });
  assert.equal(bossWin.base, 450);
  assert.equal(bossWin.total, 545);

  const surv = calculateMatchReward({
    isAI: true,
    won: false,
    difficulty: 'hard',
    unlimitedRounds: false,
    winDelta: 0,
    perfectRounds: 0,
    maxCombo: 4,
    winStreak: 0,
    survivalWave: 6
  });
  assert.equal(surv.base, 270);
});

test('dynamic camera zooms in on close combat and stays inside arena bounds', () => {
  const far = computeDynamicCamera({
    p1x: 150,
    p1y: 610,
    p2x: 1120,
    p2y: 610,
    canvasW: 1280,
    canvasH: 720,
    groundY: 610,
    specialActive: false,
    koActive: false
  });
  const close = computeDynamicCamera({
    p1x: 560,
    p1y: 610,
    p2x: 680,
    p2y: 610,
    canvasW: 1280,
    canvasH: 720,
    groundY: 610,
    specialActive: false,
    koActive: false
  });
  const ko = computeDynamicCamera({
    p1x: 80,
    p1y: 610,
    p2x: 120,
    p2y: 610,
    canvasW: 1280,
    canvasH: 720,
    groundY: 610,
    specialActive: false,
    koActive: true
  });

  assert.equal(far.zoom, 1);
  assert.ok(close.zoom > 1.05);
  assert.equal(ko.zoom, 1.24);
  const halfW = 1280 / (2 * ko.zoom);
  assert.ok(ko.cx >= halfW - 0.1);
  assert.equal(ARENAS.length, 7);
});

test('juggle scaling, ground bounce, and wall-splat obey anti-infinite caps', () => {
  const launch = computeJugglePhysics({ airHits: 0, baseVy: 12, baseGravity: 1, isLauncher: true });
  assert.equal(launch.vy, 15.8);
  assert.equal(launch.dropped, false);

  const late = computeJugglePhysics({ airHits: 9, baseVy: 12, baseGravity: 1 });
  assert.equal(late.dropped, true);
  assert.ok(late.gravityScale > 1.5);

  const gb1 = evaluateGroundBounce({ airborne: true, vy: 5, isDownSlam: true, alreadyBouncedThisCombo: false });
  assert.equal(gb1.triggered, true);
  assert.ok(gb1.bounceVy >= 10.5);
  const gb2 = evaluateGroundBounce({ airborne: true, vy: 5, isDownSlam: true, alreadyBouncedThisCombo: true });
  assert.equal(gb2.triggered, false);

  const ws1 = evaluateWallSplat({ atCorner: true, isHeavyOrSpecial: true, alreadySplattedThisCombo: false, alreadyBrokenThisRound: false });
  assert.equal(ws1.triggered, true);
  const ws2 = evaluateWallSplat({ atCorner: true, isHeavyOrSpecial: true, alreadySplattedThisCombo: true, alreadyBrokenThisRound: false });
  assert.equal(ws2.triggered, false);

  const badInput = computeJugglePhysics({ airHits: Number.NaN, baseVy: Number.NaN, baseGravity: 1 });
  assert.equal(Number.isFinite(badInput.vy), true);
  assert.equal(Number.isFinite(badInput.gravityScale), true);
  assert.equal(badInput.dropped, false);
});

test('Boss Phase-2 triggers once at 50% HP and survival boss waves fall every 3 waves', () => {
  assert.equal(BOSS_PHASE2_HP_RATIO, 0.5);
  assert.equal(shouldTriggerBossPhase2(900, 1600, false, true), false);
  assert.equal(shouldTriggerBossPhase2(790, 1600, false, true), true);
  assert.equal(shouldTriggerBossPhase2(400, 1600, true, true), false);
  assert.equal(shouldTriggerBossPhase2(400, 1600, false, false), false);
  assert.equal(isSurvivalBossWave(2), false);
  assert.equal(isSurvivalBossWave(3), true);
  assert.equal(isSurvivalBossWave(6), true);
});

test('3v3 tag team recovery, swaps, KO defeat detection work deterministically', () => {
  let team = createTagTeam([0, 1, 2], [1000, 1000, 1000]);
  team.slots[1].hp = 600;
  team.slots[1].redHp = 820;
  team = tickTagRecovery(team, 1.0);
  assert.ok(team.slots[1].hp > 600 && team.slots[1].hp <= 820);
  assert.equal(canTagSwap(team, 1), true);
  assert.equal(canTagSwap(team, 0), false);
  const sw = swapTagActive(team, 1);
  assert.equal(sw.swapped, true);
  assert.equal(sw.nextTeam.activeIdx, 1);
  assert.equal(canTagSwap(sw.nextTeam, 2), false); // on cooldown

  const dying = { ...sw.nextTeam, slots: [{ ...sw.nextTeam.slots[0], ko: true, hp: 0 }, { ...sw.nextTeam.slots[1], ko: true, hp: 0 }, { ...sw.nextTeam.slots[2], ko: false, hp: 500 }] as typeof team.slots };
  assert.equal(findNextAliveTagSlot(dying), 2);
  assert.equal(isTagTeamDefeated(dying), false);
  dying.slots[2].ko = true;
  dying.slots[2].hp = 0;
  assert.equal(isTagTeamDefeated(dying), true);
});

test('8-fighter tournament bracket advances QF -> SF -> GF -> Champion', () => {
  let br = createTournamentBracket(16, 4, false);
  assert.equal(br.matches.length, 7);
  assert.equal(getCurrentTournamentMatch(br)?.id, 'QF1');
  for (let i = 0; i < 7; i++) {
    br = advanceTournamentMatch(br, 'A');
  }
  assert.equal(br.championFighterIdx, 4);
  assert.equal(br.championIsPlayer, true);
  assert.equal(getCurrentTournamentMatch(br), null);
});

test('combo trials evaluate step sequences and completion cleanly', () => {
  const rush = COMBO_TRIALS[0];
  const s1 = evaluateTrialStep(rush, 0, 'LIGHT', 1);
  assert.equal(s1.nextStep, 1);
  const s2 = evaluateTrialStep(rush, 1, 'LIGHT', 2);
  assert.equal(s2.nextStep, 2);
  const s3 = evaluateTrialStep(rush, 2, 'HEAVY', 3);
  assert.equal(s3.completed, true);
});

test('daily bounties are deterministic per date and claim once', () => {
  const key = getDailyBountyKey(new Date('2026-12-22T12:00:00Z'));
  const a = getDailyBountiesForDate(key);
  const b = getDailyBountiesForDate(key);
  assert.equal(a.length, 3);
  assert.deepEqual(a.map((x) => x.id), b.map((x) => x.id));

  const state = createDefaultDailyState(key);
  state.progress[a[0].metric] = a[0].target;
  const firstClaim = claimDailyBounty(state, a[0].id, key);
  assert.equal(firstClaim.ok, true);
  assert.equal(firstClaim.coinsEarned, a[0].rewardCoins);
  const dupClaim = claimDailyBounty(firstClaim.nextState, a[0].id, key);
  assert.equal(dupClaim.ok, false);
});

test('cosmetic armory purchases, checks coins, and equips auras and KO VFX', () => {
  assert.ok(WEAPON_AURAS.length >= 5);
  assert.ok(KO_VFX_STYLES.length >= 5);
  const start = createDefaultCosmetics();
  const broke = purchaseCosmetic(start, 50, 'aura', 'crimson_flame');
  assert.equal(broke.ok, false);
  const bought = purchaseCosmetic(start, 500, 'aura', 'crimson_flame');
  assert.equal(bought.ok, true);
  assert.equal(bought.nextCoins, 280);
  assert.equal(bought.nextState.equippedAura, 'crimson_flame');
  const koBought = purchaseCosmetic(bought.nextState, bought.nextCoins, 'koVfx', 'meteor_shatter');
  assert.equal(koBought.ok, true);
  assert.equal(koBought.nextState.equippedKoVfx, 'meteor_shatter');
});

test('unique special trajectory helpers stay finite, accurate, and stage-bounded', () => {
  const start = computeParabolicArcPoint({ startX: 200, startY: 500, targetX: 600, groundY: 610, peakHeight: 180, t: 0 });
  const mid = computeParabolicArcPoint({ startX: 200, startY: 500, targetX: 600, groundY: 610, peakHeight: 180, t: 0.5 });
  const end = computeParabolicArcPoint({ startX: 200, startY: 500, targetX: 600, groundY: 610, peakHeight: 180, t: 1 });
  assert.equal(start.x, 200);
  assert.ok(mid.y < start.y && mid.y < end.y);
  assert.equal(end.x, 600);
  assert.equal(end.y, 610);

  assert.equal(computeBoomerangOffset(520, 0), 0);
  assert.equal(computeBoomerangOffset(520, 0.5), 520);
  assert.equal(computeBoomerangOffset(520, 1), 0);

  const pullR = computeVortexPullVelocity({ targetX: 300, vortexX: 500, radius: 320, maxPull: 7 });
  const pullL = computeVortexPullVelocity({ targetX: 700, vortexX: 500, radius: 320, maxPull: 7 });
  const pullFar = computeVortexPullVelocity({ targetX: 50, vortexX: 500, radius: 320, maxPull: 7 });
  assert.ok(pullR > 0 && pullR <= 7);
  assert.ok(pullL < 0 && pullL >= -7);
  assert.equal(pullFar, 0);

  const p0 = computeFissurePillarX({ originX: 300, facing: 1, index: 0, stageLeft: 55, stageRight: 1225 });
  const p3 = computeFissurePillarX({ originX: 1100, facing: 1, index: 3, stageLeft: 55, stageRight: 1225 });
  assert.equal(p0, 405);
  assert.equal(p3, 1189);
});
