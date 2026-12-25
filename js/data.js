// ============ 游戏数值配置 ============
// 时间做了加速处理：真实 CoC 的小时/天 -> 这里的秒/分钟，节奏更爽快

const GRID = 40;            // 地图 40x40 格
const MAX_TH = 8;           // 大本营最高 8 级

// 等级数组生成器: n 级, 每级由 fn(i) 生成 (i 从 1 开始)
function mkLevels(n, fn) {
  const arr = [];
  for (let i = 1; i <= n; i++) arr.push(fn(i));
  return arr;
}
const R = Math.round;
// 取整到好看的数
function nice(v) {
  if (v < 100) return R(v / 5) * 5;
  if (v < 1000) return R(v / 25) * 25;
  if (v < 10000) return R(v / 100) * 100;
  return R(v / 500) * 500;
}

// ---- 建筑 ----
// maxPerTH[i] = 大本营 i+1 级时该建筑最大数量
// levels[i]: 升到 i+1 级的属性; cost 是"升级到该级"的花费(1 级即建造花费)
const BUILDINGS = {
  town_hall: {
    name: '大本营', icon: '🏰', size: 4, cat: 'army', weight: 3,
    maxPerTH: [1,1,1,1,1,1,1,1],
    desc: '村庄的核心。升级大本营可以解锁更多建筑和兵种。',
    levels: mkLevels(8, i => ({
      cost: { gold: i === 1 ? 0 : nice(400 * Math.pow(3.1, i - 2)) },
      time: i === 1 ? 0 : R(20 * Math.pow(2.1, i - 2)),
      hp: R(1400 * Math.pow(1.2, i - 1)),
      storage: 1000 * i,   // 大本营自带少量存储
    })),
  },
  gold_mine: {
    name: '金矿', icon: '⛏️', size: 3, cat: 'resource', weight: 1,
    maxPerTH: [1,2,3,4,5,6,6,7],
    desc: '从地下开采金币，点击收集。',
    levels: mkLevels(8, i => ({
      cost: { elixir: nice(150 * Math.pow(2.2, i - 1)) },
      time: R(8 * Math.pow(1.9, i - 1)),
      hp: R(360 * Math.pow(1.12, i - 1)),
      rate: R(20 * Math.pow(1.55, i - 1)),      // 每分钟产量
      cap: nice(300 * Math.pow(1.8, i - 1)),    // 存满上限
    })),
  },
  elixir_pump: {
    name: '圣水收集器', icon: '🧪', size: 3, cat: 'resource', weight: 1,
    maxPerTH: [1,2,3,4,5,6,6,7],
    desc: '从地脉抽取圣水，点击收集。',
    levels: mkLevels(8, i => ({
      cost: { gold: nice(150 * Math.pow(2.2, i - 1)) },
      time: R(8 * Math.pow(1.9, i - 1)),
      hp: R(360 * Math.pow(1.12, i - 1)),
      rate: R(20 * Math.pow(1.55, i - 1)),
      cap: nice(300 * Math.pow(1.8, i - 1)),
    })),
  },
  gold_storage: {
    name: '储金罐', icon: '🏦', size: 3, cat: 'resource', weight: 1.5,
    maxPerTH: [1,1,2,2,2,2,3,3],
    desc: '存储金币。升级提高容量，被打时可能被掠夺。',
    levels: mkLevels(8, i => ({
      cost: { elixir: nice(300 * Math.pow(2.4, i - 1)) },
      time: R(10 * Math.pow(1.9, i - 1)),
      hp: R(650 * Math.pow(1.16, i - 1)),
      storage: nice(1500 * Math.pow(2.0, i - 1)),
    })),
  },
  elixir_storage: {
    name: '圣水瓶', icon: '⚗️', size: 3, cat: 'resource', weight: 1.5,
    maxPerTH: [1,1,2,2,2,2,3,3],
    desc: '存储圣水。升级提高容量，被打时可能被掠夺。',
    levels: mkLevels(8, i => ({
      cost: { gold: nice(300 * Math.pow(2.4, i - 1)) },
      time: R(10 * Math.pow(1.9, i - 1)),
      hp: R(650 * Math.pow(1.16, i - 1)),
      storage: nice(1500 * Math.pow(2.0, i - 1)),
    })),
  },
  barracks: {
    name: '兵营', icon: '⛺', size: 3, cat: 'army', weight: 1,
    maxPerTH: [1,1,2,2,3,3,4,4],
    desc: '训练部队。升级解锁更强的兵种，多个兵营可加快训练。',
    levels: mkLevels(10, i => ({
      cost: { elixir: nice(100 * Math.pow(2.35, i - 1)) },
      time: R(6 * Math.pow(1.8, i - 1)),
      hp: R(400 * Math.pow(1.12, i - 1)),
    })),
  },
  army_camp: {
    name: '军营', icon: '🏕️', size: 4, cat: 'army', weight: 1,
    maxPerTH: [1,1,2,2,3,3,4,4],
    desc: '容纳训练好的部队。升级提高容量。',
    levels: mkLevels(8, i => ({
      cost: { elixir: nice(200 * Math.pow(2.5, i - 1)) },
      time: R(10 * Math.pow(1.9, i - 1)),
      hp: R(350 * Math.pow(1.1, i - 1)),
      capacity: [20, 30, 35, 40, 45, 50, 55, 60][i - 1],
    })),
  },
  laboratory: {
    name: '实验室', icon: '🔬', size: 3, cat: 'army', weight: 1,
    maxPerTH: [0,0,1,1,1,1,1,1],
    desc: '研究强化兵种和法术，一次只能研究一项。',
    levels: mkLevels(6, i => ({
      cost: { elixir: nice(2000 * Math.pow(2.4, i - 1)) },
      time: R(30 * Math.pow(1.9, i - 1)),
      hp: R(500 * Math.pow(1.1, i - 1)),
    })),
  },
  spell_factory: {
    name: '法术工厂', icon: '🌀', size: 3, cat: 'army', weight: 1,
    maxPerTH: [0,0,0,1,1,1,1,1],
    desc: '酿造战斗法术。升级解锁新法术并增加容量。',
    levels: mkLevels(4, i => ({
      cost: { gold: nice(5000 * Math.pow(2.5, i - 1)) },
      time: R(40 * Math.pow(2, i - 1)),
      hp: R(500 * Math.pow(1.1, i - 1)),
      capacity: i + 1,
    })),
  },
  cannon: {
    name: '加农炮', icon: '💣', size: 3, cat: 'defense', weight: 1,
    maxPerTH: [1,2,2,3,3,4,5,5],
    desc: '可靠的单体地面防御。',
    defense: { targets: 'ground', range: 8, minRange: 0, attackSpeed: 0.8, splash: 0 },
    levels: mkLevels(8, i => ({
      cost: { gold: nice(180 * Math.pow(2.4, i - 1)) },
      time: R(6 * Math.pow(1.85, i - 1)),
      hp: R(400 * Math.pow(1.14, i - 1)),
      dps: R(8 * Math.pow(1.28, i - 1)),
    })),
  },
  archer_tower: {
    name: '箭塔', icon: '🏹', size: 3, cat: 'defense', weight: 1,
    maxPerTH: [0,1,1,2,3,3,4,4],
    desc: '对空对地都能攻击的远程防御。',
    defense: { targets: 'both', range: 10, minRange: 0, attackSpeed: 0.7, splash: 0 },
    levels: mkLevels(8, i => ({
      cost: { gold: nice(700 * Math.pow(2.2, i - 1)) },
      time: R(10 * Math.pow(1.85, i - 1)),
      hp: R(360 * Math.pow(1.14, i - 1)),
      dps: R(9 * Math.pow(1.26, i - 1)),
    })),
  },
  mortar: {
    name: '迫击炮', icon: '🎯', size: 3, cat: 'defense', weight: 1.2,
    maxPerTH: [0,0,1,1,2,2,3,3],
    desc: '远程范围杀伤，但打不到太近的敌人。',
    defense: { targets: 'ground', range: 13, minRange: 4, attackSpeed: 5, splash: 1.5 },
    levels: mkLevels(8, i => ({
      cost: { gold: nice(4000 * Math.pow(2, i - 1)) },
      time: R(20 * Math.pow(1.8, i - 1)),
      hp: R(400 * Math.pow(1.14, i - 1)),
      dps: R(4 * Math.pow(1.28, i - 1)),
    })),
  },
  wizard_tower: {
    name: '法师塔', icon: '🔮', size: 3, cat: 'defense', weight: 1.2,
    maxPerTH: [0,0,0,0,1,2,2,3],
    desc: '短程溅射魔法，克制人海战术，对空对地。',
    defense: { targets: 'both', range: 7, minRange: 0, attackSpeed: 1.3, splash: 1 },
    levels: mkLevels(6, i => ({
      cost: { gold: nice(9000 * Math.pow(2, i - 1)) },
      time: R(30 * Math.pow(1.8, i - 1)),
      hp: R(600 * Math.pow(1.14, i - 1)),
      dps: R(10 * Math.pow(1.3, i - 1)),
    })),
  },
  air_defense: {
    name: '防空火箭', icon: '🚀', size: 3, cat: 'defense', weight: 1.2,
    maxPerTH: [0,0,0,1,1,2,2,3],
    desc: '对空火力极强，但无法攻击地面。',
    defense: { targets: 'air', range: 10, minRange: 0, attackSpeed: 1, splash: 0 },
    levels: mkLevels(6, i => ({
      cost: { gold: nice(5000 * Math.pow(2.1, i - 1)) },
      time: R(25 * Math.pow(1.8, i - 1)),
      hp: R(700 * Math.pow(1.14, i - 1)),
      dps: R(65 * Math.pow(1.25, i - 1)),
    })),
  },
  frost_tower: {
    name: '寒霜塔', icon: '❄️', size: 3, cat: 'defense', weight: 1.2,
    maxPerTH: [0,0,0,0,1,1,2,2],
    desc: '射出冰棱，伤害不高，但会让一片敌人减速。对空对地。',
    defense: { targets: 'both', range: 8, minRange: 0, attackSpeed: 1.4, splash: 1.3, slow: 2.2 },
    levels: mkLevels(6, i => ({
      cost: { gold: nice(8000 * Math.pow(2, i - 1)) },
      time: R(28 * Math.pow(1.8, i - 1)),
      hp: R(650 * Math.pow(1.14, i - 1)),
      dps: R(6 * Math.pow(1.26, i - 1)),
    })),
  },
  hero_altar: {
    name: '英雄祭坛', icon: '👑', size: 3, cat: 'army', weight: 1,
    maxPerTH: [0,1,1,1,1,1,1,1],
    desc: '召唤英雄出战。英雄由你亲自操控，每位英雄有三个技能。',
    levels: [{ cost: { elixir: 1200 }, time: 10, hp: 900 }],
  },
  wall: {
    name: '城墙', icon: '🧱', size: 1, cat: 'defense', weight: 0,
    maxPerTH: [0, 25, 50, 75, 100, 125, 150, 175],
    desc: '阻挡地面部队的坚固城墙，升级瞬间完成。',
    levels: mkLevels(8, i => ({
      cost: { gold: [50, 200, 700, 2000, 5000, 10000, 20000, 40000][i - 1] },
      time: 0,
      hp: [300, 500, 800, 1400, 2000, 3000, 4000, 5500][i - 1],
    })),
  },
  builder_hut: {
    name: '建筑工人小屋', icon: '🛖', size: 2, cat: 'army', weight: 0.5,
    maxPerTH: [5,5,5,5,5,5,5,5],
    desc: '每个小屋提供一名建筑工人，可同时进行更多建造。',
    levels: [{ cost: { gems: 0 }, time: 0, hp: 250 }],
  },
};

