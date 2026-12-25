// ============ 建模底座：统一材质 + 程序化建模工具 ============
// 所有模型都由代码“捏”出来：几何体带顶点色与材质参数，合并成一个网格，一次绘制。
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const GFX = {
  u: {
    uTime: { value: 0 }, uNight: { value: 0 }, uGlow: { value: 1 },
    uRim: { value: new THREE.Color(0xbfd9ff) }, uRimAmt: { value: 0.3 },
  },
  mats: {},
};

GFX.noiseGLSL = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn2(p);p=p*2.03+17.1;a*=.5;}return s;}
`;

// 角色的骨骼动画写在顶点着色器里：每个顶点知道自己绕哪个关节转，几百个兵也只要十几次绘制
const DEFORM_PARS = `
attribute vec4 aMat;
#ifdef UNIT
attribute vec3 aPivot; attribute vec4 aMot; attribute vec4 aMot2;
attribute vec4 iAnim; attribute vec4 iFx;
mat3 unitRot(){
  float a = aMot.x*sin(iAnim.x*aMot2.w + aMot.y)*iAnim.y + aMot.z*iAnim.z + aMot.w*sin(iAnim.w*aMot2.y + aMot.y);
  float s=sin(a), c=cos(a);
  if(aMot2.x<.5) return mat3(1.,0.,0., 0.,c,s, 0.,-s,c);
  if(aMot2.x<1.5) return mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  return mat3(c,s,0., -s,c,0., 0.,0.,1.);
}
#endif
uniform float uTime;
`;
const DEFORM_BEGIN = `
vec3 transformed = position;
#ifdef UNIT
transformed = aPivot + unitRot()*(position-aPivot);
#endif
if(aMat.w>0.){
  vec3 wp0 = modelMatrix[3].xyz;
  #ifdef USE_INSTANCING
  wp0 += instanceMatrix[3].xyz;
  #endif
  float ph = wp0.x*1.7+wp0.z*2.3;
  transformed.x += sin(uTime*2.1+ph+position.y*1.3+position.x)*aMat.w*.09;
  transformed.z += cos(uTime*2.7+ph*1.3+position.y*1.7+position.x*3.)*aMat.w*.09;
}
`;

GFX.makeMaterial = function (opts = {}) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: opts.env ?? 0.55,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? true,
  });
  m.defines = Object.assign({ STANDARD: '' }, opts.unit ? { UNIT: '' } : {}, opts.wspace ? { WSPACE: '' } : {});
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, GFX.u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + DEFORM_PARS + 'varying vec4 vMat; varying vec3 vOP; varying float vWY;\n#ifdef UNIT\nvarying vec4 vFx;\n#endif')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef UNIT\nobjectNormal = unitRot()*objectNormal; vFx=iFx;\n#endif')
      .replace('#include <begin_vertex>', DEFORM_BEGIN + 'vMat=aMat; vOP=position;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wpp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wpp=instanceMatrix*wpp;
        #endif
        wpp=modelMatrix*wpp; vWY=wpp.y;
        #ifdef WSPACE
        vOP=wpp.xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vMat; varying vec3 vOP; varying float vWY; uniform float uNight,uGlow,uRimAmt; uniform vec3 uRim;\n#ifdef UNIT\nvarying vec4 vFx;\n#endif\n' + GFX.noiseGLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nz1=vn3(vOP*2.6), nz2=vn3(vOP*vec3(11.,7.,11.));
        float worn=(nz1-.5)*.26+(nz2-.5)*.16;
        diffuseColor.rgb*=1.+worn*(1.-vMat.y*.5);
        diffuseColor.rgb*=mix(vec3(.74,.76,.84),vec3(1.),smoothstep(-.05,.75,vWY));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.x+(nz2-.5)*.22,.06,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
      .replace('#include <emissivemap_fragment>', `
        float em = vMat.z>=0. ? vMat.z : -vMat.z*uNight;
        totalEmissiveRadiance += vColor.rgb*em*uGlow;`)
      .replace('#include <opaque_fragment>', `
        float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        outgoingLight += uRim*fr*uRimAmt*(.35+diffuseColor.rgb);
        #ifdef UNIT
        outgoingLight = mix(outgoingLight, vec3(1.05,1.,.95), clamp(vFx.x,0.,1.)*.6);
        outgoingLight = mix(outgoingLight, outgoingLight*vec3(.55,.85,1.25)+vec3(.02,.07,.16)+vec3(.1,.35,.6)*fr, clamp(vFx.y,0.,1.)*.85);
        outgoingLight = mix(outgoingLight, outgoingLight*vec3(1.25,.8,1.2)+vec3(.9,.12,.5)*fr, clamp(vFx.z,0.,1.)*.8);
        #endif
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'uber' + (opts.unit ? 'U' : '') + (opts.wspace ? 'W' : '');
  return m;
};
GFX.makeDepth = function (unit) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.defines = unit ? { UNIT: '' } : {};
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = GFX.u.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + DEFORM_PARS)
      .replace('#include <begin_vertex>', DEFORM_BEGIN);
  };
  m.customProgramCacheKey = () => 'uberDepth' + (unit ? 'U' : '');
  return m;
};
GFX.init = function () {
  this.mats.solid = this.makeMaterial();
  this.mats.nature = this.makeMaterial(); this.mats.stone = this.makeMaterial();
  this.mats.world = this.makeMaterial({ wspace: true });
  this.mats.unit = this.makeMaterial({ unit: true });
  this.mats.glass = this.makeMaterial({ transparent: true, opacity: 0.34, env: 1.6, depthWrite: false });
  this.mats.unitDepth = this.makeDepth(true);
  this.mats.swayDepth = this.makeDepth(false);
};

