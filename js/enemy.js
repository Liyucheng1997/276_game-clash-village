// ============ 阵型与敌方浮岛生成 ============
// 地图划成 7×7 的街区（间距 5 格），街区之间留一条墙线，天然形成分仓阵型
const Layout = {
  org: i => 18 + 5 * i, line: i => 17 + 5 * i,
  ring(n) { const c = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.max(Math.abs(i), Math.abs(j)) === n) c.push([i, j]); return c; },
  // cells: 围在墙里的街区集合；merge(a,b) 返回 true 则两格之间不砌墙
  walls(cells, merge) {
    const has = new Set(cells.map(c => c.join())), W = new Set(), add = (x, y) => W.add(x + ',' + y);
    const seg = (i, j, d) => { const x0 = this.line(i), y0 = this.line(j); for (let k = 0; k <= 5; k++) { if (d === 'w') add(x0, y0 + k); if (d === 'e') add(x0 + 5, y0 + k); if (d === 'n') add(x0 + k, y0); if (d === 's') add(x0 + k, y0 + 5); } };
    for (const [i, j] of cells) for (const [d, di, dj] of [['w', -1, 0], ['e', 1, 0], ['n', 0, -1], ['s', 0, 1]]) { const nb = has.has([i + di, j + dj].join()); if (nb && merge && merge([i, j], [i + di, j + dj])) continue; seg(i, j, d); }
    return [...W].map(k => k.split(',').map(Number));
  },
  shuffle(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
};