// v2 平衡：加入英雄、战意与殉爆后进攻方更强，建筑耐久与火力同步上调
for (const t in BUILDINGS) if (t !== 'wall') for (const l of BUILDINGS[t].levels) { l.hp = R(l.hp * 1.3); if (l.dps) l.dps = R(l.dps * 1.4); }

// 各栋建筑用宝石购买的价格（第 n 个工人小屋）
const BUILDER_HUT_GEM_COST = [0, 0, 250, 600, 1200]; // 前两个免费(初始就有)

// ---- 兵种 ----
const TROOPS = {
  barbarian: {
    name: '野蛮人', icon: '🗡️', housing: 1, speed: 2.4, range: 0.5,
    attackSpeed: 1, dps: 12, hp: 65, move: 'ground', attacks: 'ground',
    prefer: null, cost: 25, trainTime: 3, unlockBarracks: 1, maxLevel: 8,
    desc: '抡着大剑往前冲，见什么砍什么。',
  },
  archer: {
    name: '弓箭手', icon: '🏹', housing: 1, speed: 2.6, range: 3.5,
    attackSpeed: 1, dps: 10, hp: 30, move: 'ground', attacks: 'both', shot: 'arrow',
    prefer: null, cost: 60, trainTime: 5, unlockBarracks: 2, maxLevel: 8,
    desc: '远程输出，可以隔着城墙射击。',
  },
  goblin: {
    name: '哥布林', icon: '👺', housing: 1, speed: 3.6, range: 0.5,
    attackSpeed: 1, dps: 14, hp: 34, move: 'ground', attacks: 'ground',
    prefer: 'resource', preferMult: 2, cost: 30, trainTime: 5, unlockBarracks: 3, maxLevel: 8,
    desc: '见钱眼开，优先攻击资源建筑且伤害翻倍。',
  },
  giant: {
    name: '巨人', icon: '🦣', housing: 5, speed: 1.4, range: 0.6,
    attackSpeed: 2, dps: 16, hp: 420, move: 'ground', attacks: 'ground',
    prefer: 'defense', cost: 280, trainTime: 15, unlockBarracks: 4, maxLevel: 8,
    desc: '皮糙肉厚的肉盾，优先攻击防御建筑。',
  },
  wall_breaker: {
    name: '炸弹人', icon: '💀', housing: 2, speed: 3.2, range: 0.4,
    attackSpeed: 1, dps: 15, hp: 30, move: 'ground', attacks: 'ground',
    prefer: 'wall', wallMult: 40, suicide: true, splash: 1.5,
    cost: 600, trainTime: 15, unlockBarracks: 5, maxLevel: 6,
    desc: '抱着炸弹冲向城墙，对城墙造成 40 倍伤害。',
  },
  balloon: {
    name: '气球兵', icon: '🎈', housing: 5, speed: 1.2, range: 0.5,
    attackSpeed: 3, dps: 36, hp: 220, move: 'air', attacks: 'ground',
    prefer: 'defense', deathDamage: 60, deathSplash: 1.5,
    cost: 2200, trainTime: 20, unlockBarracks: 6, maxLevel: 6,
    desc: '飞跃城墙投掷炸弹，优先攻击防御，坠毁时爆炸。',
  },
  wizard: {
    name: '法师', icon: '🧙', housing: 4, speed: 2.2, range: 3,
    attackSpeed: 1.5, dps: 50, hp: 100, move: 'ground', attacks: 'both',
    splash: 0.9, shot: 'fire', prefer: null, cost: 1800, trainTime: 20, unlockBarracks: 7, maxLevel: 6,
    desc: '投掷火球的范围输出核心。',
  },
  healer: {
    name: '天使', icon: '👼', housing: 14, speed: 1.6, range: 4,
    attackSpeed: 1, dps: 0, heal: 40, hp: 550, move: 'air', attacks: 'none',
    prefer: null, cost: 6000, trainTime: 40, unlockBarracks: 8, maxLevel: 5,
    desc: '不会攻击，持续治疗受伤的地面部队。',
  },
  dragon: {
    name: '飞龙', icon: '🐉', housing: 20, speed: 1.6, range: 2,
    attackSpeed: 1.5, dps: 130, hp: 2000, move: 'air', attacks: 'both',
    splash: 1.3, shot: 'fire', prefer: null, cost: 26000, trainTime: 60, unlockBarracks: 9, maxLevel: 5,
    desc: '喷吐烈焰的空中霸主。',
  },
  pekka: {
    name: '重甲战魔', icon: '🤖', housing: 25, speed: 1.6, range: 0.6,
    attackSpeed: 1.8, dps: 240, hp: 3000, move: 'ground', attacks: 'ground',
    prefer: null, cost: 30000, trainTime: 60, unlockBarracks: 10, maxLevel: 5,
    desc: '全身重甲，双剑劈开一切。造价高，也最能扛。',
  },
};
const TROOP_ORDER = ['barbarian','archer','goblin','giant','wall_breaker','balloon','wizard','healer','dragon','pekka'];

