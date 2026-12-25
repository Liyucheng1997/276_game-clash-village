// ============ 血月守夜：用自己的村庄抵挡一波波敌军 ============
const Night = {
  wave: 0, waves: [], phase: 'idle', spawnQ: [], perks: {}, t: 0,
  plan(n) { // 第 n 夜的波次表
    const total = Math.min(7, 3 + Math.floor((n + 1) / 2)), th = Game.thLevel(), out = [], r = rng(n * 97 + 5);
    for (let w = 1; w <= total; w++) {
      const pw = (5 + n * 2.6 + th * 1.1) * (0.65 + w * 0.32), g = []; let left = pw; const boss = w === total && n % 5 === 0;
      const pool = [['ghoul', 1, 5], ['shade', 1.3, 3]]; if (n >= 2 || w >= 3) pool.push(['wall_breaker', 1.6, 1.4]); if (n >= 2) pool.push(['bat', 1.2, 2.6]); if (n >= 2 || w === total) pool.push(['brute', 6, 1.6]);
      if (boss) { g.push('golem'); left *= 0.55; } if (n >= 3 && w === total && !boss) g.push('brute', 'brute');
      const theme = w > 1 && r() < 0.35 ? pool[Math.floor(r() * pool.length)][0] : null; while (left > 0 && g.length < 70) { const T = pool.reduce((s, p) => s + p[2] * (p[0] === theme ? 3 : 1), 0); let q = r() * T; for (const p of pool) { q -= p[2] * (p[0] === theme ? 3 : 1); if (q <= 0) { g.push(p[0]); left -= p[1]; break; } } }
      const dirs = Math.min(4, 1 + Math.floor((w + n * 0.6) / 2.4)), base = r() * TAU, ang = Array.from({ length: dirs }, (_, i) => base + i * TAU / dirs + (r() - 0.5) * 0.5); out.push({ units: g, ang, boss });
    } return out;
  },
  mult(n) { return (1.0 + Game.thLevel() * 0.075) * Math.pow(1.13, n - 1); },
  begin() {
    const s = Game.state, n = s.night; this.n = n; this.wave = 0; this.perks = {}; this.spawnQ = []; this.waves = this.plan(n); this.phase = 'prep'; this.t = 0;
    const own = { buildings: s.buildings.map(b => ({ ...b, level: Math.max(b.level, 0) })).filter(b => b.level > 0), obstacles: s.obstacles, loot: { gold: 0, elixir: 0 }, th: Game.thLevel(), name: '家园', trophies: 0, biome: 'grass' };
    Battle.start(own, { mode: 'night', guards: 0 }); Battle.started = true; const th = Battle.buildings.find(b => b.type === 'town_hall'); this.th = th;
    if (Battle.heroKey) { Battle.heroUsed = true; Battle.hero = Battle.spawn(Battle.heroKey, 'def', th.cx, th.cy + th.size / 2 + 1, { hero: 1, level: Game.heroLevel(Battle.heroKey), face: Math.PI / 2 }); }
    this.phase = 'prep'; this.t = 9; UI.waveBanner(`第 ${n} 夜`, '血月升起，守住大本营'); this.warn();
  },
  edgePt(a) { const c = Math.cos(a), s = Math.sin(a), k = 19.2 / Math.max(Math.abs(c), Math.abs(s)); return [20 + c * k, 20 + s * k]; },
  warn() { const w = this.waves[this.wave]; if (w) for (const a of w.ang) { const [x, y] = this.edgePt(a); Render.portal(x, y, true); } },
  startWave() {
    const w = this.waves[this.wave]; this.phase = 'fight'; Battle.nightWave = this.wave; const m = this.mult(this.n) * (1 + this.wave * 0.05), M = Battle.mods; this.spawnQ = w.units.map((type, i) => ({ type, m, t: type === 'golem' ? 2.5 : i * Math.min(0.42, 13 / w.units.length) + Math.random() * 0.3, a: w.ang[i % w.ang.length] }));
    for (let i = 0; i < M.militia; i++) { const a = i / M.militia * TAU; const u = Battle.spawn(i % 3 ? 'barbarian' : 'archer', 'def', this.th.cx + Math.cos(a) * 3.2, this.th.cy + Math.sin(a) * 3.2, { level: Math.max(2, Math.floor(this.n / 2) + 2), guard: 1 }); Render.landFx(u); }
    UI.waveBanner(w.boss ? '熔心巨像降临' : `第 ${this.wave + 1} / ${this.waves.length} 波`, w.boss ? '集中一切火力' : `${w.units.length} 个敌人正从 ${w.ang.length} 个方向逼近`, w.boss); SFX.horn(); w.boss && SFX.boss();
  },
  update(dt) {
    if (this.phase === 'prep') { this.t -= dt; if (this.t <= 0) this.startWave(); return; } if (this.phase !== 'fight') return;
    for (const q of this.spawnQ) { q.t -= dt; if (q.t <= 0) { const [x, y] = this.edgePt(q.a), j = () => (Math.random() - 0.5) * 2.4; const u = Battle.spawn(q.type, 'atk', clamp(x + j(), 0.6, 39.4), clamp(y + j(), 0.6, 39.4), { foe: 1, mult: q.type === 'golem' ? q.m * 0.62 : q.m, boss: q.type === 'golem' }); u.spawnFx = 1; Render.portalPop(u); } } this.spawnQ = this.spawnQ.filter(q => q.t > 0);
    if (Battle.mods.storm) { Battle.stormT -= dt; if (Battle.stormT <= 0) { Battle.stormT = 5 / Battle.mods.storm; const L = Battle.units.filter(u => !u.dead && u.side === 'atk'); if (L.length) { const u = L[Math.floor(Math.random() * L.length)]; Render.bolt([u.x, u.y, 15], [u.x, u.y, 0.2], 0xaee4ff, 0.09); Render.explode(u.x, u.y, 0, 0.6, 'ice'); SFX.zap(); Battle.damageUnit(u, 130 * this.mult(this.n)); } } }
    if (this.th.destroyed) return this.finish(false, '大本营失守');
    if (!this.spawnQ.length && !Battle.units.some(u => !u.dead && u.side === 'atk') && !Battle.queue.length) {
      this.wave++; Render.portal(0, 0, false); if (this.wave >= this.waves.length) return this.finish(true); this.phase = 'perk'; const h = Battle.hero; if (h) { if (h.dead) { h.dead = false; h.deadT = 0; h.hp = h.maxHp * 0.5; h.x = this.th.cx; h.y = this.th.cy + 3; h.cmd = null; h.target = null; h.path = null; Render.landFx(h, 1); } else h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.35); }
      for (const b of Battle.buildings) if (!b.destroyed) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.2); setTimeout(() => Battle.active && Battle.mode === 'night' && this.phase === 'perk' && UI.showPerks(this.roll()), 900);
    }
  },
  roll() { const ok = Object.keys(PERKS).filter(k => (this.perks[k] || 0) < PERKS[k].max && !((k === 'warlord' || k === 'focus') && !Battle.hero)); return Layout.shuffle(ok, Math.random).slice(0, 3); },
  take(k) {
    this.perks[k] = (this.perks[k] || 0) + 1; const M = Battle.mods, hp0 = M.heroHp, d0 = M.heroDmg; PERKS[k].mod(M); const h = Battle.hero; if (h) { const q = M.heroHp / hp0; h.maxHp *= q; h.hp *= q; h.dmg *= M.heroDmg / d0; }
    if (k === 'mend') { for (const b of Battle.buildings) { if (b.destroyed && (b.def || b.isWall)) { b.destroyed = false; b.hp = b.maxHp * 0.5; if (!b.isWall) Battle.destroyedCount--; Render.rebuilt(b); } else if (!b.destroyed) b.hp = b.maxHp; } Battle.buildWallMap(); Battle.costT++; }
    SFX.levelUp(); this.phase = 'prep'; this.t = 4; this.warn();
  },
  finish(win, reason) {
    if (Battle.ended) return; Battle.ended = true; const s = Game.state, n = this.n, back = Battle.survivors(), left = { ...Battle.army }; for (const k in back) left[k] = (left[k] || 0) + back[k]; for (const k in left) if (left[k] <= 0) delete left[k]; s.army = left; const sp = { ...Battle.spells }; for (const k in sp) if (sp[k] <= 0) delete sp[k]; s.spells = sp;
    const part = this.wave / this.waves.length, rw = win ? { gold: R(3500 * Math.pow(n, 0.9) * (1 + Game.thLevel() * 0.4)), elixir: R(3500 * Math.pow(n, 0.9) * (1 + Game.thLevel() * 0.4)), gems: 12 + n * 4 + (n % 5 === 0 ? 60 : 0) } : { gold: R(2500 * part * n), elixir: R(2500 * part * n), gems: 0 };
    for (const k in rw) if (rw[k]) Game.gain(k, rw[k]); if (win) { s.night = n + 1; s.stats.night = Math.max(s.stats.night, n); } Game.addXp(win ? 60 + n * 15 : 15); Game.save(); Render.portal(0, 0, false); win ? SFX.win() : SFX.lose();
    if (win) World.setMood('day'); UI.showResult({ mode: 'night', win, night: n, wave: this.wave, waves: this.waves.length, kills: Battle.kills, reward: rw, reason, perks: this.perks, stars: 0 });
  },
};

