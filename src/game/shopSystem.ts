/**
 * Pure, deterministic Shop & Evolved Special Power logic for BLOOD CIRCUIT.
 * Covers ALL 32 fighters with unique skins and mechanically distinct Level 2 / Level 3 special evolutions.
 * Zero DOM dependencies — verified directly with node:test.
 */

export const SHOP_STORAGE_KEY = 'bloodCircuitShop_v1';
export const SHOP_STARTING_COINS = 2500;

export const SHOP_CHARACTER_IDS = [
  'razor', 'butcher', 'viper', 'grim',
  'volt', 'kronos', 'spectra', 'apex',
  'frost', 'venom', 'wraith', 'inferno',
  'ronin', 'valkyrie', 'titan', 'nyx',
  'cinder', 'siren', 'bastion', 'oracle',
  'mantis', 'drake', 'pulse', 'kage',
  'solaris', 'blight', 'goliath', 'mirage',
  'corsair', 'vesper', 'cobalt', 'zealot'
] as const;

export type ShopCharacterId = typeof SHOP_CHARACTER_IDS[number];

export type SpecialEvolutionEffect =
  | 'none'
  | 'echo'
  | 'launch'
  | 'lifesteal'
  | 'guard_crush'
  | 'burn'
  | 'meter_surge';

export interface ShopSkinOption {
  slot: 1 | 2 | 3;
  skinId: string;
  name: string;
  desc: string;
  price: number;
  swatch: string;
  accent: string;
}

export interface SpecialEvolutionProfile {
  lv1Name: string;
  lv1Desc: string;
  lv2Name: string;
  lv2Desc: string;
  lv2Callout: string;
  lv3Name: string;
  lv3Desc: string;
  lv3Callout: string;
  effectType: Exclude<SpecialEvolutionEffect, 'none'>;
  effectLabel: string;
  effectColor: string;
  dotLabel?: string;
}

export interface ShopCharacterCatalog {
  id: ShopCharacterId;
  name: string;
  role: string;
  skins: readonly [ShopSkinOption, ShopSkinOption, ShopSkinOption];
  specialEvolution: SpecialEvolutionProfile;
}

export interface SpecialLevelDef {
  level: 1 | 2 | 3;
  name: string;
  cost: number;
  damageMultiplier: number;
  guardDamageBonus: number;
  hitstunBonus: number;
  meterRefund: number;
  sparkCountBonus: number;
  shockwaveScale: number;
  desc: string;
}

export interface ComputedSpecialStats extends SpecialLevelDef {
  moveName: string;
  moveDesc: string;
  callout: string;
  effectType: SpecialEvolutionEffect;
  effectLabel: string;
  effectColor: string;
  dotLabel?: string;
}

export const SPECIAL_LEVEL_DEFS: readonly [SpecialLevelDef, SpecialLevelDef, SpecialLevelDef] = [
  {
    level: 1,
    name: 'Level 1 (Basic)',
    cost: 0,
    damageMultiplier: 1.0,
    guardDamageBonus: 0,
    hitstunBonus: 0,
    meterRefund: 0,
    sparkCountBonus: 0,
    shockwaveScale: 1.0,
    desc: 'Standard special move'
  },
  {
    level: 2,
    name: 'Level 2 (Overcharged)',
    cost: 800,
    damageMultiplier: 1.28,
    guardDamageBonus: 12,
    hitstunBonus: 6,
    meterRefund: 10,
    sparkCountBonus: 18,
    shockwaveScale: 1.32,
    desc: 'Evolved special: +28% DMG, extra hitstun, wider blast ring & meter refund'
  },
  {
    level: 3,
    name: 'Level 3 (Apex Evolution)',
    cost: 1500,
    damageMultiplier: 1.6,
    guardDamageBonus: 24,
    hitstunBonus: 10,
    meterRefund: 14,
    sparkCountBonus: 34,
    shockwaveScale: 1.65,
    desc: 'Transformed special with a unique secondary combat effect & Apex blast'
  }
];

interface SkinPresetInput {
  skin2Id: string;
  skin2Name: string;
  skin2Desc: string;
  skin2Swatch: string;
  skin2Accent: string;
  skin3Id: string;
  skin3Name: string;
  skin3Desc: string;
  skin3Swatch: string;
  skin3Accent: string;
}

function makeFighterSkins(
  defDesc: string,
  defSwatch: string,
  defAccent: string,
  p: SkinPresetInput
): readonly [ShopSkinOption, ShopSkinOption, ShopSkinOption] {
  return [
    { slot: 1, skinId: 'classic', name: 'Default Skin', desc: defDesc, price: 0, swatch: defSwatch, accent: defAccent },
    { slot: 2, skinId: p.skin2Id, name: p.skin2Name, desc: p.skin2Desc, price: 600, swatch: p.skin2Swatch, accent: p.skin2Accent },
    { slot: 3, skinId: p.skin3Id, name: p.skin3Name, desc: p.skin3Desc, price: 1200, swatch: p.skin3Swatch, accent: p.skin3Accent }
  ];
}

const ECLIPSE_DEF = (name: string, desc: string) => ({
  skin2Id: 'eclipse', skin2Name: name, skin2Desc: desc, skin2Swatch: '#6d28d9', skin2Accent: '#f43f5e'
});
const FROST_DEF = (name: string, desc: string) => ({
  skin2Id: 'frost', skin2Name: name, skin2Desc: desc, skin2Swatch: '#0284c7', skin2Accent: '#bae6fd'
});
const SOVEREIGN_3 = (name: string, desc: string) => ({
  skin3Id: 'sovereign', skin3Name: name, skin3Desc: desc, skin3Swatch: '#d97706', skin3Accent: '#fef08a'
});
const FROST_3 = (name: string, desc: string) => ({
  skin3Id: 'frost', skin3Name: name, skin3Desc: desc, skin3Swatch: '#0ea5e9', skin3Accent: '#e0f2fe'
});
const ECLIPSE_3 = (name: string, desc: string) => ({
  skin3Id: 'eclipse', skin3Name: name, skin3Desc: desc, skin3Swatch: '#7c3aed', skin3Accent: '#fb7185'
});
const WINTER_REAPER_3 = (name: string, desc: string) => ({
  skin3Id: 'frost_reaper', skin3Name: name, skin3Desc: desc, skin3Swatch: '#0f172a', skin3Accent: '#22d3ee'
});