// 兵种等级带来的属性倍率
function troopLevelMult(level) { return Math.pow(1.18, level - 1); }
// 研究费用(圣水)与时间
function researchCost(type, toLevel) {
  const t = TROOPS[type] || SPELLS[type];
  const base = (t.cost || 1000) * 8;
  return { elixir: nice(base * Math.pow(1.9, toLevel - 2)), time: R(20 * Math.pow(1.7, toLevel - 2)) };
}
// 研究需要的实验室等级
function researchLabNeed(toLevel) { return Math.max(1, toLevel - 1); }

// ---- 法术 ----
const SPELLS = {
  lightning: {
    name: '雷电法术', icon: '⚡', unlockFactory: 1, cost: 800, brewTime: 20, maxLevel: 6,
    radius: 2, damage: 320,
    desc: '召唤闪电轰击一小片区域。',
  },
  heal: {
    name: '治疗法术', icon: '💖', unlockFactory: 2, cost: 1500, brewTime: 25, maxLevel: 6,
    radius: 3.5, hps: 60, duration: 10,
    desc: '在区域内持续治疗己方部队。',
  },
  rage: {
    name: '狂暴法术', icon: '😡', unlockFactory: 3, cost: 2200, brewTime: 30, maxLevel: 5,
    radius: 3.5, boost: 1.7, duration: 12,
    desc: '区域内部队移动与攻击大幅提升。',
  },
};
const SPELL_ORDER = ['lightning', 'heal', 'rage'];
function spellLevelMult(level) { return Math.pow(1.2, level - 1); }

