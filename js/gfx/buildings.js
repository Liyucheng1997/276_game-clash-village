// ============ 建筑模型（全部原创，随等级换材质与结构） ============
// 每个建筑分 4 个阶段：木石 → 砖石 → 青岩钢铁 → 星辉黑曜
const tierOf = (L, max = 8) => (L <= 2 ? 0 : L <= 4 ? 1 : L <= 6 ? 2 : 3);
const ROOF = [S.thatch, S.terra, S.royal, S.violet], WALLS = [S.stone, S.stoneL, S.slate, S.obsid], TRIM = [S.woodD, S.wood, S.steel, S.gold];
const RF = { mine: [S.thatch, S.amber, S.terraD, S.plum], barracks: [S.thatch, S.terra, S.rose, S.plum], tower: [S.thatch, S.terra, S.teal, S.violet] };
const BASE = [S.dirt, S.stone, S.slate, S.slateD];

const BM = {
  town_hall(k, L, T, o) {
    const R = ROOF[T], W = WALLS[T];
    k.base(3.9, BASE[Math.max(1, T)], { h: 0.2 });
    k.box(3.3, 0.24, 3.3, tint(BASE[Math.max(1, T)], 1.1), 0, 0.18, 0, { b: 0.07 });
    // 主体：石基 + 木骨架泥墙
    k.masonry(2.7, 0.85, 2.7, W, 0, 0.4, 0, { quoin: T > 1 ? S.steel : S.stoneL });
    if (T < 2) {
      k.box(2.6, 0.95, 2.6, S.cream, 0, 1.22, 0, { b: 0.04 });
      for (const r of [0, 1, 2, 3]) { k.push(0, 1.22, 0, r * Math.PI / 2); for (const x of [-1.25, -0.42, 0.42, 1.25]) k.box(0.15, 0.98, 0.12, S.woodD, x, 0, 1.3); k.box(2.75, 0.14, 0.14, S.woodD, 0, 0, 1.3).box(2.75, 0.14, 0.14, S.woodD, 0, 0.84, 1.3); k.beam([-1.2, 0.1, 1.31], [-0.48, 0.85, 1.31], 0.09, S.woodD).beam([1.2, 0.1, 1.31], [0.48, 0.85, 1.31], 0.09, S.woodD); k.pop(); }
    } else k.masonry(2.6, 0.95, 2.6, W, 0, 1.22, 0, { quoin: TRIM[T] });
    for (const r of [0, 1, 2, 3]) { k.push(0, 0, 0, r * Math.PI / 2); k.window(0.4, 0.5, 0, 1.45, 1.33); if (r) k.window(0.3, 0.34, -0.8, 0.7, 1.4).window(0.3, 0.34, 0.8, 0.7, 1.4); k.pop(); }
    // 大门 + 台阶
    k.door(0.86, 1.0, 0, 0.42, 1.4, 0, TRIM[T]);
    for (let i = 0; i < 3; i++) k.box(1.3 - i * 0.12, 0.14, 0.3, S.stoneL, 0, 0.02 + i * 0.13, 2.02 - i * 0.2, { b: 0.04 });
    for (const s of [-1, 1]) { k.torch(s * 0.86, 0.4, 1.68, 0.62); k.banner(0.36, 0.85, T > 2 ? S.violet : T > 1 ? S.blue : S.red, s * 1.02, 2.1, 1.44); }
    k.hip(3.5, 3.5, 1.55, R, 0, 2.15, 0, { top: 0.22, curve: 0.22, tw: 0.36, ridge: TRIM[T] });
    // 顶层阁楼
    k.box(0.86, 0.5, 0.86, T > 1 ? W : S.cream, 0, 3.55, 0).window(0.34, 0.3, 0, 3.66, 0.44).window(0.34, 0.3, 0.44, 3.66, 0, Math.PI / 2);
    k.hip(1.25, 1.25, 0.9, R, 0, 4.0, 0, { top: 0.04, tw: 0.28, ridge: TRIM[T] });
    k.flag(0.95, T > 2 ? S.violet : T > 1 ? S.blue : S.red, 0, 4.82, 0, { l: 0.75, tail: 1, pole: S.brass });
    // 烟囱
    k.masonry(0.42, 1.5, 0.42, S.stoneD, -1.0, 2.2, -0.7, { dens: 0.6 }); k.box(0.54, 0.14, 0.54, S.stone, -1.0, 3.68, -0.7); o.smoke.push([-1, 3.95, -0.7]);
    // 老虎窗
    for (const r of [0, Math.PI / 2]) k.push(0, 2.45, 0, r).box(0.62, 0.52, 0.5, S.cream, 0, 0, 1.22).window(0.32, 0.32, 0, 0.1, 1.48).gable(0.95, 0.8, 0.42, R, 0, 0.5, 1.2, { ry: Math.PI / 2, rows: 2, tw: 0.24 }).pop();
    if (L >= 3) for (const [x, z] of L >= 5 ? [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]] : [[-1.5, 1.5], [1.5, -1.5]]) {
      k.cyl(0.4, 0.48, 2.2, W, x, 0.1, z, { n: 12 }); for (let i = 0; i < 9; i++) { const a = k.r() * TAU, y = 0.3 + k.r() * 1.6; k.push(x, y, z, a).box(0.24, 0.16, 0.1, W, 0, 0, 0.42, { b: 0.03, j: 0.25 }).pop(); }
      k.cyl(0.54, 0.42, 0.24, TRIM[T], x, 2.2, z, { n: 12 }); k.crenelR(0.48, 7, W, x, 2.42, z, { h: 0.22 }); k.spire(0.5, 0.95, R, x, 2.55, z, { ball: S.brass }); k.push(x, 1.3, z, x > 0 ? (z > 0 ? 0 : Math.PI / 2) : 0).window(0.2, 0.36, 0, 0, 0.42).pop();
    }
    if (L >= 7) {
      o.mover('ring', [0, 5.2, 0], 'spin', m => { m.tor(1.15, 0.05, S.gold, 0, 0, 0, { rx: Math.PI / 2, n: 40 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.crystal(0.11, 0.5, S.crystal, Math.cos(a) * 1.15, -0.24, Math.sin(a) * 1.15); } });
    }
    for (const [x, z] of [[-1.75, 0.6], [1.75, -0.4]]) k.barrel(x, 0.12, z, 0.9);
    k.crate(1.68, 0.12, 0.6, 0.9, 0.3).crate(1.7, 0.5, 0.62, 0.6, 0.8);
  },

  gold_mine(k, L, T, o) {
    k.box(2.8, 0.1, 2.8, S.dirt, 0, -0.03, 0, { b: 0.05 });
    // 岩丘
    for (const [x, y, z, r] of [[-0.6, 0.35, -0.7, 0.85], [0.45, 0.35, -0.85, 0.8], [-0.05, 0.85, -0.8, 0.75], [-1.05, 0.2, -0.1, 0.5], [1.05, 0.2, -0.3, 0.52], [0.25, 1.25, -0.95, 0.45]]) k.rock(r, T > 1 ? S.slate : S.stoneD, x, y, z, { s: [1.05, 0.95, 1], top: S.stone });
    for (let i = 0; i < 7 + L; i++) { const a = -0.3 - k.r() * 2.6, r = 0.75 + k.r() * 0.5; k.rock(0.09 + k.r() * 0.07, S.gold, Math.cos(a) * r, 0.35 + k.r() * 1.1, -0.35 + Math.sin(a) * r * 0.5, { d: 0 }); }
    // 坑道门框
    const F = T > 1 ? S.iron : S.woodD;
    k.box(0.92, 1.0, 0.5, S.black, 0, 0.02, 0.0, { grad: 0 }); k.box(0.2, 1.15, 0.24, F, -0.54, 0, 0.28).box(0.2, 1.15, 0.24, F, 0.54, 0, 0.28).box(1.5, 0.24, 0.3, F, 0, 1.12, 0.28); k.beam([-0.54, 0.75, 0.3], [-0.2, 1.12, 0.3], 0.1, F).beam([0.54, 0.75, 0.3], [0.2, 1.12, 0.3], 0.1, F);
    k.sph(0.13, S.lamp, 0, 1.0, 0.42, { n: 8 }).cyl(0.05, 0.12, 0.08, S.ironD, 0, 1.08, 0.42, { n: 8 });
    if (T > 0) k.gable(1.7, 0.95, 0.42, RF.mine[T], 0, 1.36, 0.18, { rows: 3, wall: F });
    // 铁轨与矿车
    for (let i = 0; i < 5; i++) k.box(0.78, 0.06, 0.13, S.woodD, 0, 0.05, 0.42 + i * 0.24); for (const s of [-1, 1]) k.box(0.06, 0.07, 1.2, S.steel, s * 0.27, 0.1, 0.9, { b: 0.01 });
    o.mover('cart', [0, 0.16, 0.95], 'cart', m => {
      for (const x of [-0.29, 0.29]) for (const z of [-0.2, 0.2]) m.cyl(0.11, 0.11, 0.06, S.ironD, x, 0.1, z, { rz: Math.PI / 2, n: 10 });
      m.box(0.5, 0.36, 0.62, T > 1 ? S.iron : S.wood, 0, 0.14, 0, { t: 1.22 }).box(0.66, 0.07, 0.8, S.ironD, 0, 0.46, 0);
      for (let i = 0; i < 12; i++) m.rock(0.11 + m.r() * 0.06, S.gold, (m.r() - 0.5) * 0.44, 0.53 + m.r() * 0.13, (m.r() - 0.5) * 0.56, { d: 0 });
    });
    k.crate(-1.05, 0.05, 0.85, 0.95, 0.2); k.barrel(1.08, 0.05, 0.7); k.torch(-0.95, 0.05, 0.35, 0.7);
    k.beam([0.95, 0.05, 1.15], [1.25, 0.75, 1.0], 0.05, S.woodL, { round: 1 }); k.push(1.24, 0.72, 1.0, 0.4).tor(0.24, 0.035, S.steel, 0, -0.18, 0, { arc: 2.2, rz: 0.5, n: 10 }).pop();
  },

  elixir_pump(k, L, T, o) {
    const M = T > 2 ? S.gold : T > 1 ? S.steel : T > 0 ? S.brass : S.copper;
    k.cyl(1.28, 1.36, 0.18, BASE[Math.max(1, T)], 0, 0, 0, { n: 20 }); for (let i = 0; i < 14; i++) k.push(0, 0.1, 0, i / 14 * TAU).box(0.5, 0.2, 0.28, S.stone, 0, 0, 1.2, { b: 0.05, j: 0.25 }).pop();
    k.cyl(0.62, 0.72, 0.36, WALLS[T], 0, 0.16, 0, { n: 14 }).tor(0.66, 0.06, M, 0, 0.5, 0, { rx: Math.PI / 2, n: 22 });
    // 玻璃罐
    k.cyl(0.46, 0.46, 0.72, S.elixir, 0, 0.55, 0, { n: 16, b: 0.08, grad: 0.4 }); o.glass.cyl(0.55, 0.55, 1.15, S.glassP, 0, 0.5, 0, { n: 20, b: 0.12 });
    k.tor(0.56, 0.055, M, 0, 1.63, 0, { rx: Math.PI / 2, n: 22 }).cyl(0.34, 0.6, 0.3, M, 0, 1.64, 0, { n: 16 }).cyl(0.14, 0.14, 0.3, S.ironD, 0, 1.92, 0, { n: 10 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78; k.cyl(0.05, 0.05, 1.2, M, Math.cos(a) * 0.58, 0.48, Math.sin(a) * 0.58, { n: 7 }); }
    // 弯管 + 地脉泵
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU + 0.55, c = Math.cos(a), s = Math.sin(a);
      k.tube([[c * 0.3, 1.75, s * 0.3], [c * 0.62, 2.0 + i * 0.08, s * 0.62], [c * 1.0, 1.75, s * 1.0], [c * 1.04, 0.9, s * 1.04], [c * 1.04, 0.15, s * 1.04]], 0.085, M, { seg: 20 });
      k.tor(0.11, 0.035, S.ironD, c * 1.04, 0.85, s * 1.04, { rx: Math.PI / 2, n: 12 }).cyl(0.2, 0.24, 0.16, S.ironD, c * 1.04, 0.12, s * 1.04, { n: 10 });
      k.sph(0.075, S.elixir, c * 1.04, 1.12, s * 1.04 + 0.05, { n: 8 });
    }
    o.mover('piston', [0, 2.0, 0], 'piston', m => { m.cyl(0.07, 0.07, 0.5, S.steel, 0, 0, 0, { n: 8 }).cyl(0.2, 0.24, 0.14, M, 0, 0.45, 0, { n: 12 }).sph(0.11, S.elixir, 0, 0.66, 0); });
    if (T > 1) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.6; k.crystal(0.12, 0.6, S.elixir, Math.cos(a) * 1.1, 0.12, Math.sin(a) * 1.1, { rx: 0.25 }); }
  },

  gold_storage(k, L, T, o) {
    const W = WALLS[T], F = T > 1 ? S.steel : T > 0 ? S.iron : S.woodD;
    k.base(2.75, BASE[Math.max(1, T)]);
    T ? k.masonry(2.25, 0.95, 2.25, W, 0, 0.1, 0, { quoin: TRIM[T], t: 1.05 }) : k.planks(2.25, 0.95, 2.25, S.wood, 0, 0.1, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(0.34, 1.32, 0.34, F, x * 1.06, 0.08, z * 1.06, { b: 0.06 }); k.sph(0.16, T > 2 ? S.crystal : S.brass, x * 1.06, 1.48, z * 1.06, { n: 10 }); }
    for (const r of [0, 1, 2, 3]) k.push(0, 0, 0, r * Math.PI / 2).box(2.15, 0.17, 0.2, F, 0, 0.98, 1.12).box(2.0, 0.09, 0.08, F, 0, 0.42, 1.18).cyl(0.26, 0.26, 0.09, S.gold, 0, 0.62, 1.16, { rx: Math.PI / 2, n: 16 }).box(0.1, 0.24, 0.05, S.brass, 0, 0.5, 1.26, { b: 0.01 }).pop();
    // 金币堆
    o.mover('fill', [0, 0.3, 0], 'fill', m => {
      m.lathe([[0.98, 0], [0.99, 0.55], [0.72, 0.92], [0.34, 1.22], [0, 1.32]], tint(S.gold, 0.8), 0, 0, 0, { n: 14 });
      for (let i = 0; i < 95; i++) { const a = m.r() * TAU, q = Math.sqrt(m.r()), r = q * 0.96, y = 1.33 - q * q * 0.78 + (m.r() - 0.5) * 0.06; m.cyl(0.13, 0.13, 0.045, S.gold, Math.cos(a) * r, y, Math.sin(a) * r, { rx: (m.r() - 0.5) * 1.5, rz: (m.r() - 0.5) * 1.5, n: 9, b: 0.012, j: 0.3 }); }
      for (let i = 0; i < 3 + T * 2; i++) { const a = m.r() * TAU, r = m.r() * 0.6; m.crystal(0.08, 0.26, [S.crystal, S.elixir, S.rune][i % 3], Math.cos(a) * r, 1.12 - r * 0.4, Math.sin(a) * r, { rx: 0.4 }); }
    });
  },

  elixir_storage(k, L, T, o) {
    const M = [S.woodD, S.brass, S.steel, S.gold][T];
    k.base(2.6, BASE[Math.max(1, T)]); k.cyl(0.92, 1.08, 0.34, WALLS[T], 0, 0.1, 0, { n: 16 }).tor(0.93, 0.08, M, 0, 0.46, 0, { rx: Math.PI / 2, n: 26 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.785, c = Math.cos(a), s = Math.sin(a); k.tube([[c * 0.95, 0.15, s * 0.95], [c * 1.22, 0.75, s * 1.22], [c * 1.18, 1.4, s * 1.18], [c * 0.86, 1.98, s * 0.86]], 0.085, M, { seg: 14 }); k.sph(0.13, S.brass, c * 0.86, 2.02, s * 0.86, { n: 8 }).box(0.36, 0.2, 0.36, S.stoneD, c * 0.98, 0.08, s * 0.98); }
    o.mover('liquid', [0, 1.35, 0], 'liquid', m => { const p = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 0.72; p.push([Math.cos(a) * 0.9, Math.sin(a) * 0.9]); } p.push([0, p[p.length - 1][1]]); m.lathe(p, S.elixir, 0, 0, 0, { n: 24, grad: 0.55 }); for (let i = 0; i < 9; i++) { const a = m.r() * TAU, r = m.r() * 0.55; m.sph(0.05 + m.r() * 0.05, S.elixir, Math.cos(a) * r, 0.74 + m.r() * 0.05, Math.sin(a) * r, { n: 7 }); } });
    o.glass.sph(1.0, S.glassP, 0, 1.35, 0, { n: 28, grad: 0 }); o.glass.cyl(0.36, 0.42, 0.4, S.glassP, 0, 2.26, 0, { n: 18, b: 0.02 });
    k.tor(0.4, 0.07, M, 0, 2.64, 0, { rx: Math.PI / 2, n: 20 }).cyl(0.34, 0.27, 0.34, S.woodL, 0, 2.55, 0, { n: 14 }).sph(0.1, M, 0, 2.95, 0);
    k.tor(1.02, 0.05, M, 0, 1.35, 0, { rx: Math.PI / 2, n: 36 });
  },

  barracks(k, L, T, o) {
    k.base(2.8, BASE[Math.max(1, T)]); const R = RF.barracks[T];
    T > 1 ? k.masonry(2.0, 1.05, 1.7, WALLS[T], -0.15, 0.1, -0.35, { quoin: TRIM[T] }) : k.planks(2.0, 1.05, 1.7, S.wood, -0.15, 0.1, -0.35);
    for (const x of [-1.15, 0.85]) for (const z of [-1.2, 0.5]) k.box(0.22, 1.2, 0.22, S.woodD, x, 0.08, z);
    k.gable(2.6, 2.3, 1.05, R, -0.15, 1.14, -0.35, { tw: 0.36, ridge: TRIM[T] }); k.door(0.62, 0.82, -0.15, 0.12, 0.54, 0, TRIM[T]); k.window(0.3, 0.32, -0.8, 0.5, 0.56).window(0.3, 0.32, 0.5, 0.5, 0.56).window(0.34, 0.34, 0.9, 0.5, -0.35, Math.PI / 2);
    // 交叉双剑招牌
    k.push(-0.15, 1.72, 0.66, 0, -0.2); k.cyl(0.42, 0.42, 0.09, TRIM[Math.max(1, T)], 0, 0, 0, { rx: Math.PI / 2, n: 18 }).cyl(0.34, 0.34, 0.12, R, 0, 0, 0, { rx: Math.PI / 2, n: 18 });
    for (const s of [-1, 1]) k.push(0, 0, 0.14 + s * 0.02, 0, 0, s * 0.72).slab([[-0.07, -0.25], [-0.07, 0.62], [0, 0.78], [0.07, 0.62], [0.07, -0.25]], 0.03, S.steel, 0, 0, 0).box(0.3, 0.08, 0.09, S.brass, 0, -0.3, 0).cyl(0.04, 0.04, 0.22, S.woodD, 0, -0.52, 0, { n: 6 }).sph(0.06, S.brass, 0, -0.54, 0, { n: 7 }).pop(); k.pop();
    // 训练假人 + 武器架
    k.push(1.02, 0.1, 0.95, 0.5).cyl(0.05, 0.06, 0.95, S.woodD, 0, 0, 0, { n: 7 }).cyl(0.17, 0.14, 0.42, S.thatch, 0, 0.42, 0, { n: 10 }).box(0.75, 0.08, 0.08, S.wood, 0, 0.68, 0).sph(0.15, S.thatch, 0, 1.02, 0, { n: 9 }).cyl(0.16, 0.16, 0.04, S.red, 0, 0.62, 0.16, { rx: Math.PI / 2, n: 12 }).pop();
    k.push(-1.0, 0.1, 0.98).box(0.7, 0.07, 0.07, S.woodD, 0, 0.55, 0).box(0.07, 0.62, 0.07, S.woodD, -0.36, 0, 0).box(0.07, 0.62, 0.07, S.woodD, 0.36, 0, 0); for (let i = 0; i < 4; i++) k.push(-0.24 + i * 0.16, 0.08, 0.04, 0, -0.16).cyl(0.02, 0.02, 0.72, S.wood, 0, 0, 0, { n: 5 }).slab([[-0.06, 0], [0, 0.2], [0.06, 0]], 0.02, S.steel, 0, 0.72, 0, { bev: 0.004 }).pop(); k.pop();
    k.flag(1.35, R, 1.15, 0.1, -1.1, { l: 0.65, tail: 1 }); if (T > 0) k.torch(0.55, 0.1, 0.82, 0.55);
    if (T > 1) { k.masonry(0.5, 1.6, 0.5, S.stoneD, -1.0, 0.8, -0.9, { dens: 0.5 }); o.smoke.push([-1, 2.6, -0.9]); }
  },

  army_camp(k, L, T, o) {
    k.cyl(1.92, 1.98, 0.08, S.dirt, 0, -0.03, 0, { n: 28 }); k.cyl(1.4, 1.5, 0.06, S.sand, 0, 0.03, 0, { n: 24 });
    const E = [S.woodD, S.stone, S.slate, S.obsid][T]; for (let i = 0; i < 26; i++) { if (i % 13 > 10) continue; const a = i / 26 * TAU; T ? k.push(0, 0, 0, a).box(0.4, 0.2 + k.r() * 0.08, 0.24, E, 0, 0, 1.84, { b: 0.05, j: 0.25 }).pop() : k.push(0, 0, 0, a).cyl(0.06, 0.1, 0.45 + k.r() * 0.12, E, 0, 0, 1.84, { n: 6 }).pop(); }
    // 篝火
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.rock(0.13, S.stoneD, Math.cos(a) * 0.4, 0.12, Math.sin(a) * 0.4, { d: 0 }); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.beam([Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3], [Math.cos(a) * 0.03, 0.42, Math.sin(a) * 0.03], 0.055, S.bark, { round: 1 }); }
    k.cone(0.2, 0.55, S.flame, 0, 0.14, 0, { n: 8, sway: 1.1 }).cone(0.13, 0.36, S.ember, 0.1, 0.14, 0.08, { n: 7, sway: 0.9 }).cone(0.12, 0.34, S.ember, -0.1, 0.14, -0.04, { n: 7, sway: 0.9 }); o.fire = [0, 0.6, 0];
    const C = [S.cream, S.red, S.blue, S.violet][T];
    for (const [x, z, r] of [[-1.05, -1.0, 0.78], [1.05, -1.02, -0.78]]) {
      k.push(x, 0.04, z, r); k.slab([[-0.62, 0], [0, 0.98], [0.62, 0]], 1.0, C, 0, 0, 0, { bev: 0.03 }).slab([[-0.2, 0], [0, 0.6], [0.2, 0]], 1.09, S.black, 0, 0, 0.005, { bev: 0 });
      k.beam([-0.68, 0, 0.53], [0.1, 1.14, 0.53], 0.05, S.woodD, { round: 1 }).beam([0.68, 0, 0.53], [-0.1, 1.14, 0.53], 0.05, S.woodD, { round: 1 }); for (const s of [-1, 1]) k.beam([s * 0.64, 0.02, 0], [s * 0.95, 0, 0], 0.02, S.rope, { round: 1 }); k.pop();
    }
    for (const [x, z, r] of [[-0.85, 0.75, 0.8], [0.9, 0.7, -0.8]]) k.push(x, 0.15, z, r).cyl(0.13, 0.13, 0.95, S.bark, 0, 0, 0.0, { rz: Math.PI / 2, n: 9 }).pop();
    k.flag(1.7, C, 0, 0, -1.6, { l: 0.85, fh: 0.5, tail: 1 }); k.barrel(1.5, 0.03, 0.15); k.crate(-1.5, 0.03, 0.1, 0.8, 0.4); if (L > 5) for (const s of [-1, 1]) k.torch(s * 0.6, 0, 1.65, 0.8);
  },

  laboratory(k, L, T, o) {
    k.base(2.75, BASE[Math.max(1, T)]); const W = [S.stone, S.stoneL, S.slate, S.obsid][T];
    k.cyl(1.05, 1.16, 1.05, W, 0, 0.1, 0, { n: 16 }); for (let i = 0; i < 26; i++) k.push(0, 0.16 + Math.floor(k.r() * 4) * 0.24, 0, k.r() * TAU).box(0.3, 0.2, 0.12, W, 0, 0, 1.07, { b: 0.03, j: 0.26 }).pop();
    k.tor(1.09, 0.07, S.brass, 0, 1.15, 0, { rx: Math.PI / 2, n: 30 }); for (let i = 0; i < 6; i++) k.push(0, 0, 0, i / 6 * TAU + 0.52).window(0.26, 0.42, 0, 0.5, 1.12).pop(); k.door(0.5, 0.78, 0, 0.12, 1.12, Math.PI / 4 * 0, S.brass);
    // 铜穹顶 + 望远镜
    const D = T > 2 ? S.violet : T > 1 ? S.royalD : S.teal; const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([Math.cos(a) * 1.05, Math.sin(a) * 0.92]); } k.lathe(p, { ...D, r: 0.42, m: 0.35 }, 0, 1.16, 0, { n: 24 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = p.map(v => [Math.cos(a) * v[0] * 1.01, 1.16 + v[1] * 1.01, Math.sin(a) * v[0] * 1.01]); k.tube(q, 0.035, S.brass, { n: 6, seg: 8 }); }
    o.mover('scope', [0, 1.95, 0], 'scan', m => { m.cyl(0.26, 0.32, 0.2, S.brass, 0, 0, 0, { n: 14 }); m.push(0, 0.24, 0, 0, 0.95).cyl(0.17, 0.17, 0.6, S.brass, 0, -0.25, 0, { n: 14 }).cyl(0.23, 0.2, 0.6, S.royalD, 0, 0.35, 0, { n: 14 }).tor(0.23, 0.04, S.gold, 0, 0.95, 0, { rx: Math.PI / 2, n: 18 }).cyl(0.2, 0.2, 0.03, S.crystal, 0, 0.94, 0, { n: 14 }).pop(); });
    // 蒸馏瓶
    for (const [x, z, s] of [[1.12, 0.92, S.rune], [0.82, 1.18, S.elixir], [-1.1, 0.95, S.crystal]]) { k.cyl(0.17, 0.2, 0.18, S.woodD, x, 0.1, z, { n: 10 }).sph(0.15, s, x, 0.42, z, { n: 10 }); o.glass.sph(0.2, S.glass, x, 0.45, z, { n: 12 }).cyl(0.06, 0.07, 0.22, S.glass, x, 0.6, z, { n: 8 }); }
    k.tube([[1.12, 0.8, 0.92], [1.2, 1.3, 0.6], [1.0, 1.35, 0.2]], 0.045, S.copper); for (let i = 0; i < 3; i++) k.box(0.3, 0.07, 0.22, [S.red, S.blue, S.green][i], -1.08, 0.1 + i * 0.07, -0.95, { ry: i * 0.3, b: 0.01 });
  },

  spell_factory(k, L, T, o) {
    k.base(2.75, BASE[Math.max(1, T)]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; k.push(Math.cos(a) * 1.06, 0.08, Math.sin(a) * 1.06, -a + Math.PI / 2).box(0.34, 0.85 + (i % 2) * 0.24, 0.24, T > 1 ? S.obsid : S.stoneD, 0, 0, 0, { tx: 0.72, rx: -0.1 }).box(0.08, 0.36, 0.03, S.rune, 0, 0.3, 0.1, { b: 0.005 }).pop(); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; k.tube([[Math.cos(a) * 0.75, 0.05, Math.sin(a) * 0.75], [Math.cos(a) * 0.86, 0.35, Math.sin(a) * 0.86], [Math.cos(a) * 0.62, 0.62, Math.sin(a) * 0.62]], 0.08, S.ironD); }
    k.lathe([[0, 0.34], [0.42, 0.36], [0.78, 0.62], [0.86, 0.95], [0.76, 1.24], [0.84, 1.34], [0.76, 1.4], [0.68, 1.28], [0.66, 1.2]], T > 2 ? S.gold : S.iron, 0, 0, 0, { n: 22 }); k.cyl(0.7, 0.7, 0.05, S.elixir, 0, 1.2, 0, { n: 22 }); for (const s of [-1, 1]) k.tor(0.15, 0.035, S.brass, s * 0.92, 0.98, 0, { n: 12 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.cone(0.1, 0.34, i % 2 ? S.flame : S.ember, Math.cos(a) * 0.32, 0.06, Math.sin(a) * 0.32, { n: 6, sway: 0.7 }); }
    for (let i = 0; i < 6; i++) k.sph(0.07 + k.r() * 0.07, S.elixir, (k.r() - 0.5) * 0.9, 1.25, (k.r() - 0.5) * 0.9, { n: 8 }); o.bubble = [0, 1.35, 0];
    o.mover('book', [0, 2.05, 0], 'float', m => { m.box(0.62, 0.05, 0.44, S.violet, 0, 0, 0, { b: 0.01 }).box(0.28, 0.07, 0.4, S.cream, -0.15, 0.04, 0, { rz: 0.12, b: 0.01 }).box(0.28, 0.07, 0.4, S.cream, 0.15, 0.04, 0, { rz: -0.12, b: 0.01 }).crystal(0.1, 0.34, S.elixir, 0, 0.3, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; m.sph(0.06, S.rune, Math.cos(a) * 0.52, 0.2, Math.sin(a) * 0.52, { n: 8 }); } });
  },

  cannon(k, L, T, o) {
    k.cyl(1.2, 1.32, 0.2, BASE[Math.max(1, T)], 0, 0, 0, { n: 18 }); for (let i = 0; i < 12; i++) k.push(0, 0.08, 0, i / 12 * TAU).box(0.52, 0.22, 0.3, T > 1 ? S.slate : S.stone, 0, 0, 1.12, { b: 0.05, j: 0.24 }).pop(); k.cyl(0.8, 0.86, 0.1, S.woodD, 0, 0.2, 0, { n: 18 });
    if (T > 0) for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) k.sph(0.13, S.ironD, -0.85 + (j - i / 2) * 0.25, 0.42 + (2 - i) * 0.2, 0.86, { n: 9 });
    const B = [S.ironD, S.iron, S.steel, S.gold][T], sc = 0.92 + L * 0.03;
    o.mover('turret', [0, 0.3, 0], 'turret', m => {
      m.push(0, 0, 0, 0, 0, 0, sc); for (const s of [-1, 1]) { m.slab([[-0.62, 0], [-0.55, 0.3], [-0.1, 0.64], [0.28, 0.6], [0.62, 0.12], [0.62, 0]], 0.13, T > 1 ? S.iron : S.wood, s * 0.38, 0, 0, { ry: -Math.PI / 2 }); m.cyl(0.27, 0.27, 0.11, S.woodD, s * 0.5, 0.26, 0.3, { rz: Math.PI / 2, n: 14 }).cyl(0.08, 0.08, 0.16, S.brass, s * 0.5, 0.26, 0.3, { rz: Math.PI / 2, n: 8 }); }
      m.push(0, 0.62, -0.05, 0, Math.PI / 2 - 0.18); m.lathe([[0, -0.68], [0.12, -0.68], [0.13, -0.56], [0.34, -0.5], [0.38, -0.2], [0.33, 0.2], [0.29, 0.72], [0.38, 0.78], [0.39, 0.96], [0.31, 1.0], [0.2, 1.0], [0.18, 0.8]], B, 0, 0, 0, { n: 18, grad: 0 }).cyl(0.2, 0.2, 0.03, S.black, 0, 0.9, 0, { n: 14 });
      for (const y of [-0.32, 0.1, 0.5]) m.tor(0.36 - (y + 0.3) * 0.06, 0.045, T > 2 ? S.violet : S.brass, 0, y, 0, { rx: Math.PI / 2, n: 20 }); m.pop();
      if (L >= 7) m.crystal(0.12, 0.4, S.ember, 0, 0.9, -0.45); m.pop();
    });
    o.muzzle = [1.15, 0.95];
  },

  archer_tower(k, L, T, o) {
    const W = WALLS[T], H = 2.0 + L * 0.09; k.base(2.3, BASE[Math.max(1, T)]);
    if (T === 0) {
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.beam([x * 0.85, 0.05, z * 0.85], [x * 0.62, H, z * 0.62], 0.2, S.woodD); for (const r of [0, 1, 2, 3]) k.push(0, 0, 0, r * Math.PI / 2).beam([-0.8, 0.25, 0.8], [0.66, H - 0.4, 0.66], 0.1, S.wood).beam([0.8, 0.25, 0.8], [-0.66, H - 0.4, 0.66], 0.1, S.wood).box(1.55, 0.14, 0.12, S.wood, 0, H * 0.5, 0.75).pop();
      k.push(1.0, 0.1, 0).beam([0, 0, -0.18], [-0.24, H, -0.18], 0.06, S.woodL).beam([0, 0, 0.18], [-0.24, H, 0.18], 0.06, S.woodL); for (let i = 1; i < 9; i++) k.box(0.06, 0.05, 0.4, S.woodL, -0.24 * i / 9, H * i / 9, 0); k.pop();
    } else {
      k.masonry(1.6, H, 1.6, W, 0, 0.1, 0, { t: 0.84, quoin: TRIM[Math.max(1, T)] === S.wood ? S.stone : TRIM[T] }); k.window(0.22, 0.46, 0, H * 0.5, 0.75).window(0.22, 0.46, 0.75, H * 0.5, 0, Math.PI / 2); k.door(0.46, 0.72, 0, 0.1, 0.8, 0, S.woodD);
      for (const r of [0, Math.PI / 2]) k.push(0, 0, 0, r).banner(0.42, 0.72, [0, S.red, S.blue, S.violet][T], 0, H + 0.02, 0.86).pop();
      for (const r of [0, 1, 2, 3]) k.push(0, H, 0, r * Math.PI / 2).beam([-0.55, -0.35, 0.68], [-0.55, 0.1, 0.98], 0.12, S.woodD).beam([0.55, -0.35, 0.68], [0.55, 0.1, 0.98], 0.12, S.woodD).pop();
    }
    k.box(2.05, 0.16, 2.05, S.woodD, 0, H + 0.08, 0, { b: 0.04 }); for (let i = 0; i < 7; i++) k.box(0.27, 0.06, 2.0, S.wood, -0.86 + i * 0.287, H + 0.22, 0, { b: 0.015, j: 0.24 });
    T ? k.crenel(1.86, 1.86, W, 0, H + 0.24, 0, { h: 0.36, c: 0.32 }) : (() => { for (const r of [0, 1, 2, 3]) k.push(0, H + 0.24, 0, r * Math.PI / 2).planks(1.9, 0.36, 0.08, S.wood, 0, 0, 0.93, { rag: 0.25 }).pop(); })();
    if (L >= 5) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.24, 0.24, x > 0 && z > 0 ? 0.42 : 0.6, WALLS[T], x * 0.84, H + 0.22, z * 0.84, { n: 10 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1]]) k.spire(0.3, 0.55, RF.tower[T], x * 0.84, H + 0.78, z * 0.84, { rows: 3, tw: 0.2 }); k.flag(1.5, RF.tower[T], -0.84, H + 1.2, -0.84, { l: 0.65, tail: 1 }); } else k.flag(1.15, S.red, -0.8, H + 0.25, -0.8, { l: 0.5, fh: 0.3 });
    o.figure = { type: 'archer', at: [0, H + 0.26, 0], s: 1 }; o.muzzle = [0.3, H + 1.0];
  },

  mortar(k, L, T, o) {
    k.cyl(1.28, 1.36, 0.16, BASE[Math.max(1, T)], 0, -0.02, 0, { n: 20 }); for (let i = 0; i < 16; i++) k.push(0, 0.08, 0, i / 16 * TAU).box(0.46, 0.32 + (i % 2) * 0.09, 0.32, WALLS[Math.max(0, T)], 0, 0, 1.16, { b: 0.05, j: 0.26 }).pop(); k.cyl(0.95, 0.95, 0.06, S.dirtD, 0, 0.13, 0, { n: 18 });
    const B = [S.copper, S.iron, S.steel, S.gold][T];
    o.mover('turret', [0, 0.2, 0], 'turret', m => {
      for (const s of [-1, 1]) m.slab([[-0.55, 0], [-0.2, 0.72], [0.18, 0.72], [0.5, 0]], 0.16, T > 1 ? S.ironD : S.woodD, s * 0.56, 0, 0, { ry: -Math.PI / 2 }).cyl(0.13, 0.13, 0.2, S.brass, s * 0.56, 0.6, 0, { rz: -s * Math.PI / 2, n: 10 }); m.box(0.95, 0.12, 0.7, S.woodD, 0, 0, 0);
      m.push(0, 0.5, 0, 0, 0.42); m.lathe([[0, -0.4], [0.36, -0.34], [0.48, 0], [0.46, 0.6], [0.56, 0.66], [0.57, 0.86], [0.48, 0.9], [0.36, 0.88], [0.34, 0.6]], B, 0, 0, 0, { n: 20, grad: 0.1 }).cyl(0.36, 0.36, 0.03, S.black, 0, 0.72, 0, { n: 18 }).tor(0.49, 0.05, T > 2 ? S.violet : S.brass, 0, 0.12, 0, { rx: Math.PI / 2, n: 24 }).tor(0.48, 0.05, T > 2 ? S.violet : S.brass, 0, 0.45, 0, { rx: Math.PI / 2, n: 24 }).pop();
    });
    for (const [x, z] of [[-0.9, 0.62], [-0.7, 0.86], [-0.8, 0.74]]) k.sph(0.17, S.ironD, x, x === -0.8 ? 0.5 : 0.28, z, { n: 10 }); k.barrel(0.86, 0.15, 0.66, 0.85, S.red); o.muzzle = [0.4, 1.5];
  },

  wizard_tower(k, L, T, o) {
    const W = [S.stone, S.stoneL, S.slate, S.obsid][Math.min(3, Math.floor((L - 1) / 2) + 1)], H = 2.35; k.cyl(1.15, 1.3, 0.2, BASE[2], 0, 0, 0, { n: 16 });
    // 扭转塔身
    for (let i = 0; i < 9; i++) { const t = i / 9; k.cyl(0.62 + Math.pow(1 - t, 2) * 0.34 - 0.02, 0.62 + Math.pow(1 - t, 2) * 0.38, H / 9 + 0.02, W, Math.sin(t * 2.6) * 0.07, 0.18 + t * H, Math.cos(t * 3) * 0.06, { n: 8, ry: t * 1.1, j: 0.16, b: 0.03 }); }
    for (let i = 0; i < 4; i++) { const pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8, a = i / 4 * TAU + t * 2.2, r = 0.66 + Math.pow(1 - t, 2) * 0.4; pts.push([Math.cos(a) * r, 0.15 + t * H, Math.sin(a) * r]); } k.tube(pts, 0.05, L > 2 ? S.gold : S.brass, { n: 6 }); }
    k.window(0.24, 0.44, 0, 1.2, 0.72).push(0, 0, 0, Math.PI / 2).window(0.24, 0.44, 0, 1.55, 0.68).pop(); k.door(0.46, 0.72, 0, 0.16, 0.95, 0, S.brass);
    k.cyl(1.0, 0.62, 0.36, W, 0, H + 0.14, 0, { n: 12 }).tor(0.98, 0.06, S.gold, 0, H + 0.48, 0, { rx: Math.PI / 2, n: 28 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; k.push(Math.cos(a) * 0.88, H + 0.48, Math.sin(a) * 0.88, -a - Math.PI / 2).tube([[0, 0, 0], [0, 0.42, -0.14], [0, 0.85, 0.12], [0, 1.05, 0.34]], 0.07, W, { n: 6 }).sph(0.07, S.elixir, 0, 1.08, 0.36, { n: 7 }).pop(); }
    o.mover('orb', [0, H + 1.12, 0], 'float', m => { m.crystal(0.3, 0.86, S.elixir, 0, -0.35, 0).crystal(0.3, 0.3, S.elixir, 0, -0.32, 0, { rx: Math.PI }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; m.crystal(0.07, 0.28, S.crystal, Math.cos(a) * 0.58, -0.1, Math.sin(a) * 0.58); } });
    if (L > 3) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.9; k.crystal(0.13, 0.62, S.elixir, Math.cos(a) * 1.12, 0.1, Math.sin(a) * 1.12, { rx: 0.2 }); } o.muzzle = [0, H + 1.2];
  },

  air_defense(k, L, T, o) {
    const t = Math.min(3, Math.floor((L - 1) / 2) + 1); k.base(2.5, BASE[t]); k.cyl(0.78, 0.92, 0.42, WALLS[t], 0, 0.1, 0, { n: 14 }).tor(0.8, 0.06, S.brass, 0, 0.52, 0, { rx: Math.PI / 2, n: 24 });
    for (let i = 0; i < 4; i++) k.push(0, 0, 0, i * Math.PI / 2 + 0.785).box(0.26, 0.5, 0.75, S.woodD, 0, 0.08, 0.92, { tz: 0.5 }).pop();
    o.mover('turret', [0, 0.55, 0], 'turret', m => {
      m.cyl(0.52, 0.6, 0.16, S.ironD, 0, 0, 0, { n: 16 }); for (const s of [-1, 1]) m.box(0.14, 0.72, 0.4, S.iron, s * 0.62, 0.08, 0, { tz: 0.6 }); m.push(0, 0.66, 0, 0, 0.62); m.box(1.1, 0.85, 0.72, L > 3 ? S.royalD : S.wood, 0, -0.35, 0).box(1.18, 0.1, 0.8, S.brass, 0, 0.42, 0).box(1.18, 0.1, 0.8, S.brass, 0, -0.3, 0);
      for (const x of [-0.33, 0, 0.33]) for (const z of [-0.18, 0.18]) m.cyl(0.13, 0.13, 0.5, S.cream, x, 0.32, z, { n: 10 }).cone(0.14, 0.3, S.red, x, 0.8, z, { n: 10 }).tor(0.135, 0.025, S.red, x, 0.62, z, { rx: Math.PI / 2, n: 12 }); m.pop();
    });
    k.crate(-0.98, 0.1, 0.95, 0.8, 0.2); k.push(0.98, 0.1, 0.98).cyl(0.1, 0.1, 0.5, S.cream, 0, 0, 0, { n: 9 }).cone(0.11, 0.24, S.red, 0, 0.5, 0, { n: 9 }).pop(); o.muzzle = [0.6, 1.7];
  },

  frost_tower(k, L, T, o) {
    const t = Math.min(3, Math.floor((L - 1) / 2) + 1); k.cyl(1.18, 1.3, 0.2, BASE[t], 0, 0, 0, { n: 6 }); k.cyl(0.88, 1.06, 0.3, S.slate, 0, 0.18, 0, { n: 6 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.crystal(0.17 + k.r() * 0.05, 0.75 + k.r() * 0.45, S.ice, Math.cos(a) * 0.92, 0.12, Math.sin(a) * 0.92, { ry: -a + Math.PI / 2, rx: 0.32 }); }
    k.cyl(0.34, 0.56, 1.25, WALLS[t], 0, 0.45, 0, { n: 6 }).cyl(0.62, 0.34, 0.24, S.steel, 0, 1.68, 0, { n: 6 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; k.tube([[Math.cos(a) * 0.5, 1.8, Math.sin(a) * 0.5], [Math.cos(a) * 0.74, 2.2, Math.sin(a) * 0.74], [Math.cos(a) * 0.5, 2.75, Math.sin(a) * 0.5]], 0.07, L > 3 ? S.gold : S.steel, { n: 6 }); }
    o.mover('orb', [0, 2.42, 0], 'float', m => { m.sph(0.3, S.crystal, 0, 0, 0, { n: 14 }); for (let i = 0; i < 6; i++) m.push(0, 0, 0, i / 6 * TAU, 0, 1.57).crystal(0.09, 0.55, S.ice, 0, 0.15, 0).pop(); m.crystal(0.1, 0.6, S.ice, 0, 0.15, 0).crystal(0.1, 0.55, S.ice, 0, -0.15, 0, { rx: Math.PI }); });
    k.cyl(1.32, 1.4, 0.04, { ...S.white, r: 0.5 }, 0, -0.01, 0, { n: 14 }); o.muzzle = [0, 2.4];
  },

  hero_altar(k, L, T, o) {
    const t = Math.min(3, 1 + Math.floor(L / 7)); k.cyl(1.36, 1.44, 0.18, S.stone, 0, 0, 0, { n: 8 }).cyl(1.05, 1.15, 0.18, S.stoneL, 0, 0.17, 0, { n: 8 }).cyl(0.72, 0.8, 0.16, WALLS[t], 0, 0.34, 0, { n: 8 }).tor(0.62, 0.045, S.gold, 0, 0.5, 0, { rx: Math.PI / 2, n: 28 }).cyl(0.5, 0.5, 0.03, S.ember, 0, 0.49, 0, { n: 20 });
    for (const a of [0.785, 2.356, 3.927, 5.498]) { const x = Math.cos(a) * 1.12, z = Math.sin(a) * 1.12, back = a > 3; k.cyl(0.13, 0.16, back ? 1.75 : 0.55, S.stoneL, x, 0.15, z, { n: 10 }).box(0.4, 0.14, 0.4, S.gold, x, back ? 1.88 : 0.68, z); back ? 0 : k.cone(0.13, 0.36, S.flame, x, 0.84, z, { n: 7, sway: 0.7 }).cyl(0.19, 0.1, 0.1, S.brass, x, 0.8, z, { n: 10 }); }
    k.push(0, 1.98, -0.79).box(2.1, 0.2, 0.36, WALLS[t], 0, 0, 0).slab([[-1.1, 0], [0, 0.5], [1.1, 0]], 0.28, S.royal, 0, 0.2, 0).cyl(0.2, 0.2, 0.34, S.gold, 0, 0.36, 0, { rx: Math.PI / 2, n: 14 }).pop(); for (const x of [-0.42, 0.42]) k.banner(0.42, 1.0, S.red, x, 1.96, -0.68);
    o.figure = { type: 'hero', at: [0, 0.52, 0.05], s: 1 };
  },

  builder_hut(k, L, T, o) {
    k.cyl(0.92, 0.98, 0.1, S.dirt, 0, -0.03, 0, { n: 14 }); k.masonry(1.2, 0.28, 1.2, S.stone, 0, 0.04, 0, { dens: 0.6 }).planks(1.1, 0.62, 1.1, S.woodL, 0, 0.3, 0); k.hip(1.66, 1.66, 0.95, S.teal, 0, 0.9, 0, { top: 0.1, tw: 0.27, ridge: S.woodD }); k.door(0.4, 0.62, -0.14, 0.12, 0.6); k.window(0.26, 0.26, 0.6, 0.5, 0, Math.PI / 2);
    k.push(0.36, 0.62, 0.72).box(0.42, 0.28, 0.05, S.wood, 0, 0, 0).push(0, 0.14, 0.05, 0, 0, 0.7).cyl(0.02, 0.02, 0.24, S.woodL, 0, -0.12, 0, { n: 6 }).box(0.17, 0.09, 0.08, S.steel, 0, 0.09, 0, { b: 0.01 }).pop().pop(); k.box(0.22, 0.6, 0.22, S.stoneD, -0.4, 1.0, -0.3); o.smoke.push([-0.4, 1.72, -0.3]); k.crate(0.75, 0.02, 0.55, 0.62, 0.4); for (let i = 0; i < 4; i++) k.cyl(0.07, 0.07, 0.7, S.bark, -0.78, 0.04 + (i > 2 ? 0.13 : 0), -0.25 + (i % 3) * 0.15 + (i > 2 ? 0.07 : 0), { rx: Math.PI / 2, n: 7 });
  },
};
// 城墙：墩柱 + 朝 +x / +z 的连接段，实例化绘制
const WallModel = {
  post(k, L) {
    const s = [S.woodD, S.stoneD, S.stone, S.stoneL, S.slate, S.slateD, S.royalD, S.obsid][L - 1], t = [S.wood, S.stoneD, S.stoneL, S.steel, S.gold, S.crystal, S.elixir, S.gold][L - 1];
    if (L === 1) { k.cyl(0.2, 0.24, 0.85, s, 0, 0, 0, { n: 8 }).cone(0.2, 0.28, S.woodL, 0, 0.84, 0, { n: 8 }).tor(0.22, 0.03, S.rope, 0, 0.6, 0, { rx: Math.PI / 2, n: 10 }); return; }
    k.box(0.72, 0.2, 0.72, tint(s, 0.8), 0, 0, 0, { b: 0.05 }).box(0.6, 0.72, 0.6, s, 0, 0.15, 0, { b: 0.07, t: 0.92 });
    for (let i = 0; i < 5; i++) k.push(0, 0.25 + (i % 3) * 0.19, 0, i * Math.PI / 2 + (i > 3 ? 0 : 0)).box(0.22, 0.14, 0.06, s, (k.r() - 0.5) * 0.24, 0, 0.29, { b: 0.02, j: 0.3 }).pop();
    k.box(0.72, 0.15, 0.72, tint(s, 1.14), 0, 0.83, 0, { b: 0.05 });
    if (L >= 6) k.crystal(0.15, 0.42, t, 0, 0.96, 0); else if (L >= 4) k.cone(0.24, 0.3, t, 0, 0.97, 0, { n: 4, ry: 0.785 }); else k.box(0.42, 0.14, 0.42, s, 0, 0.96, 0, { t: 0.7 });
  },
  link(k, L) { // 从原点指向 +x，长度 1
    const s = [S.wood, S.stoneD, S.stone, S.stoneL, S.slate, S.slateD, S.royalD, S.obsid][L - 1], t = [S.woodL, S.stoneD, S.stoneL, S.steel, S.gold, S.crystal, S.elixir, S.gold][L - 1];
    if (L === 1) { for (let i = 0; i < 4; i++) k.cyl(0.1, 0.12, 0.62 + k.r() * 0.14, s, 0.2 + i * 0.2, 0, 0, { n: 7, j: 0.3 }).cone(0.1, 0.15, S.woodL, 0.2 + i * 0.2, 0.66, 0, { n: 7 }); k.box(1, 0.08, 0.08, S.woodD, 0.5, 0.38, 0.13); return; }
    k.box(0.62, 0.66, 0.4, s, 0.5, 0, 0, { b: 0.04 }); for (let r = 0; r < 3; r++) for (const z of [-1, 1]) for (let i = 0; i < 2; i++) k.box(0.27, 0.18, 0.08, s, 0.36 + i * 0.28 + (r % 2) * 0.05 - 0.02, 0.04 + r * 0.21, z * 0.19, { b: 0.025, j: 0.28 });
    k.box(0.6, 0.1, 0.5, tint(s, 1.12), 0.5, 0.64, 0, { b: 0.03 }); if (L > 3) for (const z of [-1, 1]) k.box(0.13, 0.36, 0.05, t, 0.5, 0.2, z * 0.23, { b: 0.02 });
  },
};
// 障碍物与自然物
const NM = {
  tree1(k) { k.tube([[0, 0, 0], [0.06, 0.6, 0], [-0.03, 1.2, 0.04]], 0.17, S.bark, { n: 7 }); for (let i = 0; i < 4; i++) { const a = i * 1.6; k.beam([Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], [0, 0.3, 0], 0.08, S.bark, { round: 1 }); } for (const [x, y, z, r] of [[0, 1.75, 0, 0.72], [0.52, 1.5, 0.22, 0.5], [-0.5, 1.45, 0.2, 0.52], [0.05, 1.4, -0.5, 0.5], [0.1, 1.42, 0.52, 0.48], [-0.12, 2.28, -0.05, 0.48]]) k.rock(r, S.leafD, x, y, z, { d: 2, soft: 1.6, top: S.leafL, grad: 0.5, sway: (a, b) => 0.5 + b * 0.4, j: 0.2 }); for (let i = 0; i < 7; i++) { const a = k.r() * TAU; k.sph(0.075, S.red, Math.cos(a) * 0.68, 1.35 + k.r() * 0.7, Math.sin(a) * 0.68, { n: 7, sway: 0.5 }); } },
  tree2(k) { k.cyl(0.1, 0.17, 0.8, S.bark, 0, 0, 0, { n: 7 }); for (let i = 0; i < 5; i++) { const r = 0.88 - i * 0.16, y = 0.45 + i * 0.42, n = 9; k.cone(r * 0.82, 0.72, tint(S.pine, 0.75 + i * 0.05), 0, y, 0, { n: 9, sway: i * 0.12 }); for (let j = 0; j < n; j++) k.push(0, y + 0.02, 0, j / n * TAU + i).cone(0.2 * r + 0.06, 0.5 * r + 0.12, S.pine, 0, 0.02, r * 0.62, { rx: 2.05, n: 5, s: [1.25, 1, 0.55], top: S.leaf, sway: i * 0.12, j: 0.24 }).pop(); } k.cone(0.12, 0.35, S.leaf, 0, 2.62, 0, { n: 6, sway: 0.7 }); },
  bush(k) { for (const [x, y, z, r] of [[0, 0.24, 0, 0.34], [0.26, 0.17, 0.12, 0.24], [-0.25, 0.18, 0.08, 0.25], [0.03, 0.17, -0.25, 0.24]]) k.rock(r, S.leafD, x, y, z, { d: 2, soft: 1.6, top: S.leafL, grad: 0.5, sway: 0.3 }); for (let i = 0; i < 6; i++) { const a = k.r() * TAU; k.sph(0.05, i % 2 ? S.pink : S.cream, Math.cos(a) * 0.3, 0.3 + k.r() * 0.14, Math.sin(a) * 0.3, { n: 6, sway: 0.3 }); } },
  rock(k) { k.rock(0.6, S.stoneD, 0, 0.26, 0, { s: [1.1, 0.95, 0.9], top: S.stone }).rock(0.38, S.stoneD, 0.52, 0.14, 0.34, { top: S.stone }).rock(0.3, S.stoneD, -0.5, 0.1, 0.36, { top: S.stone }).rock(0.2, S.leaf, 0.05, 0.72, 0.05, { s: [2, 0.4, 1.7] }); },
  gembox(k) { k.box(1.0, 0.5, 0.7, S.wood, 0, 0, 0).push(0, 0.5, -0.33, 0, -0.75).box(1.0, 0.24, 0.7, S.wood, 0, 0, 0.35).box(1.04, 0.26, 0.1, S.gold, 0, 0, 0.35).pop(); for (const x of [-0.42, 0, 0.42]) k.box(0.12, 0.53, 0.74, S.gold, x, 0, 0); for (let i = 0; i < 8; i++) k.crystal(0.11, 0.42, [S.rune, S.crystal, S.elixir][i % 3], -0.35 + k.r() * 0.7, 0.38, -0.15 + k.r() * 0.35, { rx: (k.r() - 0.5) * 0.9 }); },
  rubble(k) { k.cyl(1, 1.1, 0.05, S.dirtD, 0, -0.02, 0, { n: 12, grad: 0 }); for (let i = 0; i < 12; i++) { const a = k.r() * TAU, r = k.r() * 0.8; k.rock(0.1 + k.r() * 0.16, i % 3 ? S.stoneD : S.stone, Math.cos(a) * r, 0.08, Math.sin(a) * r, { d: 0 }); } for (let i = 0; i < 6; i++) { const a = k.r() * TAU, r = k.r() * 0.6; k.push(Math.cos(a) * r, 0.06, Math.sin(a) * r, a * 2, 1.1 + k.r() * 0.5).box(0.12, 0.6 + k.r() * 0.4, 0.1, S.bark, 0, 0, 0).pop(); } },
  scaffold(k) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.035, 0.035, 1.5, S.woodL, x, 0, z, { n: 6 }); for (const r of [0, 1, 2, 3]) k.push(0, 0, 0, r * Math.PI / 2).box(2.1, 0.05, 0.05, S.woodL, 0, 0.7, 1).box(2.1, 0.05, 0.05, S.woodL, 0, 1.35, 1).beam([-1, 0.05, 1.02], [1, 0.7, 1.02], 0.035, S.wood).box(1.9, 0.04, 0.24, S.wood, 0, 0.75, 0.94).pop(); },
  coin(k) { k.cyl(0.36, 0.36, 0.1, S.gold, 0, 0, -0.05, { rx: Math.PI / 2, n: 24 }).tor(0.31, 0.045, S.gold, 0, 0, 0.05, { n: 24 }).tor(0.31, 0.045, S.gold, 0, 0, -0.05, { n: 24 }).slab([[0, 0.2], [0.16, 0], [0, -0.2], [-0.16, 0]], 0.17, S.brass, 0, 0, 0, { bev: 0.01 }); },
  drop(k) { k.lathe([[0, -0.32], [0.18, -0.28], [0.29, -0.12], [0.27, 0.06], [0.14, 0.26], [0.05, 0.42], [0, 0.5]], { ...S.elixir, e: 0.45 }, 0, 0, 0, { n: 20, grad: 0.5 }).sph(0.06, S.white, 0.1, 0.05, 0.21, { n: 8 }); },
  gem(k) { k.cyl(0.24, 0.36, 0.16, { ...S.rune, c: new THREE.Color(0x3fdc6a), e: 0.4 }, 0, 0.02, 0, { n: 6, b: 0.001 }).cyl(0.36, 0.001, 0.42, { ...S.rune, c: new THREE.Color(0x24b455), e: 0.35 }, 0, -0.4, 0, { n: 6, b: 0.001 }); },
  trophy(k) { k.box(0.4, 0.12, 0.4, S.woodD, 0, -0.42, 0).cyl(0.06, 0.14, 0.2, S.gold, 0, -0.3, 0, { n: 12 }).lathe([[0, 0], [0.12, 0], [0.26, 0.14], [0.31, 0.46], [0.27, 0.46], [0.1, 0.16]], S.gold, 0, -0.12, 0, { n: 20 }); for (const s of [-1, 1]) k.tor(0.13, 0.035, S.gold, s * 0.31, 0.16, 0, { n: 14 }); k.slab(starPts(0.13, 0.06), 0.05, S.cream, 0, 0.12, 0.29); },
  star(k) { k.slab(starPts(0.42, 0.2), 0.16, S.gold, 0, 0, 0, { bev: 0.05 }); },
  hammer(k) { k.push(0, 0, 0, 0, 0, -0.6).cyl(0.05, 0.06, 0.8, S.wood, 0, -0.45, 0, { n: 8 }).box(0.52, 0.26, 0.26, S.steel, 0, 0.28, 0).box(0.1, 0.3, 0.3, S.brass, 0, 0.26, 0).pop(); },
  moon(k) { k.sph(0.42, S.blood, 0, 0, 0, { n: 24 }); for (let i = 0; i < 5; i++) { const a = i * 1.3; k.sph(0.09, tint(S.blood, 0.6), Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.31, { n: 8, s: [1, 1, 0.4] }); } },
  shield(k) { k.slab([[0, -0.5], [0.34, -0.2], [0.38, 0.36], [0, 0.46], [-0.38, 0.36], [-0.34, -0.2]], 0.1, S.steel, 0, 0, 0, { bev: 0.03 }).slab([[0, -0.38], [0.25, -0.14], [0.28, 0.28], [0, 0.35], [-0.28, 0.28], [-0.25, -0.14]], 0.17, S.royal, 0, 0, 0, { bev: 0.01 }).slab(starPts(0.17, 0.075), 0.24, S.gold, 0, 0, 0, { bev: 0.01 }); },
  scroll(k) { k.box(0.56, 0.72, 0.04, S.cream, 0, -0.36, 0, { b: 0.01 }).cyl(0.07, 0.07, 0.68, S.sand, -0.34, 0.36, 0, { rz: -Math.PI / 2, n: 10 }).cyl(0.07, 0.07, 0.68, S.sand, -0.34, -0.38, 0, { rz: -Math.PI / 2, n: 10 }).cyl(0.11, 0.11, 0.05, S.red, 0.12, -0.2, 0.01, { rx: Math.PI / 2, n: 12 }); for (let i = 0; i < 3; i++) k.box(0.36, 0.035, 0.03, S.woodD, -0.02, 0.16 - i * 0.12, 0.02, { b: 0.004 }); },
  airship(k) {
    // 飞空艇：木船身 + 条纹气囊 + 螺旋桨
    const hull = []; for (let i = 0; i <= 12; i++) { const t = i / 12, r = 0.62 * Math.pow(Math.sin(Math.PI * clamp(t * 0.94 + 0.04, 0, 1)), 0.55); hull.push([r, t * 4.4]); }
    k.push(0, 0, -2.2, 0, Math.PI / 2).raw(fromThree(new THREE.LatheGeometry(hull.map(p => new THREE.Vector2(Math.max(0.001, p[0]), p[1])), 16)), S.wood, 0, 0, 0, { s: [1, 1, 0.85], grad: 0 }); for (const y of [0.7, 1.5, 2.3, 3.1, 3.8]) k.tor(0.63 * Math.pow(Math.sin(Math.PI * clamp(y / 4.4 * 0.94 + 0.04, 0, 1)), 0.55) + 0.01, 0.05, S.woodD, 0, y, 0, { rx: Math.PI / 2, n: 20, s: [1, 0.85, 1] }); k.pop();
    k.box(1.0, 0.08, 3.4, S.woodL, 0, 0.32, 0); for (const s of [-1, 1]) { k.box(0.07, 0.07, 3.3, S.brass, s * 0.56, 0.68, 0); for (let i = 0; i < 8; i++) k.box(0.05, 0.36, 0.05, S.woodD, s * 0.56, 0.36, -1.5 + i * 0.43); k.push(s * 0.7, 0.1, -1.4, s * 0.3).cyl(0.16, 0.16, 0.5, S.iron, 0, 0, -0.2, { rx: Math.PI / 2, n: 10 }).pop(); }
    k.box(0.7, 0.5, 0.7, S.cream, 0, 0.36, -1.1).hip(0.95, 0.95, 0.4, S.royal, 0, 0.86, -1.1).window(0.3, 0.26, 0, 0.5, -0.74);
    const env = []; for (let i = 0; i <= 14; i++) { const t = i / 14; env.push([Math.max(0.001, 1.25 * Math.pow(Math.sin(Math.PI * t), 0.62)), t * 6 - 3]); }
    for (let i = 0; i < 12; i++) { const g = new THREE.LatheGeometry(env.map(p => new THREE.Vector2(...p)), 3, i / 12 * TAU, TAU / 12); k.raw(fromThree(g), i % 2 ? S.cream : S.red, 0, 2.9, 0, { rx: Math.PI / 2, j: 0, grad: 0 }); }
    for (const z of [-1.6, 0, 1.6]) k.tor(1.25 * Math.pow(Math.sin(Math.PI * (z + 3) / 6), 0.62) + 0.02, 0.05, S.brass, 0, 2.9, z, { n: 30 }); for (const z of [-1.3, 0, 1.3]) for (const s of [-1, 1]) k.beam([s * 0.52, 0.68, z], [s * 0.95, 2.2, z], 0.025, S.rope, { round: 1 });
    for (const a of [0, 1, 2, 3]) k.push(0, 2.9, -2.8, 0, 0, a * Math.PI / 2).slab([[0.2, 0.5], [1.15, -0.5], [1.15, -0.95], [0.2, -0.35]].map(p => [p[1], p[0]]), 0.05, S.royal, 0, 0, 0, { ry: Math.PI / 2 }).pop(); k.torch(0.45, 0.36, 1.55, 0.4);
  },
  prop(k) { k.sph(0.1, S.brass, 0, 0, 0, { n: 8 }); for (let i = 0; i < 4; i++) k.push(0, 0, 0, 0, 0, i * Math.PI / 2).box(0.2, 0.75, 0.04, S.woodL, 0, 0.08, 0, { ry: 0.5 }).pop(); },
  pebble(k) { k.rock(0.16, S.stoneD, 0, 0.04, 0, { s: [1, 0.7, 1], top: S.stone }); },
  flower(k) { k.cyl(0.012, 0.015, 0.2, S.leafD, 0, 0, 0, { n: 4, sway: 0.4 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.sph(0.045, S.white, Math.cos(a) * 0.05, 0.21, Math.sin(a) * 0.05, { n: 5, s: [1, 0.5, 1], sway: 0.4, j: 0 }); } k.sph(0.03, S.gold, 0, 0.225, 0, { n: 5, sway: 0.4 }); },
  crag(k) { k.rock(1, S.stoneD, 0, 0, 0, { d: 2, s: [1, 1.7, 1], top: S.stone, j: 0.05 }); },
};
function starPts(R, r) { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; }