// ---------- 色板：c 颜色 r 粗糙 m 金属 e 自发光（负数=只在夜里亮） ----------
const sw = (c, r = 0.85, m = 0, e = 0) => ({ c: new THREE.Color(c), r, m, e });
const S = {
  wood: sw(0xb0713c), woodD: sw(0x744628), woodL: sw(0xdba968), bark: sw(0x6b4a34, 0.95),
  stone: sw(0xb8afa2, 0.93), stoneD: sw(0x837b78, 0.95), stoneL: sw(0xd6cdbb, 0.92),
  slate: sw(0x7587a6, 0.75), slateD: sw(0x465372, 0.75), obsid: sw(0x2f3350, 0.45, 0.15),
  thatch: sw(0xe0b458, 0.98), terra: sw(0xe0663a, 0.78), terraD: sw(0xb8452c, 0.8),
  teal: sw(0x2fa39b, 0.7), tealD: sw(0x1f7480, 0.72), royal: sw(0x3f6fd0, 0.62), royalD: sw(0x2d4c9e, 0.65), moss: sw(0x5f9a58, 0.75), rose: sw(0xcf4a48, 0.72), plum: sw(0x8d4470, 0.7), amber: sw(0xe59a35, 0.75),
  violet: sw(0x8a4fd6, 0.65),
  brass: sw(0xe8ae42, 0.32, 0.85), gold: sw(0xffc93c, 0.26, 0.8, 0.06), copper: sw(0xd97f4c, 0.36, 0.8),
  iron: sw(0x6a7284, 0.45, 0.75), ironD: sw(0x444b5c, 0.5, 0.7), steel: sw(0xc6d2e2, 0.25, 0.85),
  red: sw(0xe0473a, 0.85), redD: sw(0xa92c2c, 0.85), blue: sw(0x3f82e6, 0.85), cream: sw(0xeadcbc, 0.9),
  green: sw(0x4fa84a, 0.85), white: sw(0xe4e2de, 0.85), black: sw(0x2a2630, 0.8),
  rope: sw(0xd9bd84, 0.95), dirt: sw(0x9a7048, 1), dirtD: sw(0x6f4d34, 1), sand: sw(0xe3c88f, 1),
  elixir: sw(0xd04cf5, 0.15, 0, 0.75), elixirD: sw(0x8a2bc4, 0.3, 0, 0.35),
  crystal: sw(0x5fe0ff, 0.12, 0.1, 0.9), ice: sw(0xa5e8ff, 0.14, 0.05, 0.4), ember: sw(0xff8a2e, 0.6, 0, 2.2),
  flame: sw(0xffc04a, 0.6, 0, 3), window: sw(0xffc766, 0.4, 0, -2.4), lamp: sw(0xffd98a, 0.4, 0, -4),
  glass: sw(0xdff4ff, 0.05, 0), glassP: sw(0xf3c4ff, 0.05, 0),
  leaf: sw(0x5fb33f, 0.9), leafD: sw(0x3a8a3f, 0.92), leafL: sw(0x93cf4a, 0.9), pine: sw(0x2f7d55, 0.92),
  skin: sw(0xf2b98a, 0.7), skinD: sw(0xc98a5c, 0.72), hair: sw(0xf7c23c, 0.8), pink: sw(0xf0559c, 0.8),
  goblin: sw(0x7cc443, 0.7), bone: sw(0xf1ead4, 0.75), rune: sw(0x6ff0d8, 0.3, 0, 1.6), blood: sw(0xff4058, 0.3, 0, 1.6),
};
const tint = (s, k) => ({ ...s, c: s.c.clone().multiplyScalar(k) });
const recolor = (s, hex) => ({ ...s, c: new THREE.Color(hex) });