// ---- 英雄：由玩家直接操控 ----
const HEROES = {
  chief: {
    name: '雷岩酋长', title: '破阵先锋', hero: true, model: 'chief', speed: 2.7, range: 0.9, attackSpeed: 1.0, dps: 105, hp: 1500,
    move: 'ground', attacks: 'ground', splash: 0.9, prefer: null, aggro: 4,
    desc: '扛着雷锤冲在最前面，擅长砸开城墙、震晕防御塔。',
    skills: [
      { key: 'leap', name: '裂地跃击', cd: 14, desc: '跃向附近最密集的敌群，砸出范围伤害并震晕防御 2.5 秒' },
      { key: 'whirl', name: '旋风雷锤', cd: 18, desc: '旋转 4 秒，持续伤害周围一切敌人，移动加快' },
      { key: 'cry', name: '先祖战吼', cd: 26, desc: '附近友军攻速和移速提高 45%，并回复 20% 生命，持续 8 秒' },
    ],
  },
  ranger: {
    name: '霜羽游侠', title: '寒夜猎手', hero: true, model: 'ranger', speed: 3.1, range: 5.5, attackSpeed: 0.75, dps: 110, hp: 850,
    move: 'ground', attacks: 'both', splash: 0, prefer: null, shot: 'ice', aggro: 6.5,
    desc: '在远处精准点杀，能冻住防御塔，给部队打开缺口。',
    skills: [
      { key: 'freeze', name: '冰封箭雨', cd: 18, desc: '冰箭覆盖目标周围，造成伤害并冻结 4 秒' },
      { key: 'veil', name: '影羽庇护', cd: 24, desc: '自己和附近友军隐身 3.5 秒，防御塔无法锁定' },
      { key: 'pierce', name: '穿云一箭', cd: 14, desc: '射出贯穿全场的巨箭，伤害直线上的所有敌人' },
    ],
  },
};
const HERO_ORDER = ['chief', 'ranger'];
const HERO_MAX = 24;
const heroMult = lv => Math.pow(1.095, lv - 1);
const heroCost = lv => ({ elixir: nice(700 * Math.pow(1.36, lv - 1)) });
const heroCap = th => Math.min(HERO_MAX, th * 3);