export const SHOP_CATALOG: readonly ShopCharacterCatalog[] = [
  {
    id: 'razor', name: 'Razor', role: 'Mutant Pit Brawler',
    skins: makeFighterSkins('Standard crimson underground gear', '#dc2626', '#4d8a3c', { ...ECLIPSE_DEF('Blood Eclipse', 'Obsidian violet tactical armor'), ...SOVEREIGN_3('Apex Sovereign', 'Gilded champion combat plating') }),
    specialEvolution: {
      lv1Name: 'Riptide Flurry', lv1Desc: 'Standard multi-hit pit flurry.',
      lv2Name: 'Riptide Overdrive', lv2Desc: 'Crimson overdrive wave with +28% DMG, extra stun & meter refund.',
      lv2Callout: 'OVERDRIVE!',
      lv3Name: 'Blood Tide Cataclysm', lv3Desc: 'Unleashes a delayed Twin Echo slash wave (+22% bonus AoE DMG).',
      lv3Callout: 'TWIN ECHO!', effectType: 'echo', effectLabel: 'TWIN ECHO', effectColor: '#f43f5e'
    }
  },
  {
    id: 'butcher', name: 'Butcher', role: 'Masked Heavy Slasher',
    skins: makeFighterSkins('Brutal pit iron harness', '#b91c1c', '#fca5a5', { ...FROST_DEF('Cold Steel', 'Cryo-tempered heavy plating'), ...SOVEREIGN_3('Molten Sovereign', 'Forged gold warlord suit') }),
    specialEvolution: {
      lv1Name: 'Skullbreaker Slam', lv1Desc: 'Standard heavy overhead slam.',
      lv2Name: 'Iron Cleaver Slam', lv2Desc: 'Heavier shock slam with +12 guard damage & wider crater wave.',
      lv2Callout: 'HEAVY SLAM!',
      lv3Name: 'Armor Shatter Guillotine', lv3Desc: 'Crushes shields with massive guard break & heavier knockback.',
      lv3Callout: 'ARMOR CRUSH!', effectType: 'guard_crush', effectLabel: 'GUARD CRUSH', effectColor: '#fb923c'
    }
  },
  {
    id: 'viper', name: 'Viper', role: 'Tactical Assassin',
    skins: makeFighterSkins('Street-grade stealth wraps', '#16a34a', '#4ade80', { ...ECLIPSE_DEF('Nightshade', 'Phantom purple lethal rig'), ...FROST_3('Arctic Venom', 'Zero-degree predator suit') }),
    specialEvolution: {
      lv1Name: 'Venom Counter', lv1Desc: 'Standard lethal counter strike.',
      lv2Name: 'Toxin Fang Counter', lv2Desc: 'Acid-laced surge adding stun, chip damage & green venom pulse.',
      lv2Callout: 'TOXIC FANG!',
      lv3Name: 'Viper Blight Injection', lv3Desc: 'Inflicts 3 rapid Venom DoT ticks draining HP after the counter.',
      lv3Callout: 'VENOM DOT!', effectType: 'burn', effectLabel: 'VENOM DOT', effectColor: '#84cc16', dotLabel: 'VENOM'
    }
  },
  {
    id: 'grim', name: 'Grim', role: 'Shadow Reaper',
    skins: makeFighterSkins('Shadow-stained death cloak', '#dc2626', '#e4e4e7', { ...ECLIPSE_DEF('Void Reaver', 'Abyssal violet battle shroud'), ...WINTER_REAPER_3('Frost Reaper', 'Frozen spectral scythe armor') }),
    specialEvolution: {
      lv1Name: 'Reaper Ambush', lv1Desc: 'Standard teleporting scythe ambush.',
      lv2Name: 'Soulflare Ambush', lv2Desc: 'Dark violet rift burst dealing +28% DMG with extended hitstun.',
      lv2Callout: 'SOULFLARE!',
      lv3Name: 'Blood Harvest Scythe', lv3Desc: 'Siphons 14% of special damage dealt back as HP on clean hit.',
      lv3Callout: 'SOUL DRAIN!', effectType: 'lifesteal', effectLabel: 'BLOOD DRAIN', effectColor: '#e11d48'
    }
  },
  {
    id: 'volt', name: 'Volt', role: 'Cybernetic Shock Striker',
    skins: makeFighterSkins('Standard arc conduit chassis', '#0284c7', '#38bdf8', { ...ECLIPSE_DEF('Plasma Surge', 'High-voltage violet rail rig'), ...SOVEREIGN_3('Golden Circuit', 'Overclocked sovereign capacitor') }),
    specialEvolution: {
      lv1Name: 'Orbital Railgun', lv1Desc: 'Standard high-velocity rail beam.',
      lv2Name: 'Overclocked Railgun', lv2Desc: 'Charged cyan blast wave with +10 meter refund & bonus stun.',
      lv2Callout: 'OVERCLOCK!',
      lv3Name: 'Circuit Overload Beam', lv3Desc: 'Refunds +24 bonus Special Meter on hit for rapid follow-ups.',
      lv3Callout: 'SURGE +24%!', effectType: 'meter_surge', effectLabel: 'METER SURGE', effectColor: '#38bdf8'
    }
  },
  {
    id: 'kronos', name: 'Kronos', role: 'Molten Pit Juggernaut',
    skins: makeFighterSkins('Furnace-tempered iron bulk', '#d97706', '#fbbf24', { ...ECLIPSE_DEF('Obsidian Magma', 'Dark volcanic plate armor'), ...FROST_3('Cryo Core', 'Liquid-nitrogen cooled hull') }),
    specialEvolution: {
      lv1Name: 'Volcanic Fissure', lv1Desc: 'Standard molten ground eruption.',
      lv2Name: 'Tectonic Eruption', lv2Desc: 'Wider magma shockwave with heavier guard break & hitstun.',
      lv2Callout: 'ERUPTION!',
      lv3Name: 'Magma Sky Launch', lv3Desc: 'Launches grounded foes skyward for devastating juggle combos.',
      lv3Callout: 'SKY LAUNCH!', effectType: 'launch', effectLabel: 'SKY LAUNCH', effectColor: '#f97316'
    }
  },
  {
    id: 'spectra', name: 'Spectra', role: 'Crimson Blade Dancer',
    skins: makeFighterSkins('Dueling rose-steel silk blades', '#e11d48', '#fda4af', { ...FROST_DEF('Glacier Rose', 'Ice-edge crystalline dancer'), ...SOVEREIGN_3('Imperial Blade', 'Gilded phantom duelist') }),
    specialEvolution: {
      lv1Name: 'Mirage Crossfire', lv1Desc: 'Standard dashing blade cross.',
      lv2Name: 'Crimson Mirage', lv2Desc: 'Extended rose-energy arc with faster combo stun & meter refund.',
      lv2Callout: 'MIRAGE+',
      lv3Name: 'Phantom Echo Waltz', lv3Desc: 'Spawns a delayed Twin Echo slash ring for bonus hit damage.',
      lv3Callout: 'ECHO WALTZ!', effectType: 'echo', effectLabel: 'TWIN ECHO', effectColor: '#fb7185'
    }
  },
  {
    id: 'apex', name: 'Apex', role: 'Armored Champion Boss',
    skins: makeFighterSkins('Championship gold battle suit', '#ca8a04', '#fde047', { ...ECLIPSE_DEF('Dark Champion', 'Shadow-gilded tyrant armor'), ...FROST_3('Cryo Sovereign', 'Glacial champion exosuit') }),
    specialEvolution: {
      lv1Name: 'Supernova Buster', lv1Desc: 'Standard explosive champion rush.',
      lv2Name: 'Hypernova Buster', lv2Desc: 'Massive golden ring with +28% DMG & heavy guard pressure.',
      lv2Callout: 'HYPERNOVA!',
      lv3Name: 'Sovereign Sky Breaker', lv3Desc: 'Shatters guard armor & knocks foes wide open with burst recoil.',
      lv3Callout: 'GUARD SHATTER!', effectType: 'guard_crush', effectLabel: 'GUARD CRUSH', effectColor: '#facc15'
    }
  },
  {
    id: 'frost', name: 'Frost', role: 'Cryo Assassin',
    skins: makeFighterSkins('Sub-zero tactical ice shroud', '#0284c7', '#bae6fd', { ...ECLIPSE_DEF('Black Ice', 'Abyssal frost stealth armor'), ...WINTER_REAPER_3('Cryo Wraith', 'Absolute zero hunter frame') }),
    specialEvolution: {
      lv1Name: 'Glacier Prison', lv1Desc: 'Standard freezing cryo burst.',
      lv2Name: 'Permafrost Surge', lv2Desc: 'Expanded icy pulse adding extra hitstun & chip damage.',
      lv2Callout: 'PERMAFROST!',
      lv3Name: 'Absolute Zero Frostbite', lv3Desc: 'Applies 3 Frostbite DoT ticks freezing away enemy HP.',
      lv3Callout: 'FROSTBITE!', effectType: 'burn', effectLabel: 'FROST DOT', effectColor: '#22d3ee', dotLabel: 'FROST'
    }
  },
  {
    id: 'venom', name: 'Venom', role: 'Toxic Alchemist',
    skins: makeFighterSkins('Bio-hazard brass vat pack', '#65a30d', '#a3e635', { ...ECLIPSE_DEF('Blight Violet', 'Mutagenic acid-violet coat'), ...FROST_3('Cryo Toxin', 'Sub-zero chemical rig') }),
    specialEvolution: {
      lv1Name: 'Acid Geyser Field', lv1Desc: 'Standard corrosive acid pool.',
      lv2Name: 'Corrosive Flood', lv2Desc: 'Amplified toxic blast with heavier guard corrosion & stun.',
      lv2Callout: 'CORRODE!',
      lv3Name: 'Caustic Meltdown', lv3Desc: 'Coats target in 3 rapid Acid Burn DoT ticks after impact.',
      lv3Callout: 'ACID DOT!', effectType: 'burn', effectLabel: 'ACID DOT', effectColor: '#a3e635', dotLabel: 'ACID'
    }
  },
  {
    id: 'wraith', name: 'Wraith', role: 'Void Phantom',
    skins: makeFighterSkins('Spectral violet rift cloak', '#9333ea', '#d8b4fe', { ...FROST_DEF('Astral Chill', 'Cold starlight void mantle'), ...SOVEREIGN_3('Eclipse King', 'Gilded dimensional shroud') }),
    specialEvolution: {
      lv1Name: 'Singularity Vortex', lv1Desc: 'Standard dark gravity pull.',
      lv2Name: 'Void Implosion', lv2Desc: 'Deep singularity wave dealing +28% DMG & refunding meter.',
      lv2Callout: 'IMPLOSION!',
      lv3Name: 'Abyssal Siphon Rift', lv3Desc: 'Steals 14% of damage dealt back as vitality from the void.',
      lv3Callout: 'VOID DRAIN!', effectType: 'lifesteal', effectLabel: 'LIFE SIPHON', effectColor: '#c084fc'
    }
  },
  {
    id: 'inferno', name: 'Inferno', role: 'Ember Titan Boss',
    skins: makeFighterSkins('Molten furnace boss armor', '#ea580c', '#fde047', { ...ECLIPSE_DEF('Cinder Eclipse', 'Obsidian ashfire plating'), ...SOVEREIGN_3('Solar Emperor', 'Blazing gold titan shell') }),
    specialEvolution: {
      lv1Name: 'Cataclysm Meteor', lv1Desc: 'Standard falling meteor barrage.',
      lv2Name: 'Solar Flare Meteor', lv2Desc: 'Superheated blast rings with higher damage & guard shred.',
      lv2Callout: 'SOLAR FLARE!',
      lv3Name: 'Ignition Hellfire', lv3Desc: 'Ignites enemy with 3 scorching Burn DoT ticks post-impact.',
      lv3Callout: 'IGNITE!', effectType: 'burn', effectLabel: 'BURN DOT', effectColor: '#f97316', dotLabel: 'BURN'
    }
  },
  {
    id: 'ronin', name: 'Ronin', role: 'Crimson Samurai',
    skins: makeFighterSkins('Lacquer crimson ronin armor', '#991b1b', '#f59e0b', { ...FROST_DEF('Snow Ronin', 'Frost-forged winter katana'), ...SOVEREIGN_3('Shogun Gold', 'Imperial gilded war armor') }),
    specialEvolution: {
      lv1Name: 'Blossoming Tempest', lv1Desc: 'Standard iaijutsu petal slash.',
      lv2Name: 'Steel Tempest', lv2Desc: 'Faster golden flash wave with extended stun & meter return.',
      lv2Callout: 'IAI SURGE!',
      lv3Name: 'Twin Petal Echo', lv3Desc: 'Triggers a delayed second phantom cut (+22% bonus DMG).',
      lv3Callout: 'ECHO CUT!', effectType: 'echo', effectLabel: 'TWIN ECHO', effectColor: '#f59e0b'
    }
  },
  {
    id: 'valkyrie', name: 'Valkyrie', role: 'Sky Lancer',
    skins: makeFighterSkins('Pearl-white aerial lance rig', '#f8fafc', '#facc15', { ...FROST_DEF('Glacier Wing', 'Ice-crested sky sentinel'), ...ECLIPSE_3('Dark Valkyrie', 'Fallen storm-violet lancer') }),
    specialEvolution: {
      lv1Name: 'Judgement Volley', lv1Desc: 'Standard sky-spear volley.',
      lv2Name: 'Ascendant Volley', lv2Desc: 'Radiant gold shockwave with stronger knock-up stun.',
      lv2Callout: 'ASCEND!',
      lv3Name: 'Heavensgate Launch', lv3Desc: 'Launches opponents high into the air for aerial follow-ups.',
      lv3Callout: 'SKY LAUNCH!', effectType: 'launch', effectLabel: 'SKY LAUNCH', effectColor: '#facc15'
    }
  },
  {
    id: 'titan', name: 'Titan', role: 'Obsidian Golem',
    skins: makeFighterSkins('Heavy basalt core armor', '#27272a', '#38bdf8', { ...FROST_DEF('Glacier Titan', 'Ice-sheathed monolithic frame'), ...SOVEREIGN_3('Colossus Gold', 'Reinforced gilded juggernaut') }),
    specialEvolution: {
      lv1Name: 'Tectonic Wall', lv1Desc: 'Standard shock barrier strike.',
      lv2Name: 'Monolith Breaker', lv2Desc: 'High-mass impact adding +12 guard crush & seismic ring.',
      lv2Callout: 'MONOLITH!',
      lv3Name: 'Faultline Shatter', lv3Desc: 'Massive armor-crushing impact shattering blocks with recoil.',
      lv3Callout: 'SHATTER!', effectType: 'guard_crush', effectLabel: 'GUARD CRUSH', effectColor: '#38bdf8'
    }
  },
  {
    id: 'nyx', name: 'Nyx', role: 'Cyber-Ninja',
    skins: makeFighterSkins('Midnight neon-stealth suit', '#1e1b4b', '#f43f5e', { ...FROST_DEF('Ice Shinobi', 'Arctic holo-blade frame'), ...SOVEREIGN_3('Gilded Phantom', 'Royal cyber-assassin plate') }),
    specialEvolution: {
      lv1Name: 'Chakra Boomerang', lv1Desc: 'Standard returning energy disc.',
      lv2Name: 'Phase Disc', lv2Desc: 'Faster glowing pink wave refunding extra special meter.',
      lv2Callout: 'PHASE!',
      lv3Name: 'Shadow Return Overload', lv3Desc: 'Recovers +24 bonus Special Meter on impact for rushdowns.',
      lv3Callout: 'METER +24%!', effectType: 'meter_surge', effectLabel: 'METER SURGE', effectColor: '#f43f5e'
    }
  },
  {
    id: 'cinder', name: 'Cinder', role: 'Pyre Brawler',
    skins: makeFighterSkins('Charred ember boxing wraps', '#7c2d12', '#f97316', { ...ECLIPSE_DEF('Ash Violet', 'Smoldering violet pyre fists'), ...SOVEREIGN_3('Sunfire Champ', 'Molten gold brawler gear') }),
    specialEvolution: {
      lv1Name: 'Ember Cyclone', lv1Desc: 'Standard spinning fire uppercut.',
      lv2Name: 'Wildfire Cyclone', lv2Desc: 'Brighter flame burst ring with +28% DMG & extra hitstun.',
      lv2Callout: 'WILDFIRE!',
      lv3Name: 'Blazing Uppercut Launch', lv3Desc: 'Flings enemy high into juggle height in a fiery eruption.',
      lv3Callout: 'FIRE LAUNCH!', effectType: 'launch', effectLabel: 'SKY LAUNCH', effectColor: '#fb923c'
    }
  },
  {
    id: 'siren', name: 'Siren', role: 'Sonic Duelist',
    skins: makeFighterSkins('Deep-cyan acoustic armor', '#164e63', '#22d3ee', { ...ECLIPSE_DEF('Resonance Void', 'Ultra-bass violet emitter'), ...SOVEREIGN_3('Golden Aria', 'Harmonic gilded chassis') }),
    specialEvolution: {
      lv1Name: 'Echo Pulse', lv1Desc: 'Standard sonic wave blast.',
      lv2Name: 'Resonant Pulse', lv2Desc: 'Wider cyan shock ring with stronger stun & meter refund.',
      lv2Callout: 'RESONATE!',
      lv3Name: 'Harmonic Twin Echo', lv3Desc: 'Follows hit with a delayed sonic echo explosion (+22% DMG).',
      lv3Callout: 'SONIC ECHO!', effectType: 'echo', effectLabel: 'TWIN ECHO', effectColor: '#22d3ee'
    }
  },
  {
    id: 'bastion', name: 'Bastion', role: 'Riot Enforcer',
    skins: makeFighterSkins('Heavy cobalt riot armor', '#1e3a8a', '#38bdf8', { ...FROST_DEF('Arctic Enforcer', 'Sub-zero perimeter shield'), ...SOVEREIGN_3('Prime Warden', 'Gold-trimmed riot plating') }),
    specialEvolution: {
      lv1Name: 'Aegis Ram', lv1Desc: 'Standard armored shield charge.',
      lv2Name: 'Breaker Ram', lv2Desc: 'Hardened impact wave cracking guard bars faster.',
      lv2Callout: 'BREAKER!',
      lv3Name: 'Fortress Guard Crush', lv3Desc: 'Tears through blocks with severe guard crush & pushback.',
      lv3Callout: 'CRUSHED!', effectType: 'guard_crush', effectLabel: 'GUARD CRUSH', effectColor: '#60a5fa'
    }
  },
  {
    id: 'oracle', name: 'Oracle', role: 'Astral Mystic',
    skins: makeFighterSkins('Deep magenta star robes', '#4a044e', '#e879f9', { ...FROST_DEF('Moon Frost', 'Pale celestial ice mantle'), ...SOVEREIGN_3('Solar Seer', 'Golden astral vestments') }),
    specialEvolution: {
      lv1Name: 'Starfall Rain', lv1Desc: 'Standard falling star shards.',
      lv2Name: 'Astral Cascade', lv2Desc: 'Vibrant magenta blast rings with +10 meter refund.',
      lv2Callout: 'ASTRAL+',
      lv3Name: 'Nova Circuit Surge', lv3Desc: 'Channels cosmic energy restoring +24 bonus Special Meter.',
      lv3Callout: 'OVERLOAD +24%!', effectType: 'meter_surge', effectLabel: 'METER SURGE', effectColor: '#e879f9'
    }
  },
  {
    id: 'mantis', name: 'Mantis', role: 'Cyber Insectoid',
    skins: makeFighterSkins('Bio-green cyber carapace', '#14532d', '#84cc16', { ...ECLIPSE_DEF('Neon Beetle', 'Ultraviolet stealth shell'), ...SOVEREIGN_3('Gold Scarab', 'Gilded predator exoskeleton') }),
    specialEvolution: {
      lv1Name: 'Scythe Vault', lv1Desc: 'Standard leaping scythe cleave.',
      lv2Name: 'Razor Vault', lv2Desc: 'Longer neon-lime slash wave with extra stun & damage.',
      lv2Callout: 'RAZOR+',
      lv3Name: 'Mantis Blood Siphon', lv3Desc: 'Steals 14% of damage dealt back into HP on landing.',
      lv3Callout: 'DRAIN!', effectType: 'lifesteal', effectLabel: 'BLOOD DRAIN', effectColor: '#84cc16'
    }
  },
  {
    id: 'drake', name: 'Drake', role: 'Dragon Striker',
    skins: makeFighterSkins('Crimson wyrm scale vest', '#7f1d1d', '#ef4444', { ...FROST_DEF('Frost Drake', 'Glacial dragon breath armor'), ...SOVEREIGN_3('Imperial Wyrm', 'Golden dragon lord suit') }),
    specialEvolution: {
      lv1Name: 'Wyrm Breath', lv1Desc: 'Standard sweeping flame burst.',
      lv2Name: 'Dragon Nova', lv2Desc: 'Bigger molten roar wave with boosted stun & damage.',
      lv2Callout: 'DRAGON NOVA!',
      lv3Name: 'Infernal Scale Burn', lv3Desc: 'Sears opponent with 3 blazing Burn DoT ticks after impact.',
      lv3Callout: 'SCORCH!', effectType: 'burn', effectLabel: 'BURN DOT', effectColor: '#ef4444', dotLabel: 'BURN'
    }
  },
  {
    id: 'pulse', name: 'Pulse', role: 'Gravity Medic',
    skins: makeFighterSkins('Teal cryo-field rig', '#0f766e', '#2dd4bf', { ...ECLIPSE_DEF('Gravity Void', 'Dark kinetic pulse suit'), ...SOVEREIGN_3('Prime Medic', 'Gilded bio-pulse armor') }),
    specialEvolution: {
      lv1Name: 'Repulsor Nova', lv1Desc: 'Standard kinetic blast ring.',
      lv2Name: 'Kinetic Wave', lv2Desc: 'Amplified teal repulsor ring refunding meter on hit.',
      lv2Callout: 'KINETIC+',
      lv3Name: 'Bio-Pulse Recovery', lv3Desc: 'Converts 14% of damage dealt directly into restored HP.',
      lv3Callout: 'BIO-HEAL!', effectType: 'lifesteal', effectLabel: 'LIFE SIPHON', effectColor: '#2dd4bf'
    }
  },
  {
    id: 'kage', name: 'Kage', role: 'Chain Rogue',
    skins: makeFighterSkins('Charcoal chained cloak', '#18181b', '#a855f7', { ...FROST_DEF('Frost Chain', 'Icy spectral hook rig'), ...SOVEREIGN_3('Gilded Chain', 'Royal underworld rogue') }),
    specialEvolution: {
      lv1Name: 'Shadow Bind', lv1Desc: 'Standard shadow hook lash.',
      lv2Name: 'Abyssal Bind', lv2Desc: 'Purple shock bind adding hitstun & guard damage.',
      lv2Callout: 'BOUND!',
      lv3Name: 'Chain Echo Pull', lv3Desc: 'Triggers a delayed secondary shadow snap (+22% DMG).',
      lv3Callout: 'ECHO SNAP!', effectType: 'echo', effectLabel: 'TWIN ECHO', effectColor: '#a855f7'
    }
  },
  {
    id: 'solaris', name: 'Solaris', role: 'Sun Monk',
    skins: makeFighterSkins('Radiant sun-linen garb', '#fef3c7', '#f59e0b', { ...ECLIPSE_DEF('Eclipse Monk', 'Twilight solar-violet robe'), ...FROST_3('Winter Dawn', 'Pale arctic sunburst vestments') }),
    specialEvolution: {
      lv1Name: 'Halo Lance', lv1Desc: 'Standard piercing light spear.',
      lv2Name: 'Solar Lance', lv2Desc: 'Brighter radiant ring refunding +10 meter on contact.',
      lv2Callout: 'SOLAR+',
      lv3Name: 'Zenith Sky Launch', lv3Desc: 'Elevates enemies high for golden aerial follow-up strikes.',
      lv3Callout: 'ZENITH!', effectType: 'launch', effectLabel: 'SKY LAUNCH', effectColor: '#fbbf24'
    }
  },
  {
    id: 'blight', name: 'Blight', role: 'Plague Doctor',
    skins: makeFighterSkins('Emerald plague coat & mask', '#064e3b', '#10b981', { ...ECLIPSE_DEF('Violet Miasma', 'Dark spore-infused trenchcoat'), ...WINTER_REAPER_3('Frost Plague', 'Frozen hazard doctor rig') }),
    specialEvolution: {
      lv1Name: 'Spore Surge', lv1Desc: 'Standard toxic spore cloud.',
      lv2Name: 'Miasma Burst', lv2Desc: 'Denser emerald wave with extra stun & chip pressure.',
      lv2Callout: 'MIASMA!',
      lv3Name: 'Plague Outbreak DoT', lv3Desc: 'Spreads 3 rapid Blight DoT ticks draining enemy HP.',
      lv3Callout: 'BLIGHT!', effectType: 'burn', effectLabel: 'BLIGHT DOT', effectColor: '#10b981', dotLabel: 'BLIGHT'
    }
  },
  {
    id: 'goliath', name: 'Goliath', role: 'Siege Mech',
    skins: makeFighterSkins('Industrial steel siege frame', '#27272a', '#f59e0b', { ...FROST_DEF('Glacier Mech', 'Polar heavy armor plating'), ...SOVEREIGN_3('Apex Mech', 'Gilded titan war-frame') }),
    specialEvolution: {
      lv1Name: 'Orbital Drop', lv1Desc: 'Standard heavy landing slam.',
      lv2Name: 'Siege Drop', lv2Desc: 'Earth-shaking blast ring with +12 guard damage.',
      lv2Callout: 'SIEGE!',
      lv3Name: 'Bunker Buster Crush', lv3Desc: 'Obliterates enemy guard with massive knockback shock.',
      lv3Callout: 'GUARD CRUSH!', effectType: 'guard_crush', effectLabel: 'GUARD CRUSH', effectColor: '#f59e0b'
    }
  },
  {
    id: 'mirage', name: 'Mirage', role: 'Sand Nomad',
    skins: makeFighterSkins('Desert bronze nomad wraps', '#92400e', '#fde047', { ...FROST_DEF('Frost Dune', 'Cryo-sand arctic cloak'), ...ECLIPSE_3('Night Dune', 'Violet dusk storm garb') }),
    specialEvolution: {
      lv1Name: 'Dune Vortex', lv1Desc: 'Standard whirling sand storm.',
      lv2Name: 'Sandstorm Surge', lv2Desc: 'Golden vortex wave adding stun & extra spark flurry.',
      lv2Callout: 'STORM+',
      lv3Name: 'Afterimage Sand Echo', lv3Desc: 'Fires a delayed Twin Echo whirlwind hitting for +22% DMG.',
      lv3Callout: 'ECHO STORM!', effectType: 'echo', effectLabel: 'TWIN ECHO', effectColor: '#eab308'
    }
  },
  {
    id: 'corsair', name: 'Corsair', role: 'Arc Pirate',
    skins: makeFighterSkins('Naval slate raider coat', '#1e293b', '#fb923c', { ...ECLIPSE_DEF('Ghost Fleet', 'Spectral violet raider rig'), ...SOVEREIGN_3('Admiral Gold', 'Gilded fleet captain plate') }),
    specialEvolution: {
      lv1Name: 'Broadside Cannon', lv1Desc: 'Standard explosive salvo shot.',
      lv2Name: 'Heavy Broadside', lv2Desc: 'Larger blast ring with +28% DMG & heavy guard break.',
      lv2Callout: 'SALVO+',
      lv3Name: 'Powder Keg Launch', lv3Desc: 'Blasts opponents straight skyward for combo juggles.',
      lv3Callout: 'LAUNCH!', effectType: 'launch', effectLabel: 'SKY LAUNCH', effectColor: '#fb923c'
    }
  },
  {
    id: 'vesper', name: 'Vesper', role: 'Blood Vampire',
    skins: makeFighterSkins('Crimson royal night cloak', '#4c0519', '#f43f5e', { ...ECLIPSE_DEF('Obsidian Lord', 'Abyssal violet blood shroud'), ...WINTER_REAPER_3('Ice Fang', 'Pale cryo-vampire mantle') }),
    specialEvolution: {
      lv1Name: 'Crimson Swarm', lv1Desc: 'Standard blood-bat wave.',
      lv2Name: 'Sanguine Swarm', lv2Desc: 'Deep crimson shock burst with +28% DMG & stun.',
      lv2Callout: 'SANGUINE!',
      lv3Name: 'Elder Blood Drain', lv3Desc: 'Feeds on 14% of special damage dealt to restore HP.',
      lv3Callout: 'LIFE DRAIN!', effectType: 'lifesteal', effectLabel: 'BLOOD DRAIN', effectColor: '#f43f5e'
    }
  },
  {
    id: 'cobalt', name: 'Cobalt', role: 'Rail Sniper',
    skins: makeFighterSkins('Tactical deep-blue rail coat', '#172554', '#38bdf8', { ...ECLIPSE_DEF('Violet Optic', 'Stealth cyber-sniper frame'), ...SOVEREIGN_3('Golden Barrel', 'Precision gilded rail rig') }),
    specialEvolution: {
      lv1Name: 'Ricochet Shot', lv1Desc: 'Standard bouncing sniper slug.',
      lv2Name: 'Hyper Ricochet', lv2Desc: 'Charged blue shockwave refunding +10 meter on hit.',
      lv2Callout: 'HYPER SHOT!',
      lv3Name: 'Capacitor Overload Shot', lv3Desc: 'Restores +24 bonus Special Meter on precise contact.',
      lv3Callout: 'OVERLOAD +24%!', effectType: 'meter_surge', effectLabel: 'METER SURGE', effectColor: '#38bdf8'
    }
  },
  {
    id: 'zealot', name: 'Zealot', role: 'Storm Cleric',
    skins: makeFighterSkins('Silver tempest battle robes', '#e2e8f0', '#38bdf8', { ...ECLIPSE_DEF('Void Storm', 'Dark lightning violet robes'), ...SOVEREIGN_3('Apex Tempest', 'Gilded thunder-lord mantle') }),
    specialEvolution: {
      lv1Name: 'Tempest Cross', lv1Desc: 'Standard triple sky-lightning strike.',
      lv2Name: 'Judgment Tempest', lv2Desc: 'Intensified sky-blue lightning shockwaves & stun.',
      lv2Callout: 'TEMPEST!',
      lv3Name: 'Twin Thunder Aftershock', lv3Desc: 'Drops a delayed lightning echo blast for +22% DMG.',
      lv3Callout: 'AFTERSHOCK!', effectType: 'echo', effectLabel: 'TWIN ECHO', effectColor: '#7dd3fc'
    }
  }
];