const EnemyGen = {
  names: ['骷髅海盗团', '雷霆部落', '黑石军团', '迷雾村庄', '野猪骑士团', '龙息谷', '钻石矿工', '孤狼部落', '暗夜守望', '咸鱼突击队', '蘑菇王国', '铁壁要塞', '风车镇', '云端遗民'],
  generate(playerTH, trophies = 0, o = {}) {
    const r = o.seed ? rng(o.seed) : Math.random, rnd = (a, b) => a + Math.floor(r() * (b - a + 1));
    const th = clamp(o.th ?? playerTH + (r() < 0.25 ? 1 : 0) - (r() < 0.3 ? 1 : 0), 1, MAX_TH), base = Math.max(1, th - 1 + (o.lv || 0)), lvl = t => clamp(base + rnd(-1, 1), 1, BUILDINGS[t].levels.length);
    const bs = [], used = new Set(); let id = 1;
    const put = (type, cell, level) => { const size = BUILDINGS[type].size, [i, j] = cell, free = 4 - size, dx = free ? (i < 0 ? free : i > 0 ? 0 : rnd(0, free)) : 0, dy = free ? (j < 0 ? free : j > 0 ? 0 : rnd(0, free)) : 0; bs.push({ id: id++, type, level: level || lvl(type), x: Layout.org(i) + dx, y: Layout.org(j) + dy }); used.add(cell.join()); };
    const n = t => BUILDINGS[t].maxPerTH[th - 1];
    // 阵型：城墙圈住的街区形状
    const r1 = Layout.ring(1), shapes = [
      { min: 1, cells: [[0, 0]] }, { min: 3, cells: [[0, 0], [1, 0]] }, { min: 3, cells: [[0, 0], [0, 1]] }, { min: 4, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
      { min: 5, cells: [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] }, { min: 6, cells: [[0, 0], ...r1] }, { min: 6, cells: [[0, 0], ...r1], merge: (a, b) => a.join() !== '0,0' && b.join() !== '0,0' },
      { min: 6, cells: [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]] }, { min: 7, cells: [[0, 0], ...r1, [2, 0], [-2, 0], [0, 2], [0, -2]], merge: (a, b) => (a.join() === '0,0') !== (b.join() === '0,0') ? false : Math.max(...a.map(Math.abs), ...b.map(Math.abs)) < 2 && r() < 0.35 },
    ];
    const fit = shapes.filter(s => s.min <= th).map(s => ({ s, w: Layout.walls(s.cells, s.merge) })).filter(x => x.w.length <= Math.max(20, n('wall') + 12)).sort((a, b) => b.w.length - a.w.length), pick = fit[Math.min(fit.length - 1, rnd(0, 2))];
    put('town_hall', [0, 0], th);
    const inner = Layout.shuffle(pick.s.cells.filter(c => c.join() !== '0,0'), r), mid = Layout.shuffle([...r1, ...Layout.ring(2)].filter(c => !inner.some(q => q.join() === c.join())), r), far = Layout.shuffle(Layout.ring(3), r);
    const list = (...t) => t.flatMap(k => Array(n(k)).fill(k)), order = [...Layout.shuffle(list('mortar', 'wizard_tower', 'air_defense', 'frost_tower'), r).slice(0, 5), ...Layout.shuffle(list('gold_storage', 'elixir_storage'), r)];
    const rest = Layout.shuffle([...list('mortar', 'wizard_tower', 'air_defense', 'frost_tower')].filter((t, i, a) => true), r); const cnt = {}; for (const t of order) cnt[t] = (cnt[t] || 0) + 1; for (const t of ['mortar', 'wizard_tower', 'air_defense', 'frost_tower']) for (let i = cnt[t] || 0; i < n(t); i++) order.push(t); void rest;
    const tough = Layout.shuffle(list('cannon', 'archer_tower'), r); if (o.elite) tough.push('archer_tower', 'cannon');
    // 防御要分散在四面：按角度轮流落位
    const spread = mid.sort((a, b) => Math.max(...a.map(Math.abs)) - Math.max(...b.map(Math.abs)) || r() - 0.5);
    const cells = [...inner, ...spread]; for (const t of [...order, ...tough]) { const c = cells.find(c => !used.has(c.join())); c && put(t, c); }
    const soft = [...Array(Math.min(5, n('gold_mine'))).fill('gold_mine'), ...Array(Math.min(5, n('elixir_pump'))).fill('elixir_pump'), ...Array(Math.min(3, n('barracks'))).fill('barracks'), ...Array(Math.min(3, n('army_camp'))).fill('army_camp'), ...list('laboratory', 'spell_factory'), 'builder_hut', 'builder_hut'];
    const farMid = Layout.shuffle([...spread.filter(c => !used.has(c.join())), ...far.filter(c => Math.abs(c[0]) + Math.abs(c[1]) < 6)], r); for (const t of Layout.shuffle(soft, r)) { const c = farMid.find(c => !used.has(c.join())); c && put(t, c); }
    const occ = new Set(); for (const b of bs) for (let x = 0; x < BUILDINGS[b.type].size; x++) for (let y = 0; y < BUILDINGS[b.type].size; y++) occ.add((b.x + x) + ',' + (b.y + y));
    if (n('wall')) for (const [x, y] of pick.w) if (!occ.has(x + ',' + y)) { bs.push({ id: id++, type: 'wall', level: clamp(base + (o.elite ? 1 : 0), 1, 8), x, y }); occ.add(x + ',' + y); }
    const biome = o.biome || ['grass', 'grass', 'autumn', 'snow', 'ember'][rnd(0, 4)], obstacles = [], kinds = { grass: ['tree1', 'tree2', 'bush', 'rock'], autumn: ['tree1', 'tree1', 'bush', 'rock'], snow: ['tree2', 'tree2', 'rock'], ember: ['rock', 'rock', 'tree2'] }[biome];
    for (let i = 0; i < 9; i++) for (let t = 0; t < 30; t++) { const key = kinds[rnd(0, kinds.length - 1)], size = OBSTACLES.find(q => q.key === key).size, x = rnd(2, GRID - 4), y = rnd(2, GRID - 4); let ok = true; for (let a = -1; a <= size; a++) for (let b = -1; b <= size; b++) if (occ.has((x + a) + ',' + (y + b))) ok = false; if (!ok) continue; obstacles.push({ id: 9000 + i, key, x, y, size }); for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) occ.add((x + a) + ',' + (y + b)); break; }
    const scale = 1 + trophies / 1400, bl = 620 * Math.pow(th, 1.95) * scale * (o.loot || 1);
    return { name: o.name || this.names[rnd(0, this.names.length - 1)], th, buildings: bs, obstacles, biome, elite: o.elite, boss: o.boss, loot: { gold: R(bl * (0.7 + r() * 0.8)), elixir: R(bl * (0.7 + r() * 0.8)) }, trophies: Math.max(8, R(22 + (r() - 0.4) * 14 + (th - playerTH) * 7)) };
  },
};