// ---- 血月敌军 ----
const HOSTILES = {
  ghoul: { name: '尸鬼', speed: 2.3, range: 0.5, attackSpeed: 1, dps: 13, hp: 75, move: 'ground', attacks: 'ground', prefer: null },
  shade: { name: '幽影射手', speed: 2.1, range: 4, attackSpeed: 1.1, dps: 15, hp: 48, move: 'ground', attacks: 'both', prefer: null, shot: 'dark' },
  bat: { name: '血翼蝠', speed: 3.3, range: 0.6, attackSpeed: 0.8, dps: 11, hp: 55, move: 'air', attacks: 'ground', prefer: 'resource', preferMult: 1.5 },
  brute: { name: '重甲食人魔', speed: 1.35, range: 0.7, attackSpeed: 1.8, dps: 40, hp: 720, move: 'ground', attacks: 'ground', prefer: 'defense' },
  wall_breaker: null,
  golem: { name: '熔心巨像', speed: 0.95, range: 1.2, attackSpeed: 2.2, dps: 150, hp: 6800, move: 'ground', attacks: 'ground', prefer: null, splash: 1.8, boss: true, deathDamage: 400, deathSplash: 3 },
};
HOSTILES.wall_breaker = { ...TROOPS.wall_breaker, name: '自爆骷髅' };

