// ============ 战斗引擎 v2 ============
// 双方都可以有部队：atk（进攻方）攻打建筑，def（守方）围剿入侵者。
// 进攻 / 远征时玩家是 atk；血月守夜时玩家是 def，用的是自己村庄的真实布局。
const RES_TYPES = ['gold_mine', 'elixir_pump', 'gold_storage', 'elixir_storage'];
const Battle = {
  active: false, mode: 'raid', enemy: null, buildings: [], units: [], projectiles: [], rings: [], queue: [],
  army: {}, spells: {}, time: 180, started: false, ended: false, stars: 0, percent: 0, lootGold: 0, lootElixir: 0,
  pathsDirty: false, allowGrid: null, selected: null, result: null, speed: 1, mods: baseMods(), hero: null, zeal: 0, rally: null, uid: 1,

  // ---------- 开战 ----------
  start(enemy, o = {}) {
    Object.assign(this, {
      enemy, mode: o.mode || 'raid', active: true, ended: false, started: false, time: o.time || 180, stars: 0, thDestroyed: false, endTimer: 0, percent: 0, lootGold: 0, lootElixir: 0,
      units: [], projectiles: [], rings: [], queue: [], result: null, selected: null, usedTroops: {}, usedSpells: {}, hero: null, heroUsed: false, zeal: 0, rally: null, deployN: 0, kills: 0, chains: 0, clock: 0, stormT: 5, speed: 1, onEnd: o.onEnd || null,
      mods: o.mods || baseMods(), side: o.mode === 'night' ? 'def' : 'atk', heroKey: o.hero !== undefined ? o.hero : (Game.heroReady() ? Game.state.hero : null), hazard: o.hazard || null, hazT: 6, foeLv: o.foeLv || 1, guards: o.guards ?? 1,
    });
    this.army = { ...(o.army || Game.state.army) }; this.spells = { ...(o.spells || Game.state.spells) };
    this.buildings = enemy.buildings.filter(s => s.level > 0).map(src => this.makeBuilding(src));
    // 战利品分配到资源建筑
    const nonWall = this.buildings.filter(b => !b.isWall), pick = (...t) => nonWall.filter(b => t.includes(b.type)), spread = (l, total, k) => l.forEach(b => { b[k] += R(total / l.length); });
    const g = enemy.loot.gold * this.mods.loot, e = enemy.loot.elixir * this.mods.loot;
    spread(pick('gold_storage', 'town_hall'), g * 0.75, 'lootGold'); spread(pick('gold_mine'), g * 0.25, 'lootGold'); spread(pick('elixir_storage', 'town_hall'), e * 0.75, 'lootElixir'); spread(pick('elixir_pump'), e * 0.25, 'lootElixir');
    this.totalCount = nonWall.length; this.destroyedCount = 0; this.buildWallMap(); this.buildAllowGrid(); this.pathsDirty = true;
  },
  makeBuilding(src) {
    const def = BUILDINGS[src.type], ld = def.levels[Math.min(src.level, def.levels.length) - 1];
    return { id: src.id, type: src.type, level: src.level, x: src.x, y: src.y, size: def.size, cx: src.x + def.size / 2, cy: src.y + def.size / 2, hp: ld.hp, maxHp: ld.hp, ghost: ld.hp, destroyed: false, isB: true, def: def.defense ? { ...def.defense, dps: ld.dps } : null, cooldown: Math.random() * 0.5, target: null, angle: 0.8, stun: 0, recoil: 0, hitT: 9, isWall: src.type === 'wall', lootGold: 0, lootElixir: 0 };
  },
  buildWallMap() { this.wallAt = new Array(GRID * GRID).fill(null); for (const b of this.buildings) if (b.isWall && !b.destroyed) this.wallAt[b.y * GRID + b.x] = b; },
  buildAllowGrid() {
    const g = new Uint8Array(GRID * GRID).fill(1), m = this.mode === 'night' ? 0 : 1;
    for (const b of this.buildings) if (!(this.mode === 'night' && b.destroyed)) for (let dx = -m; dx < b.size + m; dx++) for (let dy = -m; dy < b.size + m; dy++) { const x = b.x + dx, y = b.y + dy; if (x >= 0 && y >= 0 && x < GRID && y < GRID) g[y * GRID + x] = 0; }
    this.allowGrid = g;
  },

  // ---------- 单位 ----------
  spawn(type, side, x, y, o = {}) {
    const hero = o.hero, def = hero ? HEROES[type] : o.foe ? HOSTILES[type] : TROOPS[type], lv = o.level || 1, M = this.mods, mine = side === this.side;
    const m = hero ? heroMult(lv) : o.foe ? o.mult || 1 : troopLevelMult(lv), hpM = mine ? (hero ? M.heroHp : M.troopHp) : 1, dM = mine ? (hero ? M.heroDmg : M.troopDmg) : 1, hp = def.hp * m * hpM * (o.hpK || 1);
    const u = { id: this.uid++, type: hero ? def.model : type, side, def, hero: !!hero, key: type, foe: !!o.foe, level: lv, x, y, hp, maxHp: hp, ghost: hp, dmg: def.dps * def.attackSpeed * m * dM, heal: (def.heal || 0) * m, spd: def.speed * (mine ? M.troopSpd : 1), cooldown: 0.25 + Math.random() * 0.3, target: null, path: null, pi: 0, dead: false, repath: 0, face: o.face ?? Math.atan2(20 - y, 20 - x), swing: 9, walk: Math.random() * 6, idle: Math.random() * 10, moving: 0, flash: 0, slow: 0, stun: 0, rage: 0, stealth: mine && M.stealth && this.mode !== 'night' ? M.stealth : 0, born: 0, big: mine && M.big && !hero ? 1.22 : o.boss ? 1.15 : 1, cd: hero ? [0, 0, 0] : null, cmd: null, whirl: 0, leap: null, guard: o.guard ? { x, y } : null, boss: def.boss };
    this.units.push(u); return u;
  },
  get troops() { return this.units; }, // 兼容旧接口
  deployLevel(type) { return Game.troopLevel(type); },
  deploy(type, tx, ty) {
    if (this.ended || !(this.army[type] > 0) || !this.canDrop(tx, ty)) return false;
    this.army[type]--; this.usedTroops[type] = (this.usedTroops[type] || 0) + 1; this.deployN++;
    const go = () => { const u = this.spawn(type, this.side, tx + (Math.random() - 0.5) * 0.6, ty + (Math.random() - 0.5) * 0.6, { level: this.deployLevel(type), guard: this.side === 'def' }); u.owned = true; Render.landFx(u); return u; }; go();
    if (this.mods.twin && this.deployN % this.mods.twin === 0) { const u = go(); u.owned = false; Render.text(tx, ty, 1.6, '双生', 'gold'); }
    this.begin(); SFX.deploy(type); return true;
  },
  canDrop(tx, ty) {
    const gx = Math.floor(tx), gy = Math.floor(ty); if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) return false;
    if (!this.allowGrid[gy * GRID + gx]) { UI.toast(this.mode === 'night' ? '这里有建筑，换个空地' : '不能部署在红色区域内'); return false; } return true;
  },
  deployHero(tx, ty) {
    if (this.ended || !this.heroKey || this.heroUsed || !this.canDrop(tx, ty)) return false;
    this.heroUsed = true; this.hero = this.spawn(this.heroKey, this.side, tx, ty, { hero: 1, level: Game.heroLevel(this.heroKey) }); Render.landFx(this.hero, 1); SFX.hero(); this.begin(); return true;
  },
  begin() {
    if (this.started) return; this.started = true; if (this.mode === 'night') return;
    // 守军从军营集结，迎击登岛者
    const camps = this.buildings.filter(b => b.type === 'army_camp' || b.type === 'barracks'), n = Math.round((1 + this.enemy.th * 0.55) * this.guards), kinds = this.enemy.th > 4 ? ['barbarian', 'archer', 'archer'] : ['barbarian', 'archer'];
    for (let i = 0; i < n && camps.length; i++) { const b = camps[i % camps.length], a = Math.random() * TAU; this.spawn(kinds[i % kinds.length], 'def', b.cx + Math.cos(a) * (b.size / 2 + 0.6), b.cy + Math.sin(a) * (b.size / 2 + 0.6), { level: Math.max(1, this.enemy.th - 2 + this.foeLv - 1), guard: 1 }); }
    if (this.enemy.boss) { const t = this.buildings.find(b => b.type === 'town_hall'); const g = this.spawn('golem', 'def', t.cx, t.cy + 3.2, { foe: 1, mult: 0.55 + this.enemy.th * 0.1, boss: 1, guard: 1 }); g.leash = 11; }
  },
  move(u, x, y) { u.cmd = { kind: 'move', x: clamp(x, 0.4, GRID - 0.4), y: clamp(y, 0.4, GRID - 0.4) }; u.target = null; u.path = null; Render.pingFx(x, y); },
  attackCmd(u, t) { u.cmd = { kind: 'attack', t }; u.target = t; u.path = null; Render.pingFx(t.isB ? t.cx : t.x, t.isB ? t.cy : t.y, 1); },

  // ---------- 几何与寻路 ----------
  dB(px, py, b) { const cx = clamp(px, b.x, b.x + b.size), cy = clamp(py, b.y, b.y + b.size); return Math.hypot(px - cx, py - cy); },
  distPointToBuilding(px, py, b) { return this.dB(px, py, b); },
  dT(u, t) { return t.isB ? this.dB(u.x, u.y, t) : Math.max(0, Math.hypot(u.x - t.x, u.y - t.y) - (t.boss ? 0.8 : 0.1)); },
  aliveB() { return this.buildings.filter(b => !b.destroyed); },
  costs(side) {
    if (this.costC && this.costC.t === this.costT && this.costC[side]) return this.costC[side];
    const g = new Float32Array(GRID * GRID).fill(1); for (const b of this.buildings) { if (b.destroyed) continue; if (b.isWall) g[b.y * GRID + b.x] = side === 'def' ? 1.4 : 9 + b.hp / 260; else { const s = b.type === 'army_camp' ? 0 : b.size; for (let dx = 0; dx < s; dx++) for (let dy = 0; dy < s; dy++) g[(b.y + dy) * GRID + b.x + dx] = Infinity; } }
    if (!this.costC || this.costC.t !== this.costT) this.costC = { t: this.costT }; return (this.costC[side] = g);
  },
  costT: 0,
  goalsOf(t, costs) {
    const goals = new Set(), put = (x, y) => { if (x >= 0 && y >= 0 && x < GRID && y < GRID && costs[y * GRID + x] !== Infinity) goals.add(y * GRID + x); };
    if (t.isB) { for (let dx = -1; dx <= t.size; dx++) for (let dy = -1; dy <= t.size; dy++) if (dx < 0 || dy < 0 || dx === t.size || dy === t.size || (t.isWall && 0)) put(t.x + dx, t.y + dy); }
    else { const gx = Math.floor(t.x), gy = Math.floor(t.y); put(gx, gy); if (!goals.size) for (let r = 1; r < 5 && !goals.size; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) put(gx + dx, gy + dy); }
    return goals;
  },
  findPath(sx, sy, t, costs) {
    const start = clamp(Math.floor(sx), 0, GRID - 1) + clamp(Math.floor(sy), 0, GRID - 1) * GRID, goals = this.goalsOf(t, costs); if (!goals.size) return null; if (goals.has(start)) return [];
    const cx = t.isB ? t.cx : t.x, cy = t.isB ? t.cy : t.y, off = t.isB ? t.size * 0.71 + 1 : 1, h = i => Math.max(0, Math.hypot(i % GRID + 0.5 - cx, ((i / GRID) | 0) + 0.5 - cy) - off), dist = new Float32Array(GRID * GRID).fill(Infinity), prev = new Int32Array(GRID * GRID).fill(-1); dist[start] = 0;
    const H = [[h(start), start]], push = it => { H.push(it); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return top; };
    const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]; let found = -1, it = 0;
    while (H.length && it++ < 5000) {
      const [f, u] = pop(); if (goals.has(u)) { found = u; break; } if (f - h(u) > dist[u] + 0.001) continue; const ux = u % GRID, uy = (u / GRID) | 0;
      for (const [dx, dy, w] of D) { const nx = ux + dx, ny = uy + dy; if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue; const v = ny * GRID + nx, c = costs[v]; if (c === Infinity) continue; if (dx && dy && (costs[uy * GRID + nx] > 2 || costs[ny * GRID + ux] > 2)) continue; const nd = dist[u] + c * w; if (nd < dist[v] - 0.001) { dist[v] = nd; prev[v] = u; push([nd + h(v), v]); } }
    }
    if (found < 0) return null; const path = []; let cur = found; while (cur !== start && cur >= 0) { path.push({ x: cur % GRID + 0.5, y: ((cur / GRID) | 0) + 0.5 }); cur = prev[cur]; } return path.reverse();
  },

  // ---------- 目标选择 ----------
  canHit(u, o) { return !o.dead && o.side !== u.side && !(o.stealth > 0) && !(o.def.move === 'air' && u.def.attacks !== 'both' && u.def.move !== 'air'); },
  nearestFoe(u, r) { let best = null, bd = r; for (const o of this.units) { if (!this.canHit(u, o)) continue; const d = this.dT(u, o); if (d < bd) { bd = d; best = o; } } return best; },
  acquire(u) {
    const d = u.def;
    if (u.side === 'def') { // 守方：在巡逻半径内追击入侵者
      const home = u.guard || u, L = u.hero ? (u.def.range > 2 ? 7.5 : 6) : u.leash || 9; let best = null, bd = 1e9;
      for (const o of this.units) { if (!this.canHit(u, o)) continue; if (Math.hypot(o.x - home.x, o.y - home.y) > (this.mode === 'night' && !u.hero ? 40 : L)) continue; const q = this.dT(u, o); if (q < bd) { bd = q; best = o; } } return best;
    }
    if (d.prefer !== 'wall' && d.prefer !== 'defense' && d.prefer !== 'resource') { const f = this.nearestFoe(u, d.aggro || Math.max(3.2, d.range + 0.6)); if (f) return f; }
    if (this.rally && !u.hero && d.prefer !== 'wall' && !this.rally.b.destroyed) return this.rally.b;
    const alive = this.buildings.filter(b => !b.destroyed && !b.isWall); let pool = alive;
    if (d.prefer === 'defense') { const q = alive.filter(b => b.def); if (q.length) pool = q; }
    else if (d.prefer === 'resource') { const q = alive.filter(b => RES_TYPES.includes(b.type)); if (q.length) pool = q; }
    else if (d.prefer === 'wall') { // 炸弹人：找挡在最近建筑前的那段墙
      let goal = null, gd = 1e9; for (const b of alive) { const q = this.dB(u.x, u.y, b); if (q < gd && this.enclosed(b)) { gd = q; goal = b; } }
      if (goal) { const p = this.findPath(u.x, u.y, goal, this.costs('atk')); if (p) for (const w of p) { const c = this.wallAt[Math.floor(w.y) * GRID + Math.floor(w.x)]; if (c && !c.destroyed) return c; } }
    }
    let best = null, bd = 1e9; for (const b of pool) { const q = this.dB(u.x, u.y, b) + (b === u.last ? 1 : 0); if (q < bd) { bd = q; best = b; } } return best;
  },
  enclosed(b) { let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k < 7; k++) { const x = Math.floor(b.cx + dx * (b.size / 2 + k - 0.5)), y = Math.floor(b.cy + dy * (b.size / 2 + k - 0.5)); if (x < 0 || y < 0 || x >= GRID || y >= GRID) break; const w = this.wallAt[y * GRID + x]; if (w && !w.destroyed) { n++; break; } } return n >= 3; },

  // ---------- 伤害 ----------
  damageBuilding(b, dmg, src) {
    if (b.destroyed || dmg <= 0) return; b.hp -= dmg; b.hitT = 0;
    if (b.isWall && src && this.mode === 'night' && this.mods.thorns && !src.def.hero) this.damageUnit(src, this.mods.thorns * (1 + 0.15 * (Game.state.night - 1)));
    if (b.hp > 0) return; b.hp = 0; b.destroyed = true; this.costT++; this.pathsDirty = true; Render.destroyed(b); SFX.crumble(b.isWall);
    const mine = this.side === 'atk'; if (b.isWall) { this.wallAt[b.y * GRID + b.x] = null; mine && this.gainZeal(0.6); return; }
    this.destroyedCount++; this.lootGold += b.lootGold; this.lootElixir += b.lootElixir; if (mine && (b.lootGold || b.lootElixir)) Render.lootFx(b);
    this.percent = Math.floor(this.destroyedCount / this.totalCount * 100); if (this.destroyedCount === this.totalCount) this.percent = 100; if (b.type === 'town_hall') this.thDestroyed = true;
    if (mine) { this.gainZeal(b.def ? 9 : 6); const s = this.percent >= 100 ? 3 : (this.percent >= 50 ? 1 : 0) + (this.thDestroyed ? 1 : 0); if (s > this.stars) { this.stars = s; SFX.star(); Render.shake(0.35); UI.starPop(s); } }
    if (mine && b.def && this.mods.thunder) { let q = null, bd = 12; for (const o of this.buildings) if (o.def && !o.destroyed) { const d = Math.hypot(o.cx - b.cx, o.cy - b.cy); if (d < bd) { bd = d; q = o; } } if (q) this.later(0.25, () => { if (q.destroyed) return; Render.bolt([b.cx, b.cy, 6], [q.cx, q.cy, 1]); SFX.zap(); this.damageBuilding(q, 260 * troopLevelMult(this.enemy.th)); }); }
    // 殉爆
    const V = VOLATILE[b.type]; if (V || (mine && this.mods.powder)) {
      const r = V ? V.r : 2.2, dmg2 = (V ? V.dmg : 0) * Math.pow(1.15, b.level - 1) + (mine && this.mods.powder ? 130 * troopLevelMult(this.enemy.th * 0.7) : 0);
      this.later(0.16, () => { Render.explode(b.cx, b.cy, 0.3, r * 0.55, V ? V.pal : 'fire'); Render.shake(0.45); SFX.boom(); let n = 0; for (const o of this.buildings) if (!o.destroyed && this.dB(b.cx, b.cy, o) <= r + b.size * 0.3) { if (!o.isWall) n++; this.damageBuilding(o, dmg2 * (o.isWall ? 1.6 : 1)); } for (const u of this.units) if (!u.dead && u.side === (mine ? 'def' : 'atk') && Math.hypot(u.x - b.cx, u.y - b.cy) <= r + 1) this.damageUnit(u, dmg2 * 0.6); if (n) { this.chains++; Render.text(b.cx, b.cy, 2.8, '殉爆！', 'chain'); if (this.side === 'atk') Game.state.stats.chains++; } });
    }
  },
  damageUnit(u, dmg, src) {
    if (u.dead || dmg <= 0) return; if (u.leap) return; u.hp -= dmg; u.flash = 1; if (u.hp > 0) return; const mine = u.side === this.side;
    if (mine && !u.hero && this.mods.revive && !u.revived && Math.random() < this.mods.revive) { u.revived = true; u.hp = u.maxHp * 0.5; u.stealth = 0.8; Render.healFx(u, 1); Render.text(u.x, u.y, 1.7, '不灭', 'heal'); return; }
    u.hp = 0; u.dead = true; Render.died(u); SFX.die(u);
    if (!mine) { this.kills++; this.gainZeal(u.boss ? 40 : u.def.housing > 4 || u.type === 'brute' ? 6 : 2.2); if (u.foe) Game.state.stats.kills++; }
    if (u.def.deathDamage) { const m = u.foe ? 1 : troopLevelMult(u.level); Render.explode(u.x, u.y, 0.4, u.boss ? 2.2 : 0.9, u.boss ? 'blood' : 'fire'); SFX.boom(); if (u.side === 'atk') for (const b of this.aliveB()) if (this.dB(u.x, u.y, b) <= u.def.deathSplash) this.damageBuilding(b, u.def.deathDamage * m); if (u.boss) for (const o of this.units) if (!o.dead && o.side !== u.side && Math.hypot(o.x - u.x, o.y - u.y) < 3) this.damageUnit(o, 150); }
    if (u.hero && mine) UI.toast(`${u.def.name} 倒下了`);
  },
  hurt(t, dmg, src) { t.isB ? this.damageBuilding(t, dmg, src) : this.damageUnit(t, dmg, src); },
  gainZeal(n) { this.zeal = Math.min(100, this.zeal + n * this.mods.zeal); },
  later(t, fn) { this.queue.push({ t, fn }); },

  // ---------- 指挥 ----------
  orderRally(b) {
    if (this.zeal < 15 || this.side !== 'atk') return false; this.zeal -= 15; this.rally = { b, t: 10 }; for (const u of this.units) if (!u.dead && u.side === 'atk' && !u.hero && u.def.prefer !== 'wall' && u.def.attacks !== 'none') { u.target = b; u.wall = null; u.path = null; } SFX.horn(); Render.rallyFx(b); return true;
  },
  airdrop(x, y) {
    if (this.zeal < 50 || !this.canDrop(x, y)) return false; this.zeal -= 50; const th = Game.thLevel(), kinds = th >= 6 ? ['giant', 'barbarian', 'barbarian', 'archer', 'archer', 'wizard'] : ['barbarian', 'barbarian', 'barbarian', 'archer', 'archer', 'archer']; SFX.horn();
    Render.airdropFx(x, y); this.later(0.9, () => kinds.forEach((k, i) => { const a = i / kinds.length * TAU, u = this.spawn(k, this.side, x + Math.cos(a) * 0.9, y + Math.sin(a) * 0.9, { level: Game.troopLevel(k), guard: this.side === 'def' }); Render.landFx(u); })); this.begin(); return true;
  },
  castSpell(type, tx, ty) {
    if (this.ended || !(this.spells[type] > 0)) return false; this.spells[type]--; this.usedSpells[type] = (this.usedSpells[type] || 0) + 1; const sp = SPELLS[type], lv = Game.troopLevel(type), m = spellLevelMult(lv); this.begin();
    if (type === 'lightning') { SFX.thunder(); for (let i = 0; i < 5; i++) this.later(i * 0.13, () => { const a = Math.random() * TAU, r = Math.random() * sp.radius * 0.7, x = tx + Math.cos(a) * r, y = ty + Math.sin(a) * r; Render.bolt([x + 1, y - 1, 15], [x, y, 0.1], 0xaee4ff, 0.1); Render.explode(x, y, 0, 0.55, 'ice'); Render.shake(0.3); for (const o of this.side === 'atk' ? this.buildings : []) if (!o.destroyed && this.dB(tx, ty, o) <= sp.radius) { this.damageBuilding(o, sp.damage * m / 5); o.stun = Math.max(o.stun, 0.8); } for (const u of this.units) if (!u.dead && u.side !== this.side && Math.hypot(u.x - tx, u.y - ty) <= sp.radius + 0.6) this.damageUnit(u, sp.damage * m / 5 * (this.mode === 'night' ? 1.5 : 1)); }); }
    else { SFX.spell(); this.rings.push({ type, x: tx, y: ty, radius: sp.radius, remain: sp.duration, dur: sp.duration, hps: (sp.hps || 0) * m, boost: (sp.boost || 1) * Math.pow(1.05, lv - 1), tick: 0 }); } return true;
  },
  // ---------- 英雄技能 ----------
  heroFoes() { return [...this.units.filter(o => !o.dead && o.side !== this.side), ...(this.side === 'atk' ? this.buildings.filter(b => !b.destroyed && !b.isWall) : [])]; },
  skill(i) {
    const h = this.hero; if (!h || h.dead || this.ended || h.cd[i] > 0 || h.leap || h.stun > 0) { SFX.error(); return false; } const S0 = h.def.skills[i], foes = this.heroFoes(), P = t => t.isB ? [t.cx, t.cy] : [t.x, t.y], dist = t => this.dT(h, t); let ok = true;
    const area = (x, y, r, dmg, stun) => { for (const b of this.side === 'atk' ? this.buildings : []) if (!b.destroyed && this.dB(x, y, b) <= r) { this.damageBuilding(b, dmg * (b.isWall ? 3 : 1)); if (stun) b.stun = Math.max(b.stun, stun); } for (const u of this.units) if (!u.dead && u.side !== h.side && Math.hypot(u.x - x, u.y - y) <= r + 0.4) { this.damageUnit(u, dmg); if (stun) u.stun = Math.max(u.stun, u.boss ? stun * 0.3 : stun); } };
    if (S0.key === 'leap') { const c = foes.filter(t => dist(t) < 8.5); if (!c.length) ok = false; else { let best = null, bs = -1; for (const t of c) { const [x, y] = P(t); let s = t === h.target || t === h.cmd?.t ? 1.5 : 0; for (const o of c) { const [a, b] = P(o); if (Math.hypot(a - x, b - y) < 3) s += o.def && o.isB ? 2 : 1; } if (s > bs) { bs = s; best = t; } } let [x, y] = P(best); if (best.isB) { const d = Math.hypot(x - h.x, y - h.y) || 1, k = best.size / 2 + 0.5; x -= (x - h.x) / d * k; y -= (y - h.y) / d * k; } h.leap = { x0: h.x, y0: h.y, x1: x, y1: y, t: 0, d: 0.62 }; h.face = Math.atan2(y - h.y, x - h.x); this.later(0.62, () => { if (this.hero !== h) return; h.x = x; h.y = y; h.leap = null; h.path = null; area(x, y, 2.6, h.dmg * 3.4, 2.5); Render.slamFx(x, y, 2.6); SFX.slam(); }); } }
    else if (S0.key === 'whirl') { h.whirl = 4; h.whirlT = 0; }
    else if (S0.key === 'cry') { for (const u of this.units) if (!u.dead && u.side === h.side && Math.hypot(u.x - h.x, u.y - h.y) < 7) { u.rage = 8; u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.2); Render.healFx(u); } Render.ringFx(h.x, h.y, 7, [4, 1.6, 0.4]); SFX.horn(); }
    else if (S0.key === 'freeze') { const t = (h.target && dist(h.target) < 9 && h.target) || foes.filter(t => dist(t) < 9).sort((a, b) => (b.isB && b.def ? 5 : 0) - (a.isB && a.def ? 5 : 0) + dist(a) - dist(b))[0]; if (!t) ok = false; else { const [x, y] = P(t); for (let k = 0; k < 14; k++) this.later(k * 0.05, () => Render.iceRain(x, y, 3)); this.later(0.45, () => { area(x, y, 3, h.dmg * 2.2, 4); Render.explode(x, y, 0.2, 1.7, 'ice'); Render.ringFx(x, y, 3.2, [0.8, 2.5, 4]); SFX.freeze(); }); } }
    else if (S0.key === 'veil') { for (const u of this.units) if (!u.dead && u.side === h.side && Math.hypot(u.x - h.x, u.y - h.y) < 6) { u.stealth = Math.max(u.stealth, 3.5); u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.1); } for (const b of this.buildings) if (b.target && b.target.stealth > 0) b.target = null; Render.ringFx(h.x, h.y, 6, [1, 2.4, 3.2]); SFX.spell(); }
    else if (S0.key === 'pierce') { const t = h.target && !h.target.dead && !h.target.destroyed ? h.target : foes.sort((a, b) => dist(a) - dist(b))[0]; if (!t) ok = false; else { const [x, y] = P(t), a = Math.atan2(y - h.y, x - h.x); h.face = a; h.swing = 0; const L = 16, hit = new Set(); for (let k = 0; k <= 16; k++) this.later(0.12 + k * 0.025, () => { const px = h.x + Math.cos(a) * L * k / 16, py = h.y + Math.sin(a) * L * k / 16; Render.pierceFx(px, py, a); for (const b of this.side === 'atk' ? this.buildings : []) if (!b.destroyed && !hit.has(b) && this.dB(px, py, b) < 0.7) { hit.add(b); this.damageBuilding(b, h.dmg * 4.2 * (b.isWall ? 2 : 1)); } for (const u of this.units) if (!u.dead && u.side !== h.side && !hit.has(u) && Math.hypot(u.x - px, u.y - py) < 1.1) { hit.add(u); this.damageUnit(u, h.dmg * 4.2); } }); SFX.zap(); } }
    if (!ok) { UI.toast('附近没有目标'); SFX.error(); return false; }
    h.cd[i] = S0.cd * this.mods.heroCd; Game.state.stats.skills++; SFX.skill(); UI.skillPop(S0.name); if (this.mods.heroFreeze) for (const b of this.buildings) if (b.def && !b.destroyed && Math.hypot(b.cx - h.x, b.cy - h.y) < 6) b.stun = Math.max(b.stun, this.mods.heroFreeze); return true;
  },

  // ---------- 主更新 ----------
  update(dt) {
    if (!this.active || this.ended) return; this.clock += dt;
    for (let i = 0; i < this.queue.length; i++) this.queue[i].t -= dt; const due = this.queue.filter(q => q.t <= 0); if (due.length) { this.queue = this.queue.filter(q => q.t > 0); for (const q of due) q.fn(); }
    if (this.mode === 'night') Night.update(dt); else {
      if (this.started) { this.time -= dt; if (this.time <= 0) { this.time = 0; return this.endBattle('时间到'); } }
      if (this.percent >= 100) { this.winT = (this.winT || 0) + dt; if (this.winT > 1.3) { this.winT = 0; return this.endBattle('全部摧毁'); } }
      if (this.started) { const alive = this.units.some(u => !u.dead && u.side === 'atk' && u.def.attacks !== 'none'), left = Object.values(this.army).some(n => n > 0) || (this.heroKey && !this.heroUsed) || this.zeal >= 50, q = this.queue.length; if (!alive && !left && !q) { this.endTimer += dt; if (this.endTimer > 2) return this.endBattle('兵力耗尽'); } else this.endTimer = 0; }
      if (this.hazard && this.started) this.updateHazard(dt);
    }
    if (this.ended) return;
    if (this.pathsDirty) { for (const u of this.units) if (!u.dead && u.def.move === 'ground') u.repath = Math.min(u.repath, Math.random() * 0.4); this.pathsDirty = false; }
    if (this.rally) { this.rally.t -= dt; if (this.rally.t <= 0 || this.rally.b.destroyed) this.rally = null; }
    for (const r of this.rings) { r.remain -= dt; if (r.type === 'heal') { r.tick -= dt; if (r.tick <= 0) { r.tick = 0.5; for (const u of this.units) if (!u.dead && u.side === this.side && u.hp < u.maxHp && Math.hypot(u.x - r.x, u.y - r.y) <= r.radius) { u.hp = Math.min(u.maxHp, u.hp + r.hps * 0.5); Render.healFx(u); } } } } this.rings = this.rings.filter(r => r.remain > 0);
    for (const u of this.units) if (!u.dead) this.updateUnit(u, dt); else u.deadT = (u.deadT || 0) + dt;
    this.separate(dt); for (const b of this.buildings) { b.hitT += dt; b.recoil = Math.max(0, b.recoil - dt * 4); b.ghost += (b.hp - b.ghost) * Math.min(1, dt * 4); if (b.stun > 0) b.stun -= dt; else if (!b.destroyed && b.def) this.updateDefense(b, dt); }
    this.updateProjectiles(dt); if (this.units.length > 160) this.units = this.units.filter(u => !u.dead || u.owned && this.units.length < 400);
  },
  updateHazard(dt) { this.hazT -= dt; if (this.hazT > 0) return; const mine = this.units.filter(u => !u.dead && u.side === 'atk'); if (!mine.length) { this.hazT = 1; return; } const t = mine[Math.floor(Math.random() * mine.length)], x = t.x, y = t.y; if (this.hazard === 'storm') { this.hazT = 5.5; Render.warnFx(x, y, 1.8, 0x7fd0ff); this.later(1.1, () => { Render.bolt([x, y, 15], [x, y, 0.1], 0xaee4ff, 0.12); Render.explode(x, y, 0, 0.9, 'ice'); SFX.thunder(); for (const u of this.units) if (!u.dead && Math.hypot(u.x - x, u.y - y) < 1.8) this.damageUnit(u, 90 * troopLevelMult(this.enemy.th * 0.6)); }); } else { this.hazT = 5; Render.warnFx(x, y, 2, 0xff8040); this.later(1.2, () => { Render.explode(x, y, 0, 1.3, 'fire'); SFX.boom(); for (const u of this.units) if (!u.dead && Math.hypot(u.x - x, u.y - y) < 2) this.damageUnit(u, 80 * troopLevelMult(this.enemy.th * 0.6)); }); } },
  separate(dt) { // 单位之间互相让位，避免叠成一团
    const L = this.units.filter(u => !u.dead && !u.leap), C = this.costs('def'); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if ((a.def.move === 'air') !== (b.def.move === 'air')) continue; const dx = b.x - a.x, dy = b.y - a.y, r = 0.26 * ((a.def.housing > 4 || a.type === 'brute' || a.boss ? 2 : 1) + (b.def.housing > 4 || b.type === 'brute' || b.boss ? 2 : 1)), d2 = dx * dx + dy * dy; if (d2 > r * r) continue; const d = Math.sqrt(d2) || 0.01, p = (r - d) * Math.min(1, dt * 5) * 0.5, nx = dx / d || Math.random() - 0.5, ny = dy / d || Math.random() - 0.5; for (const [u, s] of [[a, -1], [b, 1]]) { const x = u.x + nx * p * s, y = u.y + ny * p * s, k = Math.floor(y) * GRID + Math.floor(x); if (u.def.move === 'air' || (x > 0 && y > 0 && x < GRID && y < GRID && C[k] === 1)) { u.x = x; u.y = y; } } }
  },
  boostOf(u) { let b = u.rage > 0 ? 1.45 : 1; if (u.side === this.side) for (const r of this.rings) if (r.type === 'rage' && Math.hypot(u.x - r.x, u.y - r.y) <= r.radius) b = Math.max(b, r.boost); return b; },

  updateUnit(u, dt) {
    const d = u.def, boost = this.boostOf(u); u.born += dt; u.swing += dt * boost; u.idle += dt; u.flash = Math.max(0, u.flash - dt * 6); u.ghost += (u.hp - u.ghost) * Math.min(1, dt * 4); u.boost = boost; u.moving = Math.max(0, u.moving - dt * 6);
    if (u.stealth > 0) u.stealth -= dt; if (u.rage > 0) u.rage -= dt; if (u.slow > 0) u.slow -= dt; if (u.hero) for (let i = 0; i < 3; i++) if (u.cd[i] > 0) u.cd[i] -= dt;
    if (u.leap) { u.leap.t += dt; const t = Math.min(1, u.leap.t / u.leap.d); u.x = lerp(u.leap.x0, u.leap.x1, t); u.y = lerp(u.leap.y0, u.leap.y1, t); return; } if (u.stun > 0) { u.stun -= dt; return; }
    const sl = u.slow > 0 ? 0.5 : 1; if (u.cooldown > 0) u.cooldown -= dt * boost * sl; const step = u.spd * boost * sl * (u.whirl > 0 ? 1.3 : 1) * dt;
    if (u.whirl > 0) { u.whirl -= dt; u.whirlT -= dt; if (u.whirlT <= 0) { u.whirlT = 0.25; Render.whirlFx(u); SFX.whoosh(); for (const b of this.side === 'atk' ? this.buildings : []) if (!b.destroyed && this.dB(u.x, u.y, b) <= 1.7) this.damageBuilding(b, u.dmg * 0.55); for (const o of this.units) if (!o.dead && o.side !== u.side && Math.hypot(o.x - u.x, o.y - u.y) <= 2.2) this.damageUnit(o, u.dmg * 0.55); } }
    if (d.attacks === 'none') return this.updateHealer(u, step);
    // 英雄命令
    if (u.cmd?.kind === 'move') { const D = Math.hypot(u.cmd.x - u.x, u.cmd.y - u.y); if (D < 0.35 || (u.cmd.t = (u.cmd.t || 0) + dt) > 14) { u.guard = { x: u.x, y: u.y }; u.cmd = null; u.path = null; } else { if (!u.cmd.isP) u.cmd.isP = { x: u.cmd.x, y: u.cmd.y }; const r = this.walkTo(u, u.cmd.isP, step, dt); if (r === 'stuck') u.cmd = null; if (u.wall) this.strike(u, u.wall, dt, step); return; } }
    if (u.cmd?.kind === 'attack') { if (u.cmd.t.dead || u.cmd.t.destroyed) u.cmd = null; else u.target = u.cmd.t; }
    if (u.wall && (u.wall.destroyed || u.side === 'def')) u.wall = null; let t = u.target; if (t && (t.dead || t.destroyed || t.stealth > 0)) { u.last = t; t = u.target = null; u.path = null; }
    u.scan = (u.scan || 0) - dt; if (!u.cmd && u.scan <= 0) { u.scan = 0.35 + Math.random() * 0.2; if (!t || (t.isB && (d.aggro || !d.prefer)) || !t.isB) { const n = this.acquire(u); if (n && n !== t && (!t || !n.isB || !t.isB)) { u.target = t = n; u.path = null; u.wall = null; } else if (!n) t = u.target = null; } }
    if (!t) { if (u.guard && Math.hypot(u.guard.x - u.x, u.guard.y - u.y) > 0.6) this.walkTo(u, u.guard, step, dt); return; }
    this.strike(u, u.wall || t, dt, step);
  },
  strike(u, t, dt, step) {
    const d = u.def, rng2 = Math.max(d.range, 0.45) + 0.15, dist = this.dT(u, t), gx = t.isB ? t.cx : t.x, gy = t.isB ? t.cy : t.y;
    if (dist > rng2) { if (t === u.wall && dist < 1.3) return this.moveToward(u, gx, gy, step); this.walkTo(u, t, step, dt); return; }
    this.turn(u, Math.atan2(gy - u.y, gx - u.x), dt); u.engaged = 1; if (u.cooldown > 0 || u.whirl > 0) return; u.cooldown = d.attackSpeed; u.swing = 0;
    if (d.suicide) { const m = (u.foe ? 1.6 : troopLevelMult(u.level)) * (u.side === this.side ? this.mods.troopDmg : 1), wm = u.side === this.side ? this.mods.wallDmg : 1; for (const b of this.aliveB()) if (this.dB(u.x, u.y, b) <= d.splash) this.damageBuilding(b, d.dps * (b.isWall ? d.wallMult * wm : 2) * m); u.hp = 0; u.dead = true; u.boomed = 1; Render.explode(u.x, u.y, 0.2, 1.15, 'fire'); Render.shake(0.25); SFX.boom(); return; }
    let dmg = u.dmg * (u.boost > 1 ? 1.35 : 1); if (d.preferMult && t.isB && RES_TYPES.includes(t.type)) dmg *= d.preferMult; if (t.isWall && u.side === this.side) dmg *= this.mods.wallDmg;
    if (d.shot) { this.later(0.14, () => { if (u.dead) return; this.projectiles.push({ kind: d.shot, x: u.x, y: u.y, h: (u.def.move === 'air' ? 3 : 0.7) + (u.hero ? 0.4 : 0), t: t, speed: d.shot === 'fire' ? 10 : 15, dmg, splash: d.splash || 0, side: u.side, src: u, big: u.type === 'dragon' ? 1.9 : u.hero ? 1.5 : 1 }); SFX.shoot(d.shot); }); return; }
    this.later(u.boss ? 0.34 : 0.17, () => { if (u.dead) return; if (d.move === 'air' && d.def !== 'x' && u.type === 'balloon') { this.projectiles.push({ kind: 'ball', x: u.x, y: u.y, h: 3, t, speed: 7, dmg, splash: 1.2, side: u.side, src: u, big: 1.2, drop: 1 }); return; } if (t.dead || t.destroyed) return; this.hurt(t, dmg, u); if (d.splash) { if (u.side === 'atk') for (const b of this.buildings) if (!b.destroyed && b !== t && this.dB(gx, gy, b) <= d.splash + (t.isB ? t.size / 2 : 0) * 0.5) this.damageBuilding(b, dmg * 0.6, u); for (const o of this.units) if (!o.dead && o !== t && o.side !== u.side && Math.hypot(o.x - gx, o.y - gy) <= d.splash) this.damageUnit(o, dmg * 0.7); } if (u.boss) { Render.slamFx(gx, gy, 1.8); Render.shake(0.4); SFX.slam(); } else { Render.meleeFx(u, t); SFX.hit(t.isB); } if (u.side === this.side && this.mods.vamp && !u.dead) u.hp = Math.min(u.maxHp, u.hp + dmg * this.mods.vamp); });
  },
  updateHealer(u, step) {
    let t = null, bd = 1e9; for (const o of this.units) if (!o.dead && o !== u && o.side === u.side && o.def.move === 'ground') { const s = (o.hp < o.maxHp * 0.98 ? 0 : 60) + Math.hypot(o.x - u.x, o.y - u.y) - (o.def.housing || 5) * 0.15; if (s < bd) { bd = s; t = o; } } if (!t) return; const D = Math.hypot(t.x - u.x, t.y - u.y); if (D > u.def.range * 0.6) this.moveToward(u, t.x, t.y, step);
    if (u.cooldown <= 0 && D < u.def.range) { let h = false; for (const o of this.units) if (!o.dead && o.side === u.side && o.def.move === 'ground' && o.hp < o.maxHp && Math.hypot(o.x - t.x, o.y - t.y) <= 2) { o.hp = Math.min(o.maxHp, o.hp + u.heal); Render.healFx(o); h = true; } u.cooldown = u.def.attackSpeed; if (h) { u.swing = 0; Render.beamFx(u, t); } }
  },
  walkTo(u, t, step, dt) {
    if (u.def.move === 'air') { this.moveToward(u, t.isB ? t.cx : t.x, t.isB ? t.cy : t.y, step); return; }
    u.repath -= dt; const mv = !t.isB && Math.hypot((u.px ?? 0) - t.x, (u.py ?? 0) - t.y) > 1.2;
    if (!u.path || u.repath <= 0 || mv) { const C = this.costs(u.side); u.path = this.findPath(u.x, u.y, t, C); u.pi = 0; u.repath = 2 + Math.random(); u.px = t.x; u.py = t.y; u.wall = null; if (u.path && u.side === 'atk' && u.def.prefer !== 'wall') for (const w of u.path) { const c = this.wallAt[Math.floor(w.y) * GRID + Math.floor(w.x)]; if (c && !c.destroyed) { u.wall = c; break; } } }
    if (u.path && u.pi < u.path.length) { const w = u.path[u.pi], q = Math.hypot(w.x - u.x, w.y - u.y); if (q < 0.18) u.pi++; else { const c = u.side === 'atk' && this.wallAt[Math.floor(w.y) * GRID + Math.floor(w.x)]; if (c && !c.destroyed) { if (u.def.prefer !== 'wall') u.wall = c; if (this.dB(u.x, u.y, c) < 0.5) return; } this.moveToward(u, w.x, w.y, step); } }
    else if (u.path) this.moveToward(u, t.isB ? t.cx : t.x, t.isB ? t.cy : t.y, step); else { if (u.side === 'def') return 'stuck'; this.moveToward(u, t.isB ? t.cx : t.x, t.isB ? t.cy : t.y, step * 0.5); }
  },
  turn(u, a, dt) { let q = a - u.face; while (q > Math.PI) q -= TAU; while (q < -Math.PI) q += TAU; u.face += q * Math.min(1, dt * 12); },
  moveToward(u, x, y, step) { const dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy); if (d < 0.001) return; const s = Math.min(step, d); u.x += dx / d * s; u.y += dy / d * s; u.walk += s * (u.def.speed > 3 ? 4.2 : u.boss ? 1.9 : u.def.housing > 4 || u.type === 'brute' ? 2.8 : 4.8); u.moving = 1; this.turn(u, Math.atan2(dy, dx), 0.025); },

  // ---------- 防御塔 ----------
  updateDefense(b, dt) {
    const d = b.def, M = this.mode === 'night' ? this.mods : null, range = d.range + (M ? M.defRange : 0); if (b.cooldown > 0) b.cooldown -= dt * (M ? M.defSpd : 1);
    const okT = u => { if (u.dead || u.side !== 'atk' || u.stealth > 0 || u.leap) return false; if (d.targets === 'ground' && u.def.move !== 'ground') return false; if (d.targets === 'air' && u.def.move !== 'air') return false; const q = this.dB(u.x, u.y, b); return q <= range && q >= d.minRange; };
    if (b.target && !okT(b.target)) b.target = null; if (!b.target) { b.scan = (b.scan || 0) - dt; if (b.scan > 0) return; b.scan = 0.15; let bd = 1e9; for (const u of this.units) if (okT(u)) { const q = this.dB(u.x, u.y, b); if (q < bd) { bd = q; b.target = u; } } } if (!b.target) return;
    let a = Math.atan2(b.target.y - b.cy, b.target.x - b.cx) - b.angle; while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; b.angle += a * Math.min(1, dt * 10); if (b.cooldown > 0 || (Math.abs(a) > 0.5 && d.targets !== 'x' && ['cannon', 'mortar', 'air_defense'].includes(b.type))) return;
    b.cooldown = d.attackSpeed; b.recoil = 1; b.shotT = this.clock; const dmg = d.dps * d.attackSpeed * (M ? M.defDmg : 1), mz = Models.building(b.type, b.level).muzzle, sx = b.cx + Math.cos(b.angle) * mz[0], sy = b.cy + Math.sin(b.angle) * mz[0];
    const P = { x: sx, y: sy, h: mz[1], t: b.target, dmg, splash: d.splash, side: 'def', slow: d.slow || 0 };
    if (b.type === 'mortar') { this.projectiles.push({ ...P, kind: 'shell', arc: 1, sx, sy, tx: b.target.x, ty: b.target.y, k: 0, dur: 1.35, slow: M?.chill ? 2 : 0 }); Render.muzzle(b, sx, sy, mz[1], 1.3); SFX.cannon(1); }
    else if (b.type === 'wizard_tower') { this.projectiles.push({ ...P, kind: 'orb', speed: 10, slow: M?.chill ? 2 : 0 }); SFX.magic(); }
    else if (b.type === 'frost_tower') { this.projectiles.push({ ...P, kind: 'ice', speed: 13 }); SFX.shoot('ice'); }
    else if (b.type === 'air_defense') { this.projectiles.push({ ...P, kind: 'rocket', speed: 13, trail: 1 }); Render.muzzle(b, sx, sy, mz[1], 0.7); SFX.rocket(); }
    else if (b.type === 'archer_tower') { this.projectiles.push({ ...P, kind: 'arrow', speed: 18 }); if (M?.volley) { const o = this.units.filter(u => u !== b.target && okT(u)).slice(0, M.volley); for (const u of o) this.projectiles.push({ ...P, t: u, kind: 'arrow', speed: 18 }); } SFX.shoot('arrow'); }
    else { this.projectiles.push({ ...P, kind: 'ball', speed: 15, splash: M?.cannonSplash || 0 }); Render.muzzle(b, sx, sy, mz[1], 0.8); SFX.cannon(); }
  },
  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      p.age = (p.age || 0) + dt;
      if (p.arc) { p.k += dt / p.dur; const t = Math.min(1, p.k); p.px = p.x; p.py = p.y; p.ph = p.h; p.x = lerp(p.sx, p.tx, t); p.y = lerp(p.sy, p.ty, t); p.h = lerp(1.5, 0.1, t) + Math.sin(Math.PI * t) * 6.5; if (t >= 1) this.impact(p, p.tx, p.ty); continue; }
      const t = p.t, gone = t.isB ? t.destroyed : t.dead; if (!gone || !p.last) p.last = t.isB ? [t.cx, t.cy, t.isWall ? 0.5 : 1.0] : [t.x, t.y, t.def.move === 'air' ? 2.9 : t.boss ? 1.6 : 0.6];
      const [tx, ty, th] = p.last, dx = tx - p.x, dy = ty - p.y, dh = th - p.h, D = Math.hypot(dx, dy, dh), s = p.speed * dt; p.dx = dx; p.dy = dy; p.dh = dh; if (D <= s + (t.isB ? t.size * 0.32 : 0.1)) this.impact(p, tx, ty); else { p.x += dx / D * s; p.y += dy / D * s; p.h += dh / D * s; }
    } this.projectiles = this.projectiles.filter(p => !p.done);
  },
  impact(p, x, y) {
    p.done = true; const foe = p.side === 'atk' ? 'def' : 'atk', slow = u => { if (p.slow) u.slow = Math.max(u.slow, u.boss ? p.slow * 0.4 : p.slow); }; Render.impactFx(p, x, y); if (p.arc || p.kind === 'ball' && p.splash || p.kind === 'fire') SFX.pop(p.arc);
    if (p.splash) { const air = p.arc ? 0 : 1; for (const u of this.units) if (!u.dead && u.side === foe && (air || u.def.move !== 'air') && Math.hypot(u.x - x, u.y - y) <= p.splash + 0.2) { this.damageUnit(u, p.dmg, p.src); slow(u); } if (p.side === 'atk') for (const b of this.buildings) if (!b.destroyed && this.dB(x, y, b) <= (b === p.t ? 9 : p.splash)) this.damageBuilding(b, b === p.t ? p.dmg : p.dmg * 0.6); }
    else if (p.t.isB ? !p.t.destroyed : !p.t.dead) { this.hurt(p.t, p.dmg, p.src); if (!p.t.isB) slow(p.t); }
  },

  // ---------- 结束 ----------
  survivors() { const s = {}; for (const u of this.units) if (!u.dead && u.owned) s[u.type] = (s[u.type] || 0) + 1; return s; },
  endBattle(reason) {
    if (this.ended) return; if (this.mode === 'night') return Night.finish(false, reason); this.ended = true; const win = this.stars > 0, s = Game.state, back = this.survivors();
    const r = this.result = { reason, win, mode: this.mode, stars: this.stars, percent: this.percent, lootGold: this.lootGold, lootElixir: this.lootElixir, trophyDelta: 0, usedTroops: { ...this.usedTroops }, usedSpells: this.usedSpells, back, chains: this.chains };
    const left = { ...this.army }; for (const k in back) left[k] = (left[k] || 0) + back[k]; for (const k in left) if (left[k] <= 0) delete left[k]; const sp = { ...this.spells }; for (const k in sp) if (sp[k] <= 0) delete sp[k]; r.left = left; r.leftSpells = sp;
    Game.gain('gold', this.lootGold); Game.gain('elixir', this.lootElixir); Game.addXp(10 + this.stars * 25 + this.percent / 4); s.stats.stars += this.stars; if (win) s.stats.wins++;
    if (this.mode === 'raid') { r.trophyDelta = win ? R(this.enemy.trophies * (0.5 + this.stars * 0.25)) : -Math.max(5, R(this.enemy.trophies * 0.6)); s.trophies = Math.max(0, s.trophies + r.trophyDelta); s.battleCount++; if (win) s.battleWins++; s.army = left; s.spells = sp; }
    if (this.onEnd) this.onEnd(r); Game.save(); win ? SFX.win() : SFX.lose(); UI.showResult(r);
  },
  exit() { this.active = false; this.enemy = null; this.units = []; this.projectiles = []; this.rings = []; this.queue = []; this.hero = null; this.rally = null; },
};