export interface ShopState {
  version: 1;
  ownedSkins: Record<string, string[]>;
  equippedSkins: Record<string, string>;
  specialLevels: Record<string, 1 | 2 | 3>;
}

export function createDefaultShopState(): ShopState {
  const ownedSkins: Record<string, string[]> = {};
  const equippedSkins: Record<string, string> = {};
  const specialLevels: Record<string, 1 | 2 | 3> = {};
  for (const ch of SHOP_CATALOG) {
    ownedSkins[ch.id] = ['classic'];
    equippedSkins[ch.id] = 'classic';
    specialLevels[ch.id] = 1;
  }
  return {
    version: 1,
    ownedSkins,
    equippedSkins,
    specialLevels
  };
}

export function normalizeShopState(raw: unknown): ShopState {
  const base = createDefaultShopState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<ShopState>;

  for (const ch of SHOP_CATALOG) {
    const validSkinIds = new Set(ch.skins.map((s) => s.skinId));
    const rawOwned = r.ownedSkins && Array.isArray(r.ownedSkins[ch.id]) ? r.ownedSkins[ch.id] : [];
    const deduped = new Set<string>(['classic']);
    for (const sId of rawOwned) {
      if (typeof sId === 'string' && validSkinIds.has(sId)) deduped.add(sId);
    }
    base.ownedSkins[ch.id] = Array.from(deduped);

    const rawEq = r.equippedSkins && typeof r.equippedSkins[ch.id] === 'string' ? r.equippedSkins[ch.id] : 'classic';
    base.equippedSkins[ch.id] = deduped.has(rawEq) ? rawEq : 'classic';

    const rawLvl = r.specialLevels ? Number(r.specialLevels[ch.id]) : 1;
    if (rawLvl >= 3) base.specialLevels[ch.id] = 3;
    else if (rawLvl >= 2) base.specialLevels[ch.id] = 2;
    else base.specialLevels[ch.id] = 1;
  }

  return base;
}