// ============ 天空远征：节点地图 + 遗物构筑 + 一支打到底的部队 ============
const NODE = {
  battle: { name: '敌岛', icon: 'shield', desc: '一座设防的浮岛' }, elite: { name: '精英', icon: 'golem', desc: '防御更强，天气险恶，必得遗物' }, camp: { name: '营地', icon: 'army_camp', desc: '休整并补充兵员' },
  relic: { name: '遗迹', icon: 'gembox', desc: '挑选一件遗物' }, event: { name: '奇遇', icon: 'scroll', desc: '未知的际遇' }, boss: { name: '云端王座', icon: 'moon', desc: '巨像守护的天空要塞' },
};
const SQUADS = [
  { key: 'iron', name: '铁壁军', desc: '巨人在前，法师压阵，炸弹人开路', icon: 'giant', army: h => ({ giant: Math.floor(h * 0.36 / 5), wall_breaker: 3, wizard: Math.floor(h * 0.24 / 4), archer: Math.floor(h * 0.25) }), spells: { heal: 1 } },
  { key: 'swarm', name: '狂潮军', desc: '人海战术，配上狂暴法术推平一切', icon: 'barbarian', army: h => ({ barbarian: Math.floor(h * 0.45), archer: Math.floor(h * 0.38), goblin: Math.floor(h * 0.2) }), spells: { rage: 2 } },
  { key: 'sky', name: '天穹军', desc: '气球越过城墙，天使跟随英雄', icon: 'balloon', army: h => ({ balloon: Math.floor(h * 0.45 / 5), healer: 1, archer: Math.floor(h * 0.3), wall_breaker: 2 }), spells: { lightning: 2 } },
];
const EVENTS = [
  { name: '搁浅的商船', text: '一艘商船卡在云礁里，船长愿意用货物换人手帮忙。', opts: [{ t: '派 5 名士兵帮忙，换一件遗物', cond: E => E.total() >= 8, fn: E => { E.lose(5); E.offerRelic(); return '货舱里翻出几件宝贝。'; } }, { t: '卖给他补给，得 8000 金币', fn: () => { Game.gain('gold', 8000); return '船长爽快付了钱。'; } }] },
  { name: '风暴祭坛', text: '残破的祭坛还在噼啪作响，闪电绕着石柱打转。', opts: [{ t: '触摸石柱：得 2 瓶雷电法术', fn: E => { E.addSpell('lightning', 2); return '雷光钻进了瓶子里。'; } }, { t: '供奉士兵：失去 3 人，全军伤害 +15%', cond: E => E.total() >= 6, fn: E => { E.lose(3); E.r.bonus = (E.r.bonus || 1) * 1.15; return '战士们的刀刃泛起蓝光。'; } }] },
  { name: '流浪佣兵', text: '一队佣兵坐在篝火旁，正在找下一份活计。', opts: [{ t: '花 6000 圣水雇佣：巨人 ×3、法师 ×2', cond: () => Game.state.elixir >= 6000, fn: E => { Game.pay({ elixir: 6000 }); E.addTroops({ giant: 3, wizard: 2 }); return '佣兵们收拾好行装登上了船。'; } }, { t: '一起喝一杯：野蛮人 ×6', fn: E => { E.addTroops({ barbarian: 6 }); return '酒过三巡，几个年轻人决定跟你走。'; } }] },
  { name: '云中花园', text: '一座没有主人的浮岛，开满发光的花，空气让人平静。', opts: [{ t: '采花酿药：得 2 瓶治疗法术', fn: E => { E.addSpell('heal', 2); return '药香飘满了甲板。'; } }, { t: '仔细搜寻：得 25 宝石', fn: () => { Game.gain('gems', 25); return '花丛下埋着几颗宝石。'; } }] },
];
const Expedition = {
  get r() { return Game.state.exped; }, total() { return Object.values(this.r.army).reduce((a, b) => a + b, 0); },
  housing() { return 34 + Game.thLevel() * 12; },
  start(sq) {
    const seed = Math.floor(Math.random() * 1e9), q = rng(seed), plan = [['battle', 'battle'], ['battle', 'event', 'battle'], ['relic', 'battle', 'camp'], ['elite', 'battle', 'event'], ['camp', 'relic', 'battle'], ['elite', 'battle', 'elite'], ['camp', 'event'], ['boss']], bio = ['grass', 'autumn', 'autumn', 'snow', 'snow', 'ember', 'ember', 'ember'];
    const layers = plan.map((L, l) => Layout.shuffle(L, q).map((type, i) => ({ type, biome: bio[l], seed: Math.floor(q() * 1e9), hazard: type === 'elite' ? (q() < 0.5 ? 'storm' : 'fire') : null, next: [] })));
    for (let l = 0; l < layers.length - 1; l++) { const A = layers[l], B = layers[l + 1]; A.forEach((n, i) => { const c = A.length === 1 ? 0 : i / (A.length - 1) * (B.length - 1); n.next.push(Math.round(c)); if (q() < 0.6) { const e = clamp(Math.round(c) + (q() < 0.5 ? -1 : 1), 0, B.length - 1); if (!n.next.includes(e)) n.next.push(e); } }); B.forEach((n, j) => { if (!A.some(a => a.next.includes(j))) A[Math.round(B.length === 1 ? 0 : j / (B.length - 1) * (A.length - 1))].next.push(j); }); }
    const S0 = SQUADS.find(s => s.key === sq); Game.state.exped = { seed, layers, layer: -1, at: -1, army: S0.army(this.housing()), spells: { ...S0.spells }, relics: [], squad: sq, bonus: 1, wins: 0, pending: null }; for (const k in this.r.army) if (!this.r.army[k]) delete this.r.army[k]; Game.save(); UI.showExped();
  },
  can(l, i) { const r = this.r; if (r.pending) return false; if (l !== r.layer + 1) return false; return r.layer < 0 || r.layers[r.layer][r.at].next.includes(i); },
  mods() { const m = baseMods(); for (const k of this.r.relics) RELICS[k].mod(m); m.troopDmg *= this.r.bonus || 1; return m; },
  addTroops(o) { for (const k in o) this.r.army[k] = (this.r.army[k] || 0) + o[k]; }, addSpell(k, n) { this.r.spells[k] = (this.r.spells[k] || 0) + n; },
  lose(n) { for (const k of ['goblin', 'barbarian', 'archer', 'wall_breaker', 'giant', 'wizard', 'balloon']) while (n > 0 && this.r.army[k] > 0) { this.r.army[k]--; n--; if (!this.r.army[k]) delete this.r.army[k]; } },
  enter(l, i) {
    const r = this.r, N = r.layers[l][i]; if (!this.can(l, i)) return; 
    if (['battle', 'elite', 'boss'].includes(N.type)) { r.target = [l, i]; return UI.showExpedScout(N, this.enemyFor(N, l)); }
    r.layer = l; r.at = i; if (N.type === 'camp') { const th = Game.thLevel(); r.pending = { kind: 'camp', opts: [{ barbarian: 6 + th, archer: 4 + th }, { giant: 2 + Math.floor(th / 2), wall_breaker: 2 }, { wizard: 2 + Math.floor(th / 3), healer: th > 5 ? 1 : 0 }] }; } else if (N.type === 'relic') r.pending = { kind: 'relic', opts: this.rollRelics(3) }; else r.pending = { kind: 'event', id: N.seed % EVENTS.length }; Game.save(); UI.showExped();
  },
  enemyFor(N, l) { const th = Game.thLevel(), e = EnemyGen.generate(th, 0, { seed: N.seed, th: clamp(th - 2 + Math.floor((l + 1) / 3), 1, MAX_TH), biome: N.biome, elite: N.type !== 'battle', boss: N.type === 'boss', loot: N.type === 'battle' ? 0.6 : 1.1, name: N.type === 'boss' ? '云端王座' : null }); return e; },
  fight(N, e) { const [l, i] = this.r.target; Battle.start(e, { mode: 'exped', army: this.r.army, spells: this.r.spells, mods: this.mods(), hazard: N.hazard, guards: N.type === 'battle' ? 1 : 1.3, onEnd: r => this.done(r, N, l, i) }); },
  done(res, N, l, i) {
    const r = this.r; r.army = res.left; r.spells = res.leftSpells; res.node = N.type; res.over = !res.win; if (!res.win) { res.runWins = r.wins; Game.state.exped = null; return; } r.wins++; r.layer = l; r.at = i;
    // 打赢后医疗船救回一半伤员
    res.saved = {}; for (const t in res.usedTroops) { const n = Math.ceil((res.usedTroops[t] - (res.back[t] || 0)) * 0.5); if (n > 0) { res.saved[t] = n; this.addTroops({ [t]: n }); } }
    if (N.type === 'boss') { res.cleared = true; res.gems = 150; Game.gain('gems', 150); Game.state.stats.runs++; Game.state.exped = null; return; }
    const th = Game.thLevel(), pack = Layout.shuffle([{ barbarian: 5 + res.stars, archer: 3 + res.stars }, { giant: 1 + res.stars }, { wizard: 1 + res.stars }, { balloon: 1 + res.stars }, { goblin: 5 + res.stars * 2, wall_breaker: 2 }], Math.random).slice(0, 2);
    r.pending = N.type === 'elite' ? { kind: 'relic', opts: this.rollRelics(3) } : { kind: 'spoils', opts: [...pack.map(p => ({ troops: p })), Math.random() < 0.55 ? { relic: this.rollRelics(1)[0] } : { spell: SPELL_ORDER[Math.floor(Math.random() * 3)] }].filter(o => o.troops || o.relic || o.spell) }; void th;
  },
  rollRelics(n) { return Layout.shuffle(Object.keys(RELICS).filter(k => !this.r.relics.includes(k)), Math.random).slice(0, n); },
  offerRelic() { this.r.pending = { kind: 'relic', opts: this.rollRelics(3) }; },
  gainRelic(k) { this.r.relics.push(k); Game.state.stats.relics++; SFX.levelUp(); },
  choose(i) { const p = this.r.pending; if (!p) return; const o = p.opts?.[i]; this.r.pending = null; if (p.kind === 'relic') o && this.gainRelic(o); else if (p.kind === 'camp') { this.addTroops(o); for (const k in this.r.army) if (!this.r.army[k]) delete this.r.army[k]; SFX.levelUp(); } else if (p.kind === 'spoils') { if (o.troops) this.addTroops(o.troops); if (o.relic) this.gainRelic(o.relic); if (o.spell) this.addSpell(o.spell, 1); SFX.levelUp(); } Game.save(); UI.showExped(); },
  event(i) { const p = this.r.pending, E = EVENTS[p.id], o = E.opts[i]; this.r.pending = null; const msg = o.fn(this); Game.save(); UI.toast(msg); SFX.coin(); UI.showExped(); },
  abandon() { Game.state.exped = null; Game.save(); },
};
