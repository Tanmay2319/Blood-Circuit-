import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocalWinterLeaderboard,
  claimWinterMissionReward,
  claimWinterPassLevelReward,
  createDefaultFrozenBloodState,
  discoverFrozenSecret,
  evaluateCryoBossPhase,
  FROZEN_SECRETS,
  getWinterEventCompletionPercent,
  getWinterLevelFromXp,
  isCryoOverlordUnlocked,
  normalizeFrozenBloodState,
  purchaseWinterShopItem,
  recordWinterMatchEvent,
  WINTER_MISSIONS,
  WINTER_PASS_LEVELS,
  WINTER_TOURNAMENT_BOUTS
} from './frozenBlood';

test('default frozen blood state starts safely with zero balances and migrates corrupted input', () => {
  const s = createDefaultFrozenBloodState(new Date('2026-12-28T10:00:00Z'));
  assert.equal(s.frostCoins, 0);
  assert.equal(s.eventXp, 0);
  assert.deepEqual(s.claimedMissions, []);

  const migrated = normalizeFrozenBloodState({ frostCoins: -50, eventXp: 'bad', claimedPassLevels: [1, 1, 99, -2] }, new Date('2026-12-28T10:00:00Z'));
  assert.equal(migrated.frostCoins, 0);
  assert.equal(migrated.eventXp, 0);
  assert.deepEqual(migrated.claimedPassLevels, [1]);
});

test('mission progress tracks real events and prevents duplicate claims', () => {
  let state = createDefaultFrozenBloodState(new Date('2026-12-28T10:00:00Z'));
  // Cannot claim incomplete mission
  const earlyClaim = claimWinterMissionReward(state, 'wm_d_frostfall');
  assert.equal(earlyClaim.ok, false);

  const matchRes = recordWinterMatchEvent(state, { won: true, arenaId: 'frostfall', comboCount4Plus: 3 });
  state = matchRes.nextState;
  assert.ok(matchRes.frostCoinsEarned > 0);
  assert.ok(state.discoveredSecrets.includes('sec_03')); // Frostfall win discovers Locked Chamber

  const claim1 = claimWinterMissionReward(state, 'wm_d_frostfall');
  assert.equal(claim1.ok, true);
  state = claim1.nextState;

  const claim2 = claimWinterMissionReward(state, 'wm_d_frostfall');
  assert.equal(claim2.ok, false);
  assert.equal(claim2.reason, 'Already claimed.');
});

test('winter shop prevents negative balances, duplicates, and locked purchases', () => {
  let state = createDefaultFrozenBloodState(new Date('2026-12-28T10:00:00Z'));
  // Not enough Frost Coins
  const broke = purchaseWinterShopItem(state, 'ws_skin_frost_reaper');
  assert.equal(broke.ok, false);

  // Boss-locked item
  state.frostCoins = 9999;
  const locked = purchaseWinterShopItem(state, 'ws_vic_abs_zero');
  assert.equal(locked.ok, false);

  // Legitimate purchase
  const buy = purchaseWinterShopItem(state, 'ws_skin_frost_reaper');
  assert.equal(buy.ok, true);
  assert.equal(buy.nextState.frostCoins, 9999 - 220);

  // Duplicate purchase prevented
  const dup = purchaseWinterShopItem(buy.nextState, 'ws_skin_frost_reaper');
  assert.equal(dup.ok, false);
});

test('seasonal pass levels up and rewards claim cleanly once', () => {
  let state = createDefaultFrozenBloodState(new Date('2026-12-28T10:00:00Z'));
  state.eventXp = 450; // Level 3
  assert.equal(getWinterLevelFromXp(state.eventXp).level, 3);
  assert.equal(claimWinterPassLevelReward(state, 5).ok, false);

  const l1 = claimWinterPassLevelReward(state, 1);
  assert.equal(l1.ok, true);
  assert.ok(l1.nextState.ownedShopItems.includes('ws_prof_breach_emblem'));
  assert.equal(claimWinterPassLevelReward(l1.nextState, 1).ok, false);
});

test('Cryo Overlord unlock rules and 3-phase transitions work accurately', () => {
  let state = createDefaultFrozenBloodState(new Date('2026-12-28T10:00:00Z'));
  assert.equal(isCryoOverlordUnlocked(state).unlocked, false);

  assert.equal(evaluateCryoBossPhase(0.95), 1);
  assert.equal(evaluateCryoBossPhase(0.55), 2);
  assert.equal(evaluateCryoBossPhase(0.22), 3);

  state = discoverFrozenSecret(state, 'sec_01').nextState;
  state = discoverFrozenSecret(state, 'sec_02').nextState;
  state.eventWins = 4;
  assert.equal(isCryoOverlordUnlocked(state).unlocked, true);

  const bossWin = recordWinterMatchEvent(state, { won: true, arenaId: 'frostfall', comboCount4Plus: 1, isBossBout: true });
  assert.equal(bossWin.nextState.bossDefeatedCount, 1);
  assert.ok(bossWin.nextState.discoveredSecrets.includes('sec_06'));
});

test('completion percentage and honest local leaderboard stay bounded', () => {
  const s = createDefaultFrozenBloodState(new Date('2026-12-28T10:00:00Z'));
  s.tournamentClearedBouts = WINTER_TOURNAMENT_BOUTS.map((b) => b.id);
  s.discoveredSecrets = FROZEN_SECRETS.map((x) => x.id);
  s.eventXp = WINTER_PASS_LEVELS[WINTER_PASS_LEVELS.length - 1].xpRequired;
  s.bossDefeatedCount = 1;
  assert.equal(getWinterEventCompletionPercent(s), 100);

  const lb = buildLocalWinterLeaderboard(s, 'KANE');
  assert.equal(lb.length, 1);
  assert.equal(lb[0].name, 'KANE');
  assert.equal(lb[0].tournamentProgress, `${WINTER_TOURNAMENT_BOUTS.length}/${WINTER_TOURNAMENT_BOUTS.length}`);
  assert.ok(WINTER_MISSIONS.length >= 12);
});