export function getShopCharacter(charId: string): ShopCharacterCatalog | undefined {
  return SHOP_CATALOG.find((c) => c.id === charId);
}

export function isShopSkinOwned(state: ShopState, charId: string, skinId: string, godMode = false): boolean {
  if (godMode) return true;
  if (skinId === 'classic') return true;
  const list = state.ownedSkins[charId];
  return Array.isArray(list) && list.includes(skinId);
}

export function getEquippedShopSkin(state: ShopState, charId: string): string {
  return state.equippedSkins[charId] || 'classic';
}

export function getEffectiveSpecialLevel(state: ShopState, charId: string, godMode = false): 1 | 2 | 3 {
  if (godMode) return 3;
  const lvl = state.specialLevels[charId] || 1;
  return lvl >= 3 ? 3 : lvl >= 2 ? 2 : 1;
}

export function getSpecialPowerStats(state: ShopState, charId: string, godMode = false): ComputedSpecialStats {
  const lvl = getEffectiveSpecialLevel(state, charId, godMode);
  const baseDef = SPECIAL_LEVEL_DEFS[lvl - 1];
  const ch = getShopCharacter(charId);
  const evo = ch?.specialEvolution;

  if (!evo || lvl === 1) {
    return {
      ...baseDef,
      moveName: evo ? evo.lv1Name : 'Special Move',
      moveDesc: evo ? evo.lv1Desc : baseDef.desc,
      callout: '',
      effectType: 'none',
      effectLabel: 'STANDARD',
      effectColor: '#ef4444'
    };
  }

  if (lvl === 2) {
    return {
      ...baseDef,
      moveName: evo.lv2Name,
      moveDesc: evo.lv2Desc,
      callout: evo.lv2Callout,
      effectType: 'none',
      effectLabel: 'OVERCHARGED',
      effectColor: evo.effectColor
    };
  }

  return {
    ...baseDef,
    moveName: evo.lv3Name,
    moveDesc: evo.lv3Desc,
    callout: evo.lv3Callout,
    effectType: evo.effectType,
    effectLabel: evo.effectLabel,
    effectColor: evo.effectColor,
    dotLabel: evo.dotLabel
  };
}