// ---- 遗物（天空远征）：在一局内持续生效 ----
const RELICS = {
  hammer:   { name: '碎城锤',   icon: 'shield', tier: 1, desc: '部队对城墙伤害 ×4', mod: m => { m.wallDmg *= 4; } },
  fang:     { name: '吸血獠牙', icon: 'barbarian', tier: 1, desc: '近战部队攻击时，回复造成伤害的 30%', mod: m => { m.vamp += 0.3; } },
  powder:   { name: '连环火药', icon: 'wall_breaker', tier: 2, desc: '任何建筑被摧毁时都会爆炸，波及周围建筑', mod: m => { m.powder += 1; } },
  twin:     { name: '双生战旗', icon: 'barracks', tier: 2, desc: '每部署 4 个部队，额外获赠 1 个同类', mod: m => { m.twin = 4; } },
  thunder:  { name: '雷神之眼', icon: 'lightning', tier: 2, desc: '摧毁防御时，落雷劈向最近的另一座防御', mod: m => { m.thunder += 1; } },
  boots:    { name: '疾风靴',   icon: 'goblin', tier: 1, desc: '全军移动速度 +30%', mod: m => { m.troopSpd *= 1.3; } },
  brew:     { name: '巨人秘药', icon: 'giant', tier: 1, desc: '全军生命 +35%，体型变大', mod: m => { m.troopHp *= 1.35; m.big = 1; } },
  totem:    { name: '不灭图腾', icon: 'healer', tier: 2, desc: '部队阵亡时有 30% 概率以半血站起来', mod: m => { m.revive += 0.3; } },
  goblet:   { name: '贪婪之杯', icon: 'gold_storage', tier: 1, desc: '战利品 +60%', mod: m => { m.loot *= 1.6; } },
  drum:     { name: '狂战鼓',   icon: 'scroll', tier: 1, desc: '战意获取 +80%', mod: m => { m.zeal *= 1.8; } },
  blade:    { name: '王者之刃', icon: 'chief', tier: 2, desc: '英雄伤害 +60%，技能冷却 -20%', mod: m => { m.heroDmg *= 1.6; m.heroCd *= 0.8; } },
  frostcore:{ name: '寒冰之心', icon: 'frost_tower', tier: 2, desc: '英雄释放技能时，冻结附近防御 2 秒', mod: m => { m.heroFreeze += 2; } },
  oil:      { name: '猛火油',   icon: 'wizard', tier: 1, desc: '全军伤害 +25%', mod: m => { m.troopDmg *= 1.25; } },
  smoke:    { name: '迷雾弹',   icon: 'balloon', tier: 1, desc: '部队登陆后 4 秒内不会被锁定', mod: m => { m.stealth = 4; } },
};
// ---- 战术（血月守夜）：每打退一波三选一，只在当晚生效 ----
const PERKS = {
  rapid:   { name: '急速装填', icon: 'cannon', desc: '所有防御攻速 +25%', max: 4, mod: m => { m.defSpd *= 1.25; } },
  heavy:   { name: '重型弹头', icon: 'mortar', desc: '所有防御伤害 +30%', max: 4, mod: m => { m.defDmg *= 1.3; } },
  scope:   { name: '瞭望高台', icon: 'laboratory', desc: '所有防御射程 +1.5 格', max: 2, mod: m => { m.defRange += 1.5; } },
  volley:  { name: '箭雨齐发', icon: 'archer_tower', desc: '箭塔每次多射 2 支箭', max: 2, mod: m => { m.volley += 2; } },
  blast:   { name: '开花炮弹', icon: 'cannon', desc: '加农炮命中后爆炸，伤害周围敌人', max: 1, mod: m => { m.cannonSplash = 1.4; } },
  thorns:  { name: '荆棘城墙', icon: 'wall', desc: '攻击城墙的敌人每次受到 25 点反伤（随夜数提高）', max: 3, mod: m => { m.thorns += 25; } },
  chill:   { name: '霜华蔓延', icon: 'frost_tower', desc: '迫击炮与法师塔命中时也会减速敌人', max: 1, mod: m => { m.chill = 1; } },
  mend:    { name: '连夜抢修', icon: 'builder_hut', desc: '立即修复所有受损建筑，被毁的防御以半血重建', max: 5, now: 1, mod: m => { m.mend += 1; } },
  warlord: { name: '战神附体', icon: 'chief', desc: '英雄伤害 +50%，生命 +40%', max: 3, mod: m => { m.heroDmg *= 1.5; m.heroHp *= 1.4; } },
  focus:   { name: '凝神',     icon: 'ranger', desc: '英雄技能冷却 -30%', max: 2, mod: m => { m.heroCd *= 0.7; } },
  militia: { name: '民兵集结', icon: 'barracks', desc: '每波开始时，6 名民兵在大本营旁集结', max: 3, mod: m => { m.militia += 6; } },
  storm:   { name: '引雷针',   icon: 'lightning', desc: '每隔 5 秒，落雷劈中一个随机敌人', max: 3, mod: m => { m.storm += 1; } },
};
const baseMods = () => ({ wallDmg: 1, vamp: 0, powder: 0, twin: 0, thunder: 0, troopSpd: 1, troopHp: 1, troopDmg: 1, big: 0, revive: 0, loot: 1, zeal: 1, heroDmg: 1, heroHp: 1, heroCd: 1, heroFreeze: 0, stealth: 0, defSpd: 1, defDmg: 1, defRange: 0, volley: 0, cannonSplash: 0, thorns: 0, chill: 0, mend: 0, militia: 0, storm: 0 });

