// ============ 主循环与输入 ============
const Main = {
  placementType: null, dragBuilding: null, dragStart: null, last: 0, hudT: 0, ptr: new Map(), pinch: 0,
  async init() {
    const tip = (t, p) => { UI.$('boot-tip').textContent = t; UI.$('boot-fill').style.width = p * 100 + '%'; return new Promise(r => setTimeout(r)); };
    if (!window.THREE || !document.createElement('canvas').getContext('webgl2')) { UI.$('boot-tip').textContent = '需要支持 WebGL2 的浏览器，请更新浏览器或开启硬件加速'; return; }
    await tip('正在搭建浮岛', 0.08); if (!Game.load()) Game.newState(); Render.init(UI.$('game')); await tip('正在给士兵画像', 0.35); await Icons.build(p => { UI.$('boot-fill').style.width = 35 + p * 55 + '%'; });
    if (!Game.state.soundOn) SFX.toggle(); UI.init(); UI.updateHUD(); this.bind(UI.$('game')); await tip('点亮篝火', 0.95); Render.draw(0.016); setTimeout(() => { UI.$('boot').classList.add('done'); setTimeout(() => UI.$('boot').remove(), 900); }, 120); this.ready = true;
    requestAnimationFrame(t => { this.last = t; this.loop(t); }); setInterval(() => { if (!Battle.active) Game.save(); }, 5000); addEventListener('beforeunload', () => { if (!Battle.active) Game.save(); }); addEventListener('pointerdown', () => SFX.music(), { once: true });
    if (!Game.state.stats.v2) { Game.state.stats.v2 = 1; if (!Game.heroReady() && Game.countType('hero_altar') < Game.maxCount('hero_altar')) { const p = Game.findFreeSpot(3); if (p) Game.addBuilding('hero_altar', 1, p.x, p.y); } setTimeout(() => UI.toast('欢迎回到云上：英雄已在祭坛待命'), 1500); }
  },
  bind(cv) {
    let down = null, moved = false, hold = 0, rep = 0; const stop = () => { clearTimeout(hold); clearInterval(rep); hold = rep = 0; };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      try { cv.setPointerCapture(e.pointerId); } catch {} this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); stop(); if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); down = null; moved = true; return; } if (this.ptr.size > 2) return; down = { x: e.clientX, y: e.clientY, r: e.button === 2 || e.button === 1 }; moved = false; if (down.r) return;
      if (!Battle.active && !this.placementType && !Render.previewEnemy) { const p = Render.pick(e.clientX, e.clientY); if (p.b && p.b === Render.selectedBuilding) { this.dragBuilding = p.b; this.dragStart = { x: p.b.x, y: p.b.y }; const g = Render.screenToGrid(e.clientX, e.clientY); this.grab = { x: g.gx - p.b.x, y: g.gy - p.b.y }; } }
      if (Battle.active && Battle.selected?.kind === 'troop') hold = setTimeout(() => { if (moved) return; rep = setInterval(() => { const q = this.ptr.get(e.pointerId); if (!q || !Battle.active || Battle.ended || Battle.selected?.kind !== 'troop') return stop(); this.holding = true; this.deployAt(q.x, q.y); }, 95); }, 230);
    });
    addEventListener('pointermove', e => {
      const q = this.ptr.get(e.pointerId); if (!q) { if (this.placementType && e.target === cv) this.updatePlacement(e.clientX, e.clientY); return; } const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch > 0) this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / this.pinch); this.pinch = d; Render.pan(dx / 2, dy / 2); return; }
      if (!down) return; if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) { moved = true; if (!rep) stop(); } if (down.r) { Render.rotate(-dx * 0.008); return; } if (this.dragBuilding) { if (!moved) return; const { gx, gy } = Render.screenToGrid(e.clientX, e.clientY), b = this.dragBuilding, s = BUILDINGS[b.type].size; b.x = clamp(R(gx - this.grab.x), 1, GRID - s - 1); b.y = clamp(R(gy - this.grab.y), 1, GRID - s - 1); } else if (this.placementType && e.pointerType !== 'mouse') this.updatePlacement(e.clientX, e.clientY); else if (moved && !this.holding && !rep) Render.pan(dx, dy);
    });
    const up = e => {
      const q = this.ptr.get(e.pointerId); if (!q) return; this.ptr.delete(e.pointerId); const h = this.holding; stop(); this.holding = false; if (this.ptr.size) { down = null; return; } this.pinch = 0;
      if (this.dragBuilding) { const b = this.dragBuilding; this.dragBuilding = null; if (!Game.canPlace(b.x, b.y, BUILDINGS[b.type].size, b)) { b.x = this.dragStart.x; b.y = this.dragStart.y; SFX.error(); UI.toast('这里放不下'); } else if (moved && (b.x !== this.dragStart.x || b.y !== this.dragStart.y)) { SFX.build(); FX.smoke(b.x + 1 - HALF, 0.2, b.y + 1 - HALF, 1, [0.75, 0.65, 0.5], 4); Game.save(); Render.groundSig = null; } if (moved) { down = null; return; } }
      if (down && !moved && !down.r && !h && e.type === 'pointerup') this.onTap(q.x, q.y); down = null;
    }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', () => { stop(); this.ptr.clear(); this.holding = false; if (this.dragBuilding) { Object.assign(this.dragBuilding, this.dragStart); this.dragBuilding = null; } });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0011)); }, { passive: false });
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (k === 'escape') { if (this.placementType) this.exitPlacement(true); else if (Battle.active) { Battle.selected = null; UI.renderDeployBar(); } else UI.closeAll(); } else if (k === 'q') Render.rotate(Math.PI / 4); else if (k === 'e') Render.rotate(-Math.PI / 4); else if (k === ' ' && e.target === document.body) { e.preventDefault(); Render.center(); } else if (Battle.active && !e.repeat) { if ('123'.includes(k)) this.skill(+k - 1); else if (k === 'f') UI.pickOrder('rally'); else if (k === 'g') UI.pickOrder('drop'); else if (k === 'h' && Battle.heroKey) UI.selectDeploy('hero', Battle.heroKey); } });
  },
  skill(i) { if (!Battle.hero) { UI.toast(Battle.heroKey ? '先把英雄部署到场上' : '还没有英雄'); return; } Battle.skill(i); },
  zoomAt(x, y, f) { Render.zoomAt(x, y, f); },
  deployAt(sx, sy) { const { gx, gy } = Render.screenToGrid(sx, sy), t = Battle.selected.type, ok = Battle.deploy(t, gx, gy); if (ok) { if (!(Battle.army[t] > 0)) { const n = TROOP_ORDER.find(k => Battle.army[k] > 0); Battle.selected = null; if (!this.holding && n) Battle.selected = { kind: 'troop', type: n }; } UI.renderDeployBar(); } return ok; },
  onTap(sx, sy) {
    if (Battle.active) {
      if (Battle.ended) return; const s = Battle.selected, g = Render.screenToGrid(sx, sy); if (!s) { UI.toast('先在下方选择部队、法术或英雄'); return; } if (s.kind === 'troop') return void this.deployAt(sx, sy); if (s.kind === 'spell') { if (Battle.castSpell(s.type, g.gx, g.gy)) { if (!(Battle.spells[s.type] > 0)) Battle.selected = Battle.hero && !Battle.hero.dead ? { kind: 'hero' } : null; UI.renderDeployBar(); } return; } if (s.kind === 'drop') { if (Battle.airdrop(g.gx, g.gy)) { Battle.selected = Battle.hero ? { kind: 'hero' } : null; UI.renderDeployBar(); } return; }
      const p = Render.pick(sx, sy); if (s.kind === 'rally') { if (p.b && !p.b.destroyed && Battle.orderRally(p.b)) { Battle.selected = Battle.hero ? { kind: 'hero' } : null; UI.renderDeployBar(); } else UI.toast('请点选一座建筑'); return; }
      if (s.kind === 'hero') { const h = Battle.hero; if (!h) { if (Battle.deployHero(g.gx, g.gy)) UI.renderDeployBar(); return; } if (h.dead) return; let foe = null, bd = 34; for (const u of Battle.units) if (!u.dead && u.side !== h.side) { const q = Render.gridToScreen(u.x, u.y, u.def.move === 'air' ? 2.6 : 0.7), d = Math.hypot(q.x - sx, q.y - sy); if (d < bd) { bd = d; foe = u; } } if (foe && Battle.canHit(h, foe)) Battle.attackCmd(h, foe); else if (p.b && !p.b.destroyed && h.side === 'atk') Battle.attackCmd(h, p.b); else Battle.move(h, g.gx, g.gy); SFX.click(); } return;
    }
    if (Render.previewEnemy) return;
    if (this.placementType) { this.updatePlacement(sx, sy); const d = BUILDINGS[this.placementType], { x, y } = Render.placement; if (Game.canPlace(x, y, d.size, null)) { const b = Game.placeNew(this.placementType, x, y); if (b) { FX.smoke(x + d.size / 2 - HALF, 0.2, y + d.size / 2 - HALF, 1, [0.75, 0.65, 0.5], 5); UI.updateHUD(); if (this.placementType === 'wall' && Game.canBuild('wall').ok) { Render.placement = { type: 'wall', x, y, valid: false }; return; } } this.exitPlacement(false); } else { SFX.error(); UI.toast('这里放不下'); } return; }
    const p = Render.pick(sx, sy); if (p.ship) { SFX.click(); UI.showExped(); return; } const b = p.b || this.cell(p.gx, p.gy, 'building'); if (b) { if ((b.type === 'gold_mine' || b.type === 'elixir_pump') && b.stored >= Math.min(60, (Game.bLevelData(b) || { cap: 1e9 }).cap * 0.12) && !b.upgrading) { Game.collect(b); UI.updateHUD(); return; } SFX.click(); UI.showBuilding(b); return; } const o = p.o || this.cell(p.gx, p.gy, 'obstacle'); if (o) { SFX.click(); UI.showObstacle(o); return; } UI.closeAll();
  },
  cell(gx, gy, kind) { const x = Math.floor(gx), y = Math.floor(gy); if (x < 0 || y < 0 || x >= GRID || y >= GRID) return null; const c = Game.occupancy(null)[y * GRID + x]; return c && c.kind === kind ? c.ref : null; },
  enterPlacement(type) { this.placementType = type; const d = BUILDINGS[type], g = Render.screenToGrid(innerWidth / 2, innerHeight / 2), s = Game.findFreeSpot(d.size) || { x: 18, y: 18 }; void g; Render.placement = { type, ...s, valid: true }; UI.toast(`点击地面放置${d.name}${type === 'wall' ? '，可连续放置' : ''}，Esc 取消`); },
  updatePlacement(sx, sy) { if (!this.placementType) return; const d = BUILDINGS[this.placementType], { gx, gy } = Render.screenToGrid(sx, sy), x = clamp(R(gx - d.size / 2), 1, GRID - d.size - 1), y = clamp(R(gy - d.size / 2), 1, GRID - d.size - 1); Render.placement = { type: this.placementType, x, y, valid: Game.canPlace(x, y, d.size, null) }; },
  exitPlacement(c) { this.placementType = null; Render.placement = null; if (c) UI.toast('已取消放置'); },
  focusBuilding(b) { if (!b) return; const s = BUILDINGS[b.type].size; Render.look(b.x + s / 2, b.y + s / 2, 46); UI.showBuilding(b); },
  step(dt) { if (Battle.active) { const sp = Battle.ended ? 1 : Battle.speed; for (let i = 0; i < sp; i++) Battle.update(dt); if (!Battle.active) return; UI.updateBattleHUD(); } else { Game.tickEconomy(dt); this.hudT -= dt; if (this.hudT <= 0 || Game.dirty) { this.hudT = 0.4; Game.dirty = false; UI.updateHUD(); } } },
  loop(t) { const ms = t - this.last, dt = clamp(ms / 1000 || 0.016, 0.001, 0.06); this.last = t; this.step(dt); Render.draw(dt); Render.autoQuality(ms); requestAnimationFrame(q => this.loop(q)); },
};
addEventListener('DOMContentLoaded', () => Main.init());
window.G = { Game, Battle, Render, UI, EnemyGen, World, FX, Main, Night, Expedition, Icons, SFX };