export function purchaseShopSkin(
  state: ShopState,
  coins: number,
  charId: string,
  skinId: string,
  godMode = false
): { ok: boolean; reason?: string; nextState: ShopState; nextCoins: number; message?: string } {
  const ch = getShopCharacter(charId);
  if (!ch) return { ok: false, reason: 'Character not found.', nextState: state, nextCoins: coins };
  const skin = ch.skins.find((s) => s.skinId === skinId);
  if (!skin) return { ok: false, reason: 'Skin not found.', nextState: state, nextCoins: coins };

  if (isShopSkinOwned(state, charId, skinId, godMode)) {
    const nextState: ShopState = {
      ...state,
      ownedSkins: { ...state.ownedSkins },
      equippedSkins: { ...state.equippedSkins, [charId]: skinId },
      specialLevels: { ...state.specialLevels }
    };
    return { ok: true, nextState, nextCoins: coins, message: `${skin.name} Equipped!` };
  }

  if (coins < skin.price) {
    return { ok: false, reason: 'Not enough coins!', nextState: state, nextCoins: coins };
  }

  const prevOwned = state.ownedSkins[charId] || ['classic'];
  const nextState: ShopState = {
    ...state,
    ownedSkins: {
      ...state.ownedSkins,
      [charId]: Array.from(new Set([...prevOwned, skinId]))
    },
    equippedSkins: {
      ...state.equippedSkins,
      [charId]: skinId
    },
    specialLevels: { ...state.specialLevels }
  };
  return {
    ok: true,
    nextState,
    nextCoins: Math.max(0, coins - skin.price),
    message: 'Skin Purchased!'
  };
}

