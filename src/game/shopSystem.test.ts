import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOP_CATALOG,
  SHOP_CHARACTER_IDS,
  SHOP_STARTING_COINS,
  createDefaultShopState,
  normalizeShopState,
  isShopSkinOwned,
  purchaseShopSkin,
  equipShopSkin,
  upgradeSpecialPower,
  getEffectiveSpecialLevel,
  getSpecialPowerStats
} from './shopSystem';

test('shop includes all 32 fighters with classic skin and level 1 special by default', () => {
  const st = createDefaultShopState();
  assert.equal(SHOP_STARTING_COINS, 2500);
  assert.equal(SHOP_CATALOG.length, 32);
  assert.equal(SHOP_CHARACTER_IDS.length, 32);
  const ids = new Set(SHOP_CATALOG.map((c) => c.id));
  assert.equal(ids.size, 32);
  for (const ch of SHOP_CATALOG) {
    assert.deepEqual(st.ownedSkins[ch.id], ['classic']);
    assert.equal(st.equippedSkins[ch.id], 'classic');
    assert.equal(st.specialLevels[ch.id], 1);
    assert.equal(ch.skins.length, 3);
    assert.equal(ch.skins[0].price, 0);
    assert.equal(ch.skins[1].price, 600);
    assert.equal(ch.skins[2].price, 1200);
    assert.notEqual(ch.specialEvolution.lv1Name, ch.specialEvolution.lv2Name);
    assert.notEqual(ch.specialEvolution.lv2Name, ch.specialEvolution.lv3Name);
  }
});

test('buying skins works across starter and roster fighters, prevents insufficient funds, and equips immediately', () => {
  const st = createDefaultShopState();
  const poor = purchaseShopSkin(st, 500, 'volt', 'eclipse', false);
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'Not enough coins!');
  assert.equal(poor.nextCoins, 500);

  const buy2 = purchaseShopSkin(st, 2500, 'volt', 'eclipse', false);
  assert.equal(buy2.ok, true);
  assert.equal(buy2.nextCoins, 1900);
  assert.equal(buy2.message, 'Skin Purchased!');
  assert.equal(isShopSkinOwned(buy2.nextState, 'volt', 'eclipse', false), true);
  assert.equal(buy2.nextState.equippedSkins.volt, 'eclipse');

  const buy3 = purchaseShopSkin(buy2.nextState, buy2.nextCoins, 'zealot', 'sovereign', false);
  assert.equal(buy3.ok, true);
  assert.equal(buy3.nextCoins, 700);
  assert.equal(buy3.nextState.equippedSkins.zealot, 'sovereign');

  const eq = equipShopSkin(buy3.nextState, 'volt', 'classic', false);
  assert.equal(eq.ok, true);
  assert.equal(eq.nextState.equippedSkins.volt, 'classic');
});

test('special power upgrades enforce sequential levels and evolve move names, damage, and distinct effects', () => {
  const st = createDefaultShopState();
  const skip = upgradeSpecialPower(st, 2500, 'butcher', 3, false);
  assert.equal(skip.ok, false);
  assert.equal(skip.nextCoins, 2500);

  const lv1 = getSpecialPowerStats(st, 'butcher', false);
  assert.equal(lv1.damageMultiplier, 1.0);
  assert.equal(lv1.effectType, 'none');
  assert.equal(lv1.moveName, 'Skullbreaker Slam');

  const up2 = upgradeSpecialPower(st, 2500, 'butcher', 2, false);
  assert.equal(up2.ok, true);
  assert.equal(up2.nextCoins, 1700);
  const lv2 = getSpecialPowerStats(up2.nextState, 'butcher', false);
  assert.equal(lv2.damageMultiplier, 1.28);
  assert.equal(lv2.guardDamageBonus, 12);
  assert.equal(lv2.hitstunBonus, 6);
  assert.equal(lv2.meterRefund, 10);
  assert.equal(lv2.moveName, 'Iron Cleaver Slam');

  const up3 = upgradeSpecialPower(up2.nextState, up2.nextCoins, 'butcher', 3, false);
  assert.equal(up3.ok, true);
  assert.equal(up3.nextCoins, 200);
  const lv3 = getSpecialPowerStats(up3.nextState, 'butcher', false);
  assert.equal(lv3.damageMultiplier, 1.6);
  assert.equal(lv3.guardDamageBonus, 24);
  assert.equal(lv3.effectType, 'guard_crush');
  assert.equal(lv3.moveName, 'Armor Shatter Guillotine');

  // Verify diverse evolution mechanics across different archetypes
  assert.equal(getSpecialPowerStats(st, 'razor', true).effectType, 'echo');
  assert.equal(getSpecialPowerStats(st, 'grim', true).effectType, 'lifesteal');
  assert.equal(getSpecialPowerStats(st, 'kronos', true).effectType, 'launch');
  assert.equal(getSpecialPowerStats(st, 'frost', true).effectType, 'burn');
  assert.equal(getSpecialPowerStats(st, 'volt', true).effectType, 'meter_surge');

  const poor = upgradeSpecialPower(up3.nextState, 200, 'viper', 2, false);
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'Not enough coins!');
});

test('god mode unlocks every skin and maxes special level 3 for all 32 fighters without mutating real progress', () => {
  const st = createDefaultShopState();
  assert.equal(isShopSkinOwned(st, 'zealot', 'sovereign', true), true);
  assert.equal(getEffectiveSpecialLevel(st, 'zealot', true), 3);
  assert.equal(getSpecialPowerStats(st, 'zealot', true).damageMultiplier, 1.6);
  assert.equal(getSpecialPowerStats(st, 'zealot', true).effectType, 'echo');

  const eq = equipShopSkin(st, 'zealot', 'sovereign', true);
  assert.equal(eq.ok, true);
  assert.equal(eq.nextState.equippedSkins.zealot, 'sovereign');
  assert.equal(isShopSkinOwned(st, 'zealot', 'sovereign', false), false);
  assert.equal(getEffectiveSpecialLevel(st, 'zealot', false), 1);
});

test('normalizeShopState safely migrates older 4-fighter saves to all 32 fighters', () => {
  const migrated = normalizeShopState({
    ownedSkins: { razor: ['bogus', 'eclipse', 'eclipse'] },
    equippedSkins: { razor: 'bogus', viper: 'frost' },
    specialLevels: { butcher: 99, grim: -2 }
  });
  assert.equal(Object.keys(migrated.ownedSkins).length, 32);
  assert.deepEqual(migrated.ownedSkins.razor, ['classic', 'eclipse']);
  assert.deepEqual(migrated.ownedSkins.zealot, ['classic']);
  assert.equal(migrated.equippedSkins.razor, 'classic');
  assert.equal(migrated.equippedSkins.viper, 'classic');
  assert.equal(migrated.specialLevels.butcher, 3);
  assert.equal(migrated.specialLevels.grim, 1);
  assert.equal(migrated.specialLevels.volt, 1);
});