// 摧毁后会殉爆的建筑：半径 / 伤害占比
const VOLATILE = {
  elixir_storage: { r: 3.4, dmg: 250, pal: 'elixir' }, elixir_pump: { r: 2.6, dmg: 95, pal: 'elixir' },
  spell_factory: { r: 3.4, dmg: 230, pal: 'elixir' }, air_defense: { r: 2.8, dmg: 150, pal: 'fire' },
};

// ---- 首领任务 ----
const QUESTS = [
  { id: 'collect', name: '收获时刻', desc: '收集 3 次资源', cur: s => s.stats.collects, need: 3, reward: { gold: 3000, elixir: 3000 } },
  { id: 'raid1', name: '初次登岛', desc: '发动 1 次进攻并取得胜利', cur: s => s.stats.wins, need: 1, reward: { gems: 40 } },
  { id: 'skill', name: '英雄出手', desc: '在战斗中释放 5 次英雄技能', cur: s => s.stats.skills, need: 5, reward: { elixir: 8000 } },
  { id: 'night1', name: '守住第一夜', desc: '度过第 1 个血月之夜', cur: s => s.stats.night, need: 1, reward: { gems: 60 } },
  { id: 'build', name: '添砖加瓦', desc: '完成 3 次升级或建造', cur: s => s.stats.builds, need: 3, reward: { gold: 10000 } },
  { id: 'chain', name: '一点就着', desc: '引发 6 次建筑殉爆', cur: s => s.stats.chains, need: 6, reward: { gems: 40 } },
  { id: 'relic', name: '远征起航', desc: '在天空远征中获得 3 件遗物', cur: s => s.stats.relics, need: 3, reward: { gems: 60 } },
  { id: 'hero5', name: '英雄成长', desc: '任意英雄达到 5 级', cur: s => Math.max(...HERO_ORDER.map(h => s.heroes[h] || 1)), need: 5, reward: { elixir: 15000 } },
  { id: 'star9', name: '摘星者', desc: '累计获得 9 颗星', cur: s => s.stats.stars, need: 9, reward: { gems: 80 } },
  { id: 'night3', name: '不眠之夜', desc: '度过第 3 个血月之夜', cur: s => s.stats.night, need: 3, reward: { gems: 100 } },
  { id: 'kill', name: '驱散黑暗', desc: '消灭 200 个血月敌军', cur: s => s.stats.kills, need: 200, reward: { gold: 30000 } },
  { id: 'boss', name: '云端王座', desc: '通关 1 次天空远征', cur: s => s.stats.runs, need: 1, reward: { gems: 200 } },
  { id: 'night5', name: '巨像陨落', desc: '度过第 5 夜，击败熔心巨像', cur: s => s.stats.night, need: 5, reward: { gems: 250 } },
  { id: 'th7', name: '更上层楼', desc: '大本营升到 7 级', cur: s => (s.buildings.find(b => b.type === 'town_hall') || {}).level || 1, need: 7, reward: { gems: 150 } },
];

