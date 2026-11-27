// Extraído do bundle do LaBrute (HAR enviado). Valores do primeiro nível de cada arma.
const WEAPONS={
 "axe": {
  "odds": 3,
  "types": [
   "heavy",
   "blunt"
  ],
  "tempo": 2.3,
  "reversal": -0.2,
  "evasion": -0.4,
  "dexterity": -0.8,
  "block": -0.5,
  "accuracy": 0.5,
  "disarm": 0.1,
  "combo": -0.4,
  "criticalChance": 0,
  "damage": 55,
  "reach": 1,
  "animation": "slash"
 },
 "baton": {
  "odds": 70,
  "types": [
   "long"
  ],
  "tempo": 1,
  "reversal": 0.3,
  "evasion": 0.05,
  "dexterity": 0,
  "block": 0.25,
  "accuracy": 0,
  "disarm": 0.25,
  "combo": 0.1,
  "criticalChance": 0.2,
  "damage": 6,
  "reach": 3,
  "animation": "estoc"
 },
 "broadsword": {
  "odds": 100,
  "types": [
   "sharp"
  ],
  "tempo": 1.2,
  "reversal": 0.1,
  "evasion": 0,
  "dexterity": 0,
  "block": 0.15,
  "accuracy": 0,
  "disarm": 0.15,
  "combo": 0,
  "criticalChance": 0.3,
  "damage": 10,
  "reach": 1,
  "animation": "slash"
 },
 "bumps": {
  "odds": 50,
  "types": [
   "heavy",
   "blunt"
  ],
  "tempo": 2,
  "reversal": -0.3,
  "evasion": -0.3,
  "dexterity": -0.65,
  "block": -0.3,
  "accuracy": 0.3,
  "disarm": 0.1,
  "combo": -0.6,
  "criticalChance": 0.2,
  "damage": 30,
  "reach": 1,
  "animation": "slash"
 },
 "fan": {
  "odds": 2,
  "types": [
   "fast"
  ],
  "tempo": 0.28,
  "reversal": 0.5,
  "evasion": 0.6,
  "dexterity": 0.5,
  "block": -0.5,
  "accuracy": 0,
  "disarm": -0.5,
  "combo": 0.45,
  "criticalChance": 0,
  "damage": 4,
  "reach": 0,
  "animation": "slash"
 },
 "flail": {
  "odds": 4,
  "types": [
   "heavy",
   "blunt"
  ],
  "tempo": 2.2,
  "reversal": 0,
  "evasion": -0.3,
  "dexterity": -1.6,
  "block": -0.5,
  "accuracy": 1.5,
  "disarm": -0.2,
  "combo": 0.3,
  "criticalChance": -0.2,
  "damage": 36,
  "reach": 1,
  "animation": "slash"
 },
 "fryingPan": {
  "odds": 0.4,
  "types": [
   "heavy",
   "blunt"
  ],
  "tempo": 1.2,
  "reversal": 0,
  "evasion": 0,
  "dexterity": 0,
  "block": 0.4,
  "accuracy": 0,
  "disarm": 0,
  "combo": -0.4,
  "criticalChance": 0,
  "damage": 17,
  "reach": 1,
  "animation": "slash"
 },
 "halbard": {
  "odds": 2,
  "types": [
   "long",
   "heavy",
   "sharp"
  ],
  "tempo": 1.8,
  "reversal": 0,
  "evasion": 0,
  "dexterity": -0.4,
  "block": 0,
  "accuracy": 0,
  "disarm": 0.1,
  "combo": 0.1,
  "criticalChance": 0,
  "damage": 24,
  "reach": 4,
  "animation": "slash"
 },
 "hatchet": {
  "odds": 40,
  "types": [
   "heavy",
   "sharp"
  ],
  "tempo": 1.5,
  "reversal": 0,
  "evasion": 0,
  "dexterity": 0,
  "block": -0.1,
  "accuracy": 0,
  "disarm": 0,
  "combo": 0,
  "criticalChance": 0.15,
  "damage": 17,
  "reach": 1,
  "animation": "slash"
 },
 "keyboard": {
  "odds": 0.4,
  "types": [
   "fast",
   "blunt"
  ],
  "tempo": 1,
  "reversal": 0,
  "evasion": 0.1,
  "dexterity": 0.2,
  "block": 0,
  "accuracy": 0,
  "disarm": 0,
  "combo": 0.5,
  "criticalChance": 0,
  "damage": 7,
  "reach": 1,
  "animation": "slash"
 },
 "knife": {
  "odds": 80,
  "types": [
   "fast",
   "sharp"
  ],
  "tempo": 0.6,
  "reversal": 0,
  "evasion": 0.1,
  "dexterity": 0.5,
  "block": 0,
  "accuracy": 0,
  "disarm": 0,
  "combo": 0.3,
  "criticalChance": 0.25,
  "damage": 7,
  "reach": 0,
  "animation": "estoc"
 },
 "lance": {
  "odds": 40,
  "types": [
   "long"
  ],
  "tempo": 1.2,
  "reversal": -0.1,
  "evasion": 0,
  "dexterity": 0,
  "block": 0,
  "accuracy": 0,
  "disarm": 0.1,
  "combo": 0,
  "criticalChance": 0.15,
  "damage": 12,
  "reach": 3,
  "animation": "estoc"
 },
 "leek": {
  "odds": 0.4,
  "types": [
   "fast",
   "blunt"
  ],
  "tempo": 1.1,
  "reversal": 1,
  "evasion": 0,
  "dexterity": -1,
  "block": -0.5,
  "accuracy": 2,
  "disarm": 0,
  "combo": 2,
  "criticalChance": 0,
  "damage": 5,
  "reach": 1,
  "animation": "slash"
 },
 "mammothBone": {
  "odds": 20,
  "types": [
   "heavy",
   "blunt"
  ],
  "tempo": 1.6,
  "reversal": 0,
  "evasion": 0,
  "dexterity": -0.5,
  "block": 0,
  "accuracy": 0.5,
  "disarm": 0.1,
  "combo": -0.1,
  "criticalChance": 0.15,
  "damage": 14,
  "reach": 1,
  "animation": "slash"
 },
 "morningStar": {
  "odds": 6,
  "types": [
   "heavy",
   "blunt"
  ],
  "tempo": 1.5,
  "reversal": 0,
  "evasion": -0.1,
  "dexterity": -0.35,
  "block": 0,
  "accuracy": 0.3,
  "disarm": 0.1,
  "combo": 0,
  "criticalChance": 0.05,
  "damage": 20,
  "reach": 1,
  "animation": "slash"
 },
 "mug": {
  "odds": 0.4,
  "types": [
   "fast"
  ],
  "tempo": 0.9,
  "reversal": 0,
  "evasion": 0.15,
  "dexterity": 0.3,
  "block": -0.1,
  "accuracy": 0,
  "disarm": 0,
  "combo": 0.4,
  "criticalChance": 0,
  "damage": 8,
  "reach": 0,
  "animation": "estoc"
 },
 "noodleBowl": {
  "odds": 0.4,
  "types": [
   "thrown"
  ],
  "tempo": 0.45,
  "reversal": 0,
  "evasion": 0.1,
  "dexterity": 0,
  "block": -0.1,
  "accuracy": 0,
  "disarm": 0,
  "combo": 0.3,
  "criticalChance": 0,
  "damage": 10,
  "reach": 0,
  "animation": "fist"
 },
 "piopio": {
  "odds": 0.4,
  "types": [
   "thrown"
  ],
  "tempo": 0.32,
  "reversal": 0,
  "evasion": 0.5,
  "dexterity": 0,
  "block": -0.1,
  "accuracy": 0,
  "disarm": 0.5,
  "combo": 0,
  "criticalChance": 0,
  "damage": 5,
  "reach": 0,
  "animation": "fist"
 },
 "racquet": {
  "odds": 0.4,
  "types": [
   "fast",
   "blunt"
  ],
  "tempo": 0.8,
  "reversal": 1,
  "evasion": 0.1,
  "dexterity": 0,
  "block": 0.2,
  "accuracy": 0,
  "disarm": 0,
  "combo": 0,
  "criticalChance": 0,
  "damage": 6,
  "reach": 1,
  "animation": "slash"
 },
 "sai": {
  "odds": 6,
  "types": [
   "fast"
  ],
  "tempo": 0.6,
  "reversal": 0,
  "evasion": 0.1,
  "dexterity": 0.25,
  "block": 0.3,
  "accuracy": 0,
  "disarm": 0.75,
  "combo": 0.3,
  "criticalChance": 0,
  "damage": 8,
  "reach": 0,
  "animation": "estoc"
 },
 "scimitar": {
  "odds": 6,
  "types": [
   "sharp"
  ],
  "tempo": 0.8,
  "reversal": 0,
  "evasion": 0,
  "dexterity": 0.2,
  "block": 0.1,
  "accuracy": 0,
  "disarm": 0,
  "combo": 0.15,
  "criticalChance": 0.05,
  "damage": 10,
  "reach": 1,
  "animation": "slash"
 },
 "shuriken": {
  "odds": 8,
  "types": [
   "thrown"
  ],
  "tempo": 0.12,
  "reversal": 0,
  "evasion": 0.15,
  "dexterity": 0,
  "block": -0.1,
  "accuracy": 0,
  "disarm": -0.5,
  "combo": 0.3,
  "criticalChance": 0,
  "damage": 3,
  "reach": 0,
  "animation": "fist"
 },
 "sword": {
  "odds": 4,
  "types": [
   "sharp"
  ],
  "tempo": 1.8,
  "reversal": 0,
  "evasion": -0.2,
  "dexterity": 0.1,
  "block": 0,
  "accuracy": -0.2,
  "disarm": 0.1,
  "combo": 0,
  "criticalChance": 0.05,
  "damage": 28,
  "reach": 2,
  "animation": "slash"
 },
 "trident": {
  "odds": 10,
  "types": [
   "long"
  ],
  "tempo": 1.4,
  "reversal": 0.05,
  "evasion": 0,
  "dexterity": 0,
  "block": 0,
  "accuracy": 0,
  "disarm": 0.2,
  "combo": 0,
  "criticalChance": 0.05,
  "damage": 14,
  "reach": 3,
  "animation": "estoc"
 },
 "trombone": {
  "odds": 0.4,
  "types": [
   "heavy",
   "blunt"
  ],
  "tempo": 2.5,
  "reversal": 0,
  "evasion": 0,
  "dexterity": -0.3,
  "block": 0.2,
  "accuracy": 0.2,
  "disarm": 0.5,
  "combo": 0.3,
  "criticalChance": -0.1,
  "damage": 20,
  "reach": 2,
  "animation": "slash"
 },
 "whip": {
  "odds": 3,
  "types": [
   "long"
  ],
  "tempo": 1.5,
  "reversal": -0.1,
  "evasion": 0.3,
  "dexterity": 0.5,
  "block": -0.2,
  "accuracy": -0.2,
  "disarm": 0.3,
  "combo": 0.35,
  "criticalChance": 0,
  "damage": 10,
  "reach": 5,
  "animation": "whip"
 }
};
const SKILLS={
 "herculeanStrength": {
  "odds": 60,
  "type": "booster"
 },
 "felineAgility": {
  "odds": 60,
  "type": "booster"
 },
 "lightningBolt": {
  "odds": 60,
  "type": "booster"
 },
 "vitality": {
  "odds": 60,
  "type": "booster"
 },
 "immortality": {
  "odds": 0.14,
  "type": "booster"
 },
 "reconnaissance": {
  "odds": 1,
  "type": "booster"
 },
 "deity": {
  "odds": 2,
  "type": "booster"
 },
 "weaponsMaster": {
  "odds": 10,
  "type": "passive"
 },
 "martialArts": {
  "odds": 10,
  "type": "passive"
 },
 "sixthSense": {
  "odds": 20,
  "type": "passive"
 },
 "hostility": {
  "odds": 4,
  "type": "passive"
 },
 "fistsOfFury": {
  "odds": 10,
  "type": "passive"
 },
 "shield": {
  "odds": 10,
  "type": "passive"
 },
 "armor": {
  "odds": 4,
  "type": "passive"
 },
 "toughenedSkin": {
  "odds": 30,
  "type": "passive"
 },
 "untouchable": {
  "odds": 1,
  "type": "passive"
 },
 "sabotage": {
  "odds": 3,
  "type": "passive"
 },
 "shock": {
  "odds": 4,
  "type": "passive"
 },
 "bodybuilder": {
  "odds": 5,
  "type": "passive"
 },
 "relentless": {
  "odds": 4,
  "type": "passive"
 },
 "survival": {
  "odds": 4,
  "type": "passive"
 },
 "leadSkeleton": {
  "odds": 4,
  "type": "passive"
 },
 "balletShoes": {
  "odds": 4,
  "type": "passive"
 },
 "determination": {
  "odds": 4,
  "type": "passive"
 },
 "firstStrike": {
  "odds": 8,
  "type": "passive"
 },
 "resistant": {
  "odds": 3,
  "type": "passive"
 },
 "counterAttack": {
  "odds": 10,
  "type": "passive"
 },
 "ironHead": {
  "odds": 4,
  "type": "passive"
 },
 "thief": {
  "odds": 2.5,
  "type": "super"
 },
 "fierceBrute": {
  "odds": 20,
  "type": "super"
 },
 "tragicPotion": {
  "odds": 8,
  "type": "super"
 },
 "net": {
  "odds": 16,
  "type": "super"
 },
 "bomb": {
  "odds": 6,
  "type": "super"
 },
 "hammer": {
  "odds": 1,
  "type": "super"
 },
 "cryOfTheDamned": {
  "odds": 4,
  "type": "super"
 },
 "hypnosis": {
  "odds": 0.5,
  "type": "super"
 },
 "flashFlood": {
  "odds": 0.5,
  "type": "super"
 },
 "tamer": {
  "odds": 4,
  "type": "super"
 },
 "regeneration": {
  "odds": 3,
  "type": "talent"
 },
 "chef": {
  "odds": 1,
  "type": "talent"
 },
 "spy": {
  "odds": 3,
  "type": "talent"
 },
 "saboteur": {
  "odds": 3,
  "type": "talent"
 },
 "backup": {
  "odds": 5,
  "type": "talent"
 },
 "hideaway": {
  "odds": 5,
  "type": "talent"
 },
 "monk": {
  "odds": 5,
  "type": "talent"
 },
 "vampirism": {
  "odds": 10,
  "type": "super"
 },
 "chaining": {
  "odds": 5,
  "type": "passive"
 },
 "haste": {
  "odds": 5,
  "type": "super"
 },
 "treat": {
  "odds": 20,
  "type": "super"
 },
 "repulse": {
  "odds": 10,
  "type": "passive"
 },
 "fastMetabolism": {
  "odds": 5,
  "type": "passive"
 },
 "mimic": {
  "odds": 5,
  "type": "super"
 },
 "stickyHands": {
  "odds": 5,
  "type": "passive"
 },
 "rewind": {
  "odds": 5,
  "type": "super"
 },
 "reload": {
  "odds": 5,
  "type": "super"
 }
};