export function equipShopSkin(
  state: ShopState,
  charId: string,
  skinId: string,
  godMode = false
): { ok: boolean; reason?: string; nextState: ShopState; message?: string } {
  const ch = getShopCharacter(charId);
  if (!ch) return { ok: false, reason: 'Character not found.', nextState: state };
  const skin = ch.skins.find((s) => s.skinId === skinId);
  if (!skin) return { ok: false, reason: 'Skin not found.', nextState: state };
  if (!isShopSkinOwned(state, charId, skinId, godMode)) {
    return { ok: false, reason: 'Purchase skin first.', nextState: state };
  }
  const nextState: ShopState = {
    ...state,
    ownedSkins: { ...state.ownedSkins },
    equippedSkins: { ...state.equippedSkins, [charId]: skinId },
    specialLevels: { ...state.specialLevels }
  };
  return { ok: true, nextState, message: 'Skin Equipped!' };
}

export function upgradeSpecialPower(
  state: ShopState,
  coins: number,
  charId: string,
  targetLevel: 2 | 3,
  godMode = false
): { ok: boolean; reason?: string; nextState: ShopState; nextCoins: number; message?: string } {
  const ch = getShopCharacter(charId);
  if (!ch) return { ok: false, reason: 'Character not found.', nextState: state, nextCoins: coins };

  if (godMode) {
    return { ok: true, nextState: state, nextCoins: coins, message: 'Already Maxed in God Mode!' };
  }

  const cur = state.specialLevels[charId] || 1;
  if (cur >= targetLevel) {
    return { ok: false, reason: 'Already owned.', nextState: state, nextCoins: coins };
  }
  if (targetLevel !== cur + 1) {
    return { ok: false, reason: `Unlock Level ${cur + 1} first!`, nextState: state, nextCoins: coins };
  }

  const def = SPECIAL_LEVEL_DEFS[targetLevel - 1];
  if (coins < def.cost) {
    return { ok: false, reason: 'Not enough coins!', nextState: state, nextCoins: coins };
  }

  const nextState: ShopState = {
    ...state,
    ownedSkins: { ...state.ownedSkins },
    equippedSkins: { ...state.equippedSkins },
    specialLevels: { ...state.specialLevels, [charId]: targetLevel }
  };
  return {
    ok: true,
    nextState,
    nextCoins: Math.max(0, coins - def.cost),
    message: 'Special Power Upgraded!'
  };
}