// 六本体验村庄
Game.createVillage = function () {
  const s = this.state; Object.assign(s, { buildings: [], obstacles: [], nextId: 1, trainQueue: [], brewQueue: [], research: null, gold: 72000, elixir: 64000, gems: 450, trophies: 850, xp: 23040, army: { barbarian: 20, archer: 20, giant: 8, wall_breaker: 5, wizard: 5 }, spells: { lightning: 1, heal: 1 }, troopLevels: {} });
  const at = (type, lv, i, j, dx = 0, dy = 0) => this.addBuilding(type, lv, Layout.org(i) + dx, Layout.org(j) + dy);
  at('town_hall', 6, 0, 0);
  at('gold_storage', 6, -1, 0, 1); at('elixir_storage', 6, 1, 0); at('gold_storage', 6, 1, -1, 0, 1); at('elixir_storage', 6, -1, 1, 1);
  at('mortar', 4, 0, -1, 0, 1); at('mortar', 4, 0, 1); at('wizard_tower', 3, -1, -1, 1, 1); at('wizard_tower', 3, 1, 1); 
  at('air_defense', 4, -2, 0, 1); at('air_defense', 4, 2, 0); at('frost_tower', 3, 0, -2, 0, 1); at('hero_altar', 1, 0, 2);
  at('cannon', 6, -2, -1, 1); at('cannon', 6, 2, 1); at('cannon', 6, 1, -2, 0, 1); at('cannon', 6, -1, 2, 1);
  at('archer_tower', 6, -1, -2, 0, 1); at('archer_tower', 6, 2, -1); at('archer_tower', 6, 1, 2);
  at('gold_mine', 6, -3, -1); at('gold_mine', 6, -3, 0); at('gold_mine', 6, -3, 1); at('gold_mine', 5, -2, 2, 1); at('elixir_pump', 6, 3, -1); at('elixir_pump', 6, 3, 0); at('elixir_pump', 6, 3, 1); at('elixir_pump', 5, 2, 2);
  at('barracks', 6, -2, -2, 0, 0); at('barracks', 6, 2, -2); at('laboratory', 4, 0, -3); at('spell_factory', 2, -2, 1, 1);
  at('army_camp', 5, 0, 3); at('army_camp', 5, 2, 3); at('army_camp', 5, -2, 3); at('builder_hut', 1, -1, -3, 0, 1); at('builder_hut', 1, 1, -3, 1, 1);
  for (const [x, y] of Layout.walls([[0, 0], ...Layout.ring(1)])) if (this.canPlace(x, y, 1, null)) this.addBuilding('wall', 5, x, y);
  for (const [x, y, key] of [[3, 5, 'tree1'], [34, 4, 'tree2'], [36, 28, 'tree1'], [3, 29, 'tree2'], [22, 34, 'rock'], [36, 36, 'bush'], [8, 4, 'bush'], [34, 34, 'gembox']]) if (this.canPlace(x, y, OBSTACLES.find(o => o.key === key).size, null)) this.addObstacle(key, x, y);
  for (const b of s.buildings) if (b.type === 'gold_mine' || b.type === 'elixir_pump') b.stored = 400;
  s.classicDemo = true; this.dirty = true;
};
const _newState = Game.newState.bind(Game);
Game.newState = function () { _newState(); this.createVillage(); return this.state; };