// ---------- 带倒角的方块：24 顶点 44 面，边缘法线平滑过渡，看起来圆润 ----------
function chamferBox(w, h, d, b, tx = 1, tz = 1) {
  b = Math.min(b, w * 0.45, h * 0.45, d * 0.45);
  const pos = [], nor = [], idx = [];
  const hw = w / 2, hd = d / 2, id = {};
  const add = (sx, sy, sz, f) => {
    const x = sx * (hw - (f === 0 ? 0 : b)), y = sy > 0 ? h - (f === 1 ? 0 : b) : (f === 1 ? 0 : b), z = sz * (hd - (f === 2 ? 0 : b));
    const t = y / h; id[`${sx},${sy},${sz},${f}`] = pos.length / 3;
    pos.push(x * lerp(1, tx, t), y, z * lerp(1, tz, t));
    nor.push(f === 0 ? sx : 0, f === 1 ? sy : 0, f === 2 ? sz : 0);
  };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (const f of [0, 1, 2]) add(sx, sy, sz, f);
  const g = (x, y, z, f) => id[`${x},${y},${z},${f}`];
  const tri = (a, b2, c) => {
    // 依据外法线自动修正绕序
    const P = i => [pos[i * 3], pos[i * 3 + 1] - h / 2, pos[i * 3 + 2]];
    const A = P(a), B = P(b2), C = P(c);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = [nor[a * 3] + nor[b2 * 3] + nor[c * 3], nor[a * 3 + 1] + nor[b2 * 3 + 1] + nor[c * 3 + 1], nor[a * 3 + 2] + nor[b2 * 3 + 2] + nor[c * 3 + 2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) idx.push(a, b2, c); else idx.push(a, c, b2);
  };
  const quad = (a, b2, c, e) => { tri(a, b2, c); tri(a, c, e); };
  for (const s of [-1, 1]) {
    quad(g(s, -1, -1, 0), g(s, 1, -1, 0), g(s, 1, 1, 0), g(s, -1, 1, 0));
    quad(g(-1, s, -1, 1), g(1, s, -1, 1), g(1, s, 1, 1), g(-1, s, 1, 1));
    quad(g(-1, -1, s, 2), g(1, -1, s, 2), g(1, 1, s, 2), g(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      quad(g(s, t, -1, 0), g(s, t, 1, 0), g(s, t, 1, 1), g(s, t, -1, 1));
      quad(g(s, -1, t, 0), g(s, 1, t, 0), g(s, 1, t, 2), g(s, -1, t, 2));
      quad(g(-1, s, t, 1), g(1, s, t, 1), g(1, s, t, 2), g(-1, s, t, 2));
      for (const q of [-1, 1]) tri(g(s, t, q, 0), g(s, t, q, 1), g(s, t, q, 2));
    }
  }
  return { pos, nor, idx };
}
const fromThree = geo => ({ pos: Array.from(geo.attributes.position.array), nor: Array.from(geo.attributes.normal.array), idx: geo.index ? Array.from(geo.index.array) : [...Array(geo.attributes.position.count).keys()] });
const geoCache = new Map();
const cached = (key, fn) => { if (!geoCache.has(key)) geoCache.set(key, fn()); return geoCache.get(key); };

// ---------- 建模工具：像搭积木一样往里加零件 ----------
class Kit {
  constructor(seed = 1) {
    this.r = rng(seed + 7); this.P = []; this.N = []; this.C = []; this.M = []; this.I = [];
    this.bv = null; this.bone0 = null; this.stack = []; this.mat = new THREE.Matrix4();
  }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.stack.push(this.mat.clone());
    const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    this.mat.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), sc));
    return this;
  }
  pop() { this.mat = this.stack.pop(); return this; }
  // 角色关节
  bone(b, fn) {
    const old = this.bone0; const p = new THREE.Vector3(...(b.at || [0, 0, 0])).applyMatrix4(this.mat);
    this.bone0 = { p: [p.x, p.y, p.z], a: [b.walk || 0, b.off || 0, b.atk || 0, b.idle || 0], b: [b.axis || 0, b.freq || 2, 0, b.wf || 1] };
    fn(); this.bone0 = old; return this;
  }
  raw(g, s, x = 0, y = 0, z = 0, o = {}) {
    const base = this.P.length / 3, m = new THREE.Matrix4();
    const e = new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    const sc = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(...sc)).premultiply(this.mat);
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3();
    const j = 1 + (this.r() - 0.5) * (o.j ?? 0.14), hue = (this.r() - 0.5) * (o.j ?? 0.14) * 0.35;
    let lo = 1e9, hi = -1e9; for (let i = 1; i < g.pos.length; i += 3) { lo = Math.min(lo, g.pos[i]); hi = Math.max(hi, g.pos[i]); }
    const grad = o.grad ?? 0.16, top = o.top && o.top.c;
    for (let i = 0; i < g.pos.length; i += 3) {
      v.set(g.pos[i], g.pos[i + 1], g.pos[i + 2]).applyMatrix4(m); this.P.push(v.x, v.y, v.z);
      v.set(g.nor[i], g.nor[i + 1], g.nor[i + 2]).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z);
      const t = hi > lo ? (g.pos[i + 1] - lo) / (hi - lo) : 1, k = j * (1 - grad + grad * 1.35 * t);
      let cr = s.c.r, cg = s.c.g, cb = s.c.b;
      if (top) { const q = smooth(0.35, 0.9, t); cr = lerp(cr, top.r, q); cg = lerp(cg, top.g, q); cb = lerp(cb, top.b, q); }
      this.C.push(cr * k * (1 + hue), cg * k, cb * k * (1 - hue));
      this.M.push(s.r, s.m, s.e, o.sway ? (typeof o.sway === 'function' ? o.sway(g.pos[i], g.pos[i + 1], g.pos[i + 2]) : o.sway * t) : 0);
      if (this.unit) { const b = this.bone0 || { p: [0, 0, 0], a: [0, 0, 0, 0], b: [0, 1, 0, 1] }; this.bv.p.push(...b.p); this.bv.a.push(...b.a); this.bv.b.push(...b.b); }
    }
    const flip = m.determinant() < 0;
    for (let i = 0; i < g.idx.length; i += 3) flip ? this.I.push(base + g.idx[i], base + g.idx[i + 2], base + g.idx[i + 1]) : this.I.push(base + g.idx[i], base + g.idx[i + 1], base + g.idx[i + 2]);
    return this;
  }
  asUnit() { this.unit = true; this.bv = { p: [], a: [], b: [] }; return this; }
  // 底面中心为原点
  box(w, h, d, s, x, y, z, o = {}) { return this.raw(chamferBox(w, h, d, o.b ?? Math.min(w, h, d) * 0.16, o.tx ?? o.t ?? 1, o.tz ?? o.t ?? 1), s, x, y, z, o); }
  cyl(rt, rb, h, s, x, y, z, o = {}) {
    const n = o.n || 14, b = o.b ?? Math.min(h * 0.2, Math.max(rt, rb) * 0.12);
    return this.raw(cached(`c${rt},${rb},${h},${n},${b}`, () => {
      const pts = []; if (rb > 0) pts.push([0, 0], [Math.max(0, rb - b), 0], [rb, b]); else pts.push([0, 0]);
      if (rt > 0) pts.push([rt, h - b], [Math.max(0, rt - b), h], [0, h]); else pts.push([0, h]);
      return fromThree(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n));
    }), s, x, y, z, o);
  }
  cone(r, h, s, x, y, z, o = {}) { return this.cyl(0.001, r, h, s, x, y, z, o); }
  sph(r, s, x, y, z, o = {}) { const n = o.n || 12; return this.raw(cached(`s${n}`, () => fromThree(new THREE.SphereGeometry(1, n, Math.max(6, Math.round(n * 0.7))))), s, x, y, z, { ...o, s: Array.isArray(o.s) ? o.s.map(v => v * r) : r * (o.s || 1) }); }
  tor(R1, r2, s, x, y, z, o = {}) { return this.raw(cached(`t${R1},${r2},${o.n || 18},${o.arc || TAU}`, () => fromThree(new THREE.TorusGeometry(R1, r2, 7, o.n || 18, o.arc || TAU))), s, x, y, z, o); }
  lathe(pts, s, x, y, z, o = {}) { return this.raw(fromThree(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.n || 18)), s, x, y, z, o); }
  tube(pts, r, s, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return this.raw(fromThree(new THREE.TubeGeometry(c, o.seg || pts.length * 5, r, o.n || 8)), s, 0, 0, 0, { grad: 0.05, ...o }); }
  // 平面轮廓挤出（刀刃、旗帜、招牌），中心在厚度中央
  slab(pts, th, s, x, y, z, o = {}) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: (o.bev ?? 0.02) > 0, bevelSize: o.bev ?? 0.02, bevelThickness: o.bev ?? 0.02, bevelSegments: 1 });
    g.translate(0, 0, -th / 2); return this.raw(fromThree(g), s, x, y, z, o);
  }
  rock(r, s, x, y, z, o = {}) {
    const seed = Math.floor(this.r() * 6), n = o.d ?? 1;
    return this.raw(cached(`r${seed},${n},${o.soft || 0}`, () => {
      const q = rng(seed + 91), g = new THREE.IcosahedronGeometry(1, n), p = g.attributes.position, mp = new Map();
      for (let i = 0; i < p.count; i++) {
        const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!mp.has(k)) mp.set(k, 0.78 + q() * 0.36);
        const f = mp.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
      }
      g.computeVertexNormals(); if (o.soft) { const nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize().multiplyScalar(o.soft).add(new THREE.Vector3(nn.getX(i), nn.getY(i), nn.getZ(i))).normalize(); nn.setXYZ(i, v.x, v.y, v.z); } } return fromThree(g);
    }), s, x, y, z, { ry: this.r() * 6, ...o, s: Array.isArray(o.s) ? o.s.map(v => v * r) : r * (o.s || 1) });
  }
  // ---- 组合件 ----
  beam(a, b, t, s, o = {}) { // 两点之间的方木
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    this.stack.push(this.mat.clone()); this.mat.multiply(new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1)));
    o.round ? this.cyl(t, t, L, s, 0, 0, 0, o) : this.box(t, L, o.t2 || t, s, 0, 0, 0, o); return this.pop();
  }
  // 砌石墙体：主体 + 四角隅石 + 随机凸出的砖
  masonry(w, h, d, s, x, y, z, o = {}) {
    this.push(x, y, z, o.ry || 0); const t = o.t ?? 1;
    this.box(w, h, d, s, 0, 0, 0, { b: 0.05, t, j: 0.04 });
    const rh = o.rh || 0.26, rows = Math.max(1, Math.floor(h / rh)), q = o.quoin || s, th = 0.05;
    for (let r = 0; r < rows; r++) {
      const k = lerp(1, t, (r + 0.5) / rows), yy = r * h / rows + 0.01, hh = h / rows - 0.03;
      if (!o.noq) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const L = r % 2 ? 0.3 : 0.2, L2 = r % 2 ? 0.2 : 0.3; this.box(L, hh, L2, q, sx * (w / 2 * k - L / 2 + th), yy, sz * (d / 2 * k - L2 / 2 + th), { b: 0.035 }); }
      const n = Math.round((w + d) * (o.dens ?? 0.9) * 0.5);
      for (let i = 0; i < n; i++) {
        const side = Math.floor(this.r() * 4), bw = 0.2 + this.r() * 0.18, onX = side < 2, sg = side % 2 ? 1 : -1, span = (onX ? w : d) * k / 2 - 0.42;
        if (span <= 0) continue; const u = (this.r() * 2 - 1) * span;
        onX ? this.box(bw, hh * 0.86, 0.12, s, u, yy, sg * (d / 2 * k - 0.02), { b: 0.03, j: 0.24 }) : this.box(0.12, hh * 0.86, bw, s, sg * (w / 2 * k - 0.02), yy, u, { b: 0.03, j: 0.24 });
      }
    }
    return this.pop();
  }
  // 木板墙
  planks(w, h, d, s, x, y, z, o = {}) {
    this.push(x, y, z, o.ry || 0); this.box(w - 0.06, h, d - 0.06, tint(s, 0.6), 0, 0, 0, { b: 0.02 });
    for (const [L, D, r] of [[w, d, 0], [d, w, Math.PI / 2]]) {
      const n = Math.max(2, Math.round(L / (o.pw || 0.24))), pw = L / n;
      this.push(0, 0, 0, r); for (const sg of [-1, 1]) for (let i = 0; i < n; i++) this.box(pw * 0.93, h * (1 - this.r() * (o.rag || 0)), 0.09, s, -L / 2 + pw * (i + 0.5), 0, sg * D / 2, { b: 0.02, j: 0.26 }); this.pop();
    }
    return this.pop();
  }
  // 四坡/攒尖瓦顶。top 为顶部收口比例
  hip(w, d, h, s, x, y, z, o = {}) {
    this.push(x, y, z, o.ry || 0); const top = o.top ?? 0.08, topd = o.topd ?? top, rows = o.rows || Math.max(3, Math.round(h / 0.26)), cv = o.curve ?? 0.18;
    const prof = t => 1 - t - cv * Math.sin(Math.PI * t) * (1 - t * 0.4);
    this.box(w * 0.94, h * 0.12, d * 0.94, tint(s, 0.55), 0, -0.02, 0, { b: 0.02 });
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = (r + 1) / rows, k0 = prof(t0), k1 = Math.max(0, prof(t1));
      const W0 = lerp(top, 1, k0) * w, W1 = lerp(top, 1, k1) * w, D0 = lerp(topd, 1, k0) * d, D1 = lerp(topd, 1, k1) * d, y0 = t0 * h, dy = h / rows;
      this.box(W0 * 0.97, dy * 1.02, D0 * 0.97, tint(s, 0.62), 0, y0, 0, { b: 0.01, tx: W1 / W0, tz: D1 / D0, j: 0 });
      for (const [L0, L1, E0, E1, rot] of [[W0, W1, D0, D1, 0], [W0, W1, D0, D1, Math.PI], [D0, D1, W0, W1, Math.PI / 2], [D0, D1, W0, W1, -Math.PI / 2]]) {
        const n = Math.max(1, Math.round(L0 / (o.tw || 0.3))), run = (E0 - E1) / 2, len = Math.hypot(run, dy) * 1.28, a = Math.atan2(dy, run);
        this.push(0, y0, 0, rot);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n - 0.5, xw = L0 / n;
          this.box(xw * 0.93, 0.11, len * 0.98, s, u * (L0 + L1) / 2, dy * 0.5 + this.r() * 0.025, (E0 + E1) / 4, { b: 0.04, rx: a - 0.09, j: 0.34, grad: 0 });
        }
        this.pop();
      }
    }
    // 屋脊
    if (o.ridge !== false) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5, k = Math.max(0, prof(t)); pts.push([sx * lerp(top, 1, k) * w / 2, t * h + 0.05, sz * lerp(topd, 1, k) * d / 2]); }
      this.tube(pts, o.rr || 0.055, o.ridge || tint(s, 0.8), { n: 6, seg: 8 });
    }
    return this.pop();
  }
  // 双坡瓦顶，屋脊沿 x
  gable(w, d, h, s, x, y, z, o = {}) {
    this.push(x, y, z, o.ry || 0); const rows = o.rows || Math.max(3, Math.round(Math.hypot(d / 2, h) / 0.3)), a = Math.atan2(h, d / 2), L = Math.hypot(d / 2, h);
    const wall = o.wall || S.woodL; this.slab([[-d / 2 * 0.86, 0], [d / 2 * 0.86, 0], [0, h * 0.92]], w * 0.84, wall, 0, 0, 0, { ry: Math.PI / 2, bev: 0 });
    for (const sg of [0, Math.PI]) {
      this.push(0, 0, 0, sg);
      for (let r = 0; r < rows; r++) {
        const t = (r + 0.5) / rows, n = Math.max(2, Math.round(w / (o.tw || 0.32)));
        const sag = -Math.sin(t * Math.PI) * (o.sag ?? 0.06);
        for (let i = 0; i < n; i++) this.box(w / n * 0.93, 0.11, L / rows * 1.32, s, -w / 2 + w / n * (i + 0.5), t * h + sag + 0.02 + this.r() * 0.02, d / 2 * (1 - t), { rx: a - 0.1, b: 0.035, j: 0.34, grad: 0 });
      }
      this.pop();
    }
    this.box(w * 1.03, 0.12, 0.2, o.ridge || tint(s, 0.75), 0, h - 0.02, 0, { b: 0.04 });
    return this.pop();
  }
  // 圆锥瓦顶
  spire(r, h, s, x, y, z, o = {}) {
    this.push(x, y, z); const rows = o.rows || Math.max(4, Math.round(h / 0.26)), cv = o.curve ?? 0.2;
    const prof = t => Math.max(0.02, (1 - t) - cv * Math.sin(Math.PI * t));
    for (let i = 0; i < rows; i++) {
      const t0 = i / rows, t1 = (i + 1) / rows, r0 = prof(t0) * r, r1 = prof(t1) * r, dy = h / rows, a = Math.atan2(dy, r0 - r1);
      this.cyl(Math.max(0.01, r1 * 0.95), r0 * 0.95, dy * 1.02, tint(s, 0.6), 0, t0 * h, 0, { n: 12, b: 0.001, j: 0 });
      const n = Math.max(5, Math.round(TAU * r0 / (o.tw || 0.28)));
      for (let q = 0; q < n; q++) this.push(0, t0 * h, 0, (q + (i % 2) * 0.5) / n * TAU).box(TAU * r0 / n * 0.96, 0.08, Math.hypot(r0 - r1, dy) * 1.25, s, 0, dy * 0.5, (r0 + r1) / 2, { rx: a - 0.1, b: 0.03, j: 0.34, grad: 0 }).pop();
    }
    if (o.ball !== false) this.sph(0.09, o.ball || S.brass, 0, h + 0.03, 0).cone(0.04, 0.28, o.ball || S.brass, 0, h + 0.08, 0);
    return this.pop();
  }
  crenel(w, d, s, x, y, z, o = {}) { // 垛口
    const c = o.c || 0.3; this.push(x, y, z);
    for (const [L, D, r] of [[w, d, 0], [d, w, Math.PI / 2]]) { const n = Math.max(2, Math.round(L / (c * 1.9))); this.push(0, 0, 0, r); for (const sg of [-1, 1]) for (let i = 0; i <= n; i++) this.box(c, o.h || 0.3, 0.2, s, -L / 2 + L * i / n, 0, sg * D / 2, { b: 0.04 }); this.pop(); }
    return this.pop();
  }
  crenelR(r, n, s, x, y, z, o = {}) { this.push(x, y, z); for (let i = 0; i < n; i++) this.push(0, 0, 0, i / n * TAU).box(TAU * r / n * 0.58, o.h || 0.28, 0.2, s, 0, 0, r, { b: 0.04 }).pop(); return this.pop(); }
  window(w, h, x, y, z, ry = 0, frame = S.woodD) { return this.push(x, y, z, ry).box(w, h, 0.06, S.window, 0, 0, 0, { b: 0.02, grad: 0 }).box(w + 0.14, 0.09, 0.16, frame, 0, -0.07, 0.02).box(w + 0.1, 0.08, 0.12, frame, 0, h, 0.02).box(0.07, h, 0.12, frame, -w / 2, 0, 0.02).box(0.07, h, 0.12, frame, w / 2, 0, 0.02).box(0.045, h, 0.1, frame, 0, 0, 0.02).pop(); }
  door(w, h, x, y, z, ry = 0, frame = S.woodD) {
    this.push(x, y, z, ry).box(w, h, 0.08, S.wood, 0, 0, 0, { b: 0.02 }); for (const sx of [-1, 1]) this.box(0.12, h + 0.06, 0.18, frame, sx * (w / 2 + 0.04), 0, 0.02);
    return this.box(w + 0.34, 0.15, 0.22, frame, 0, h, 0.03).box(w * 0.9, 0.06, 0.12, S.ironD, 0, h * 0.25, 0).box(w * 0.9, 0.06, 0.12, S.ironD, 0, h * 0.7, 0).sph(0.05, S.brass, w * 0.3, h * 0.48, 0.09).pop();
  }
  flag(h, s, x, y, z, o = {}) {
    const L = o.l || 0.7, H = o.fh || 0.42; this.push(x, y, z, o.ry || 0).cyl(0.03, 0.04, h, o.pole || S.woodD, 0, 0, 0, { n: 6 }).sph(0.06, S.brass, 0, h + 0.03, 0, { n: 8 });
    const pos = [], nor = [], idx = [], n = 7;
    for (let i = 0; i <= n; i++) for (const v of [0, 1]) { const u = i / n, sq = o.tail ? (i === n ? 0.5 : 1) : 1; pos.push(u * L, (v - 1) * H * (o.taper ? 1 - u * 0.75 : 1) + (o.taper ? (-u * 0.375 * H) : 0) + (i === n && o.tail && v ? 0 : 0), 0); nor.push(0, 0, 1); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    return this.raw({ pos, nor, idx }, s, 0, h - 0.04, 0, { sway: px => px / L * 1.9, grad: 0.1 }).pop();
  }
  banner(w, h, s, x, y, z, ry = 0, mark = S.gold) { return this.push(x, y, z, ry).box(w + 0.12, 0.05, 0.05, S.brass, 0, 0, 0).slab([[-w / 2, 0], [-w / 2, -h], [0, -h * 0.82], [w / 2, -h], [w / 2, 0]], 0.02, s, 0, 0, 0, { bev: 0.006 }).slab([[0, -h * 0.2], [w * 0.22, -h * 0.42], [0, -h * 0.64], [-w * 0.22, -h * 0.42]], 0.035, mark, 0, 0, 0, { bev: 0.004 }).pop(); }
  torch(x, y, z, h = 0.8) { return this.cyl(0.05, 0.06, h, S.woodD, x, y, z, { n: 6 }).cyl(0.12, 0.06, 0.12, S.ironD, x, y + h, z, { n: 8 }).cone(0.09, 0.26, S.flame, x, y + h + 0.08, z, { n: 7, sway: 0.5 }); }
  crystal(r, h, s, x, y, z, o = {}) { return this.push(x, y, z, o.ry || this.r() * 3, o.rx || 0, o.rz || 0).cyl(r, r * 0.7, h * 0.62, s, 0, 0, 0, { n: 6, b: 0.001 }).cyl(0.001, r, h * 0.38, tint(s, 1.15), 0, h * 0.62, 0, { n: 6, b: 0.001 }).pop(); }
  barrel(x, y, z, k = 1, s = S.wood) { return this.push(x, y, z, this.r() * 3, 0, 0, k).lathe([[0, 0], [0.17, 0], [0.22, 0.22], [0.17, 0.44], [0, 0.44]], s, 0, 0, 0, { n: 10 }).tor(0.19, 0.02, S.iron, 0, 0.1, 0, { rx: Math.PI / 2, n: 12 }).tor(0.19, 0.02, S.iron, 0, 0.34, 0, { rx: Math.PI / 2, n: 12 }).pop(); }
  crate(x, y, z, k = 1, ry = 0) { this.push(x, y, z, ry, 0, 0, k).box(0.42, 0.42, 0.42, S.woodL, 0, 0, 0, { b: 0.02 }); for (const a of [0, 1, 2, 3]) this.push(0, 0, 0, a * Math.PI / 2).box(0.46, 0.07, 0.05, S.wood, 0, 0, 0.2).box(0.46, 0.07, 0.05, S.wood, 0, 0.36, 0.2).box(0.07, 0.42, 0.05, S.wood, 0.2, 0, 0.2).pop(); return this.pop(); }
  base(w, s, o = {}) { // 建筑地基：一圈石板
    const h = o.h || 0.14; this.box(w, h, w, s, 0, -0.02, 0, { b: 0.06, j: 0.03 }); const n = Math.round(w / 0.5);
    for (let r = 0; r < 4; r++) { this.push(0, 0, 0, r * Math.PI / 2); for (let i = 0; i < n; i++) this.box(w / n * 0.92, h + 0.05 + this.r() * 0.05, 0.3, s, -w / 2 + w / n * (i + 0.5), -0.02, w / 2 - 0.12, { b: 0.05, j: 0.22 }); this.pop(); }
    return this;
  }
  get tris() { return this.I.length / 3; }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('color', f(this.C, 3)); g.setAttribute('aMat', f(this.M, 4));
    if (this.unit) { g.setAttribute('aPivot', f(this.bv.p, 3)); g.setAttribute('aMot', f(this.bv.a, 4)); g.setAttribute('aMot2', f(this.bv.b, 4)); }
    g.setIndex(this.P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