// ---- 障碍物 ----
const OBSTACLES = [
  { key: 'tree1', name: '橡树', icon: '🌳', size: 2, cost: { gold: 200 }, gems: [0, 3] },
  { key: 'tree2', name: '松树', icon: '🌲', size: 2, cost: { elixir: 200 }, gems: [0, 3] },
  { key: 'bush', name: '灌木', icon: '🌿', size: 1, cost: { gold: 80 }, gems: [0, 1] },
  { key: 'rock', name: '岩石', icon: '🪨', size: 2, cost: { elixir: 300 }, gems: [0, 2] },
  { key: 'gembox', name: '宝石箱', icon: '🎁', size: 2, cost: { elixir: 500 }, gems: [20, 25] },
];

// 商店分类
const SHOP_CATS = [
  { key: 'resource', name: '资源' },
  { key: 'army', name: '军事' },
  { key: 'defense', name: '防御' },
];

// ---- 通用工具 ----
function fmt(n) {
  if (n < 0) return '-' + fmt(-n);
  n = Math.floor(n);
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
function fmtTime(sec) {
  sec = Math.ceil(sec);
  if (sec < 60) return sec + '秒';
  if (sec < 3600) return Math.floor(sec / 60) + '分' + (sec % 60 ? sec % 60 + '秒' : '');
  return Math.floor(sec / 3600) + '时' + Math.floor((sec % 3600) / 60) + '分';
}
// 加速完成的宝石花费
function gemCostForTime(sec) { return Math.max(1, Math.ceil(sec / 15)); }
function costText(cost) {
  const parts = [];
  if (cost.gold) parts.push(ic('gold') + fmt(cost.gold));
  if (cost.elixir) parts.push(ic('elixir') + fmt(cost.elixir));
  if (cost.gems) parts.push(ic('gems') + fmt(cost.gems));
  return parts.join(' ') || '免费';
}
const ic = (name, cls = '') => `<i class="ic ic-${name} ${cls}"></i>`;