const Models = {
  cache: new Map(),
  building(type, level) {
    const key = type + level; if (this.cache.has(key)) return this.cache.get(key);
    const k = new Kit(level * 13 + type.length * 7), glass = new Kit(3), movers = [];
    const o = { glass, smoke: [], mover: (name, at, kind, fn) => { const m = new Kit(level + 5); fn(m); movers.push({ name, at, kind, geo: m.geometry() }); } };
    BM[type](k, level, tierOf(level), o);
    const geo = k.geometry(); let h = geo.boundingBox.max.y; for (const m of movers) h = Math.max(h, m.at[1] + m.geo.boundingBox.max.y);
    const r = { geo, glass: glass.P.length ? glass.geometry() : null, movers, h, smoke: o.smoke, fire: o.fire, bubble: o.bubble, figure: o.figure, muzzle: o.muzzle || [0, 1] };
    this.cache.set(key, r); return r;
  },
  nature(name, seed = 1) { const key = 'n:' + name + seed; if (!this.cache.has(key)) { const k = new Kit(seed * 31); NM[name](k); this.cache.set(key, k.geometry()); } return this.cache.get(key); },
  wall(part, level) { const key = 'w:' + part + level; if (!this.cache.has(key)) { const k = new Kit(level); WallModel[part](k, level); this.cache.set(key, k.geometry()); } return this.cache.get(key); },
};
