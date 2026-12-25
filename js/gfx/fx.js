// ============ 特效：粒子、碎块、弹道、闪电、地面光环、血条、飘字 ============
const FX = {
  P: [], D: [], rings: [], bolts: [], floats: [], shakeAmt: 0,
  init(scene, camera, q) {
    this.scene = scene; this.cam = camera; this.max = q.particles;
    // 粒子（单次绘制，预乘 alpha 同时支持发光与烟雾）
    const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv); g.setIndex(pl.index);
    const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.pa = A('iP', 4); this.pc = A('iC', 4); this.pk = A('iK', 4);
    this.pm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uNight: GFX.u.uNight }, vertexShader: `attribute vec4 iP,iC,iK;varying vec4 c;varying vec4 k;varying vec2 v;
      void main(){c=iC;k=iK;v=uv;vec4 mv=viewMatrix*vec4(iP.xyz,1.);float s=sin(iK.x),co=cos(iK.x);vec2 q=position.xy*vec2(1.,iK.w);q=mat2(co,s,-s,co)*q;mv.xy+=q*iP.w;gl_Position=projectionMatrix*mv;}`, fragmentShader: `varying vec4 c;varying vec4 k;varying vec2 v;uniform float uNight;${GFX.noiseGLSL}
      void main(){vec2 p=v*2.-1.;float r=length(p),a;vec3 col=c.rgb;
      if(k.y<.5)a=pow(max(0.,1.-r),1.8);
      else if(k.y<1.5){float n=vn2(p*2.2+k.x*7.)*.6+vn2(p*4.6+k.x*3.)*.4;a=smoothstep(1.,.25,r+n*.55-.12);col*=.68+.5*n+.25*p.y;col*=mix(1.,.45,uNight*k.z);}
      else if(k.y<2.5)a=smoothstep(1.,.9,r);
      else if(k.y<3.5){a=smoothstep(.06,0.,abs(r-.86))+.25*smoothstep(1.,.5,r)*r;}
      else {float s=max(0.,1.-abs(p.x)*5.)*max(0.,1.-abs(p.y))+max(0.,1.-abs(p.y)*5.)*max(0.,1.-abs(p.x));a=s+.6*pow(max(0.,1.-r),3.);}
      a*=c.a;gl_FragColor=vec4(col*a,a*k.z);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.pm.frustumCulled = false; this.pm.renderOrder = 6; scene.add(this.pm);
    // 碎块
    const dk = new Kit(2); dk.box(1, 1, 1, S.white, 0, -0.5, 0, { b: 0.14 }); this.dm = new THREE.InstancedMesh(dk.geometry(), GFX.mats.solid, 420); this.dm.count = 0; this.dm.castShadow = true; this.dm.frustumCulled = false; this.dm.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(this.dm);
    // 弹体
    const mk = fn => { const k = new Kit(4); fn(k); const m = new THREE.InstancedMesh(k.geometry(), GFX.mats.solid, 90); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; };
    this.proj = {
      arrow: mk(k => k.push(0, 0, 0, 0, Math.PI / 2).cyl(0.018, 0.018, 0.55, S.woodL, 0, -0.3, 0, { n: 5 }).cone(0.05, 0.14, S.steel, 0, 0.25, 0, { n: 5 }).box(0.11, 0.13, 0.012, S.red, 0, -0.32, 0, { b: 0.002 }).box(0.012, 0.13, 0.11, S.red, 0, -0.32, 0, { b: 0.002 })),
      ice: mk(k => k.push(0, 0, 0, 0, Math.PI / 2).crystal(0.08, 0.75, S.crystal, 0, -0.35, 0)), ball: mk(k => k.sph(0.2, S.ironD, 0, 0, 0, { n: 12 })), shell: mk(k => k.sph(0.3, S.ironD, 0, 0, 0, { n: 14 }).tor(0.3, 0.05, S.ember, 0, 0, 0, { n: 16 })),
      orb: mk(k => k.sph(0.2, { ...S.elixir, e: 2.6 }, 0, 0, 0, { n: 12 })), fire: mk(k => k.sph(0.17, S.flame, 0, 0, 0, { n: 10 })), dark: mk(k => k.push(0, 0, 0, 0, Math.PI / 2).crystal(0.05, 0.6, S.blood, 0, -0.3, 0)),
      rocket: mk(k => k.push(0, 0, 0, 0, Math.PI / 2).cyl(0.1, 0.1, 0.5, S.cream, 0, -0.25, 0, { n: 9 }).cone(0.11, 0.22, S.red, 0, 0.25, 0, { n: 9 }).box(0.36, 0.14, 0.02, S.red, 0, -0.27, 0).box(0.02, 0.14, 0.36, S.red, 0, -0.27, 0)),
    };
    // 血条
    const hg = new THREE.InstancedBufferGeometry(); hg.setAttribute('position', pl.attributes.position); hg.setAttribute('uv', pl.attributes.uv); hg.setIndex(pl.index); const H = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(420 * s), s); a.setUsage(THREE.DynamicDrawUsage); hg.setAttribute(n, a); return a; }; this.ha = H('iP', 4); this.hb = H('iB', 4);
    this.hm = new THREE.Mesh(hg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uAsp: this.uAsp = { value: 1 } }, vertexShader: `attribute vec4 iP,iB;varying vec2 v;varying vec4 b;uniform float uAsp;void main(){v=uv;b=iB;vec4 c=projectionMatrix*viewMatrix*vec4(iP.xyz,1.);vec4 r=projectionMatrix*(viewMatrix*vec4(iP.xyz,1.)+vec4(iP.w,0.,0.,0.));float w=(r.x/r.w-c.x/c.w);c.xy+=vec2(position.x*w*2.,position.y*max(w*uAsp*.2,.0105)*1.25)*c.w;gl_Position=c;}`, fragmentShader: `varying vec2 v;varying vec4 b;void main(){vec2 p=v;float e=step(.06,p.x)*step(p.x,.94)*step(.22,p.y)*step(p.y,.78);float x=(p.x-.06)/.88;vec3 f=b.y<.5?mix(vec3(.98,.3,.2),vec3(.45,.9,.25),smoothstep(.2,.65,b.x)):b.y<1.5?vec3(1.,.33,.28):b.y<2.5?vec3(.35,.8,1.):vec3(1.,.8,.2);f*=.85+.4*smoothstep(.35,.7,p.y);vec3 c=mix(vec3(.05,.06,.1),x<b.x?f:x<b.z?vec3(1.):vec3(.2,.2,.26),e);gl_FragColor=vec4(pow(c,vec3(2.2)),.95);
      #include <colorspace_fragment>
      }` })); this.hm.frustumCulled = false; this.hm.renderOrder = 20; scene.add(this.hm); this.hn = 0;
    // 地面光环
    this.ringGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uC: { value: new THREE.Color() }, uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform vec3 uC;uniform float uT,uA,uK;void main(){float r=length(v),an=atan(v.y,v.x),a=0.;if(r>1.)discard;
      if(uK<.5){a=smoothstep(.09,0.,abs(r-.93))+.16*r*r+.35*smoothstep(.035,0.,abs(fract(r*2.5-uT*.5)-.5))*(1.-r)+smoothstep(.05,0.,abs(r-.72))*step(.5,fract(an*2.546+uT*.35))*.7;}
      else if(uK<1.5){a=smoothstep(.16,0.,abs(r-.84))*1.4;}
      else if(uK<2.5){a=smoothstep(.05,0.,abs(r-.95))*step(.38,fract(an*3.82+uT*.25))+.07;}
      else {float q=max(abs(v.x),abs(v.y));a=0.;}
      gl_FragColor=vec4(uC*1.6,clamp(a,0.,1.)*uA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.layer = document.getElementById('float-layer'); this.v = new THREE.Vector3(); this.o3 = new THREE.Object3D(); this.c3 = new THREE.Color();
  },
  gx(v) { return v - HALF; },
  // ---- 粒子发射：p 位置(世界坐标) ----
  emit(o) { if (this.P.length >= this.max) this.P.shift(); this.P.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0.9, s0: 0.3, s1: 0, c: [1, 1, 1], c1: null, a: 1, life: 1, t: 0, kind: 0, solid: 0, rot: Math.random() * 6, vr: 0, st: 1 }, o)); },
  burst(n, fn) { for (let i = 0; i < n; i++) this.emit(fn(i, Math.random() * TAU, Math.random())); },
  smoke(x, y, z, k = 1, c = [0.5, 0.47, 0.46], n = 1) { this.burst(n, (i, a, r) => ({ x: x + Math.cos(a) * r * 0.3 * k, y, z: z + Math.sin(a) * r * 0.3 * k, vx: Math.cos(a) * 0.5 * k, vy: 0.7 + r * 0.8, vz: Math.sin(a) * 0.5 * k, s0: 0.5 * k, s1: 1.6 * k, c, a: 0.75, life: 0.9 + r * 0.8, kind: 1, solid: 1, vr: r - 0.5, drag: 0.96 })); },
  sparks(x, y, z, n = 8, c = [3, 1.7, 0.5], v = 4) { this.burst(n, (i, a, r) => ({ x, y, z, vx: Math.cos(a) * v * (0.4 + r), vy: 1.5 + Math.random() * v, vz: Math.sin(a) * v * (0.4 + r), g: 11, s0: 0.17, s1: 0.03, c, life: 0.3 + r * 0.45, drag: 0.98 })); },
  debris(x, y, z, n, col, pw = 4, sz = 0.2) { for (let i = 0; i < n; i++) { if (this.D.length >= 420) this.D.shift(); const a = Math.random() * TAU, v = pw * (0.3 + Math.random() * 0.8); this.D.push({ x: x + Math.cos(a) * 0.4, y: y + Math.random() * 0.8, z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * v, vy: 2.5 + Math.random() * pw * 1.2, vz: Math.sin(a) * v, rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - 0.5) * 16, wy: (Math.random() - 0.5) * 16, s: sz * (0.5 + Math.random()), sy: 0.5 + Math.random() * 0.9, c: col[i % col.length], t: 0, life: 1.5 + Math.random() * 1.2 }); } },
  explosion(x, y, z, k = 1, pal = 'fire') {
    const C = { fire: [[5, 2.6, 0.7], [2.6, 0.8, 0.2]], elixir: [[4, 1.2, 5], [1.8, 0.3, 2.8]], ice: [[1.6, 3.6, 5], [0.5, 1.6, 3]], blood: [[5, 0.9, 1.2], [2, 0.2, 0.6]] }[pal];
    this.emit({ x, y: y + 0.3, z, s0: 3.6 * k, s1: 4.4 * k, c: C[0], a: 0.95, life: 0.17 }); this.burst(Math.round(9 * k + 4), (i, a, r) => ({ x, y: y + 0.2, z, vx: Math.cos(a) * 3.4 * k * r, vy: 1 + r * 3 * k, vz: Math.sin(a) * 3.4 * k * r, s0: 0.85 * k, s1: 0.15 * k, c: C[0], c1: C[1], life: 0.28 + r * 0.3, drag: 0.9 }));
    this.burst(Math.round(5 * k + 3), (i, a, r) => ({ x: x + Math.cos(a) * 0.4 * k, y: y + 0.2, z: z + Math.sin(a) * 0.4 * k, vx: Math.cos(a) * 1.7 * k, vy: 0.7 + r * 1.4, vz: Math.sin(a) * 1.7 * k, s0: 0.65 * k, s1: 2.1 * k, c: pal === 'fire' ? [0.3, 0.27, 0.27] : pal === 'elixir' ? [0.55, 0.28, 0.66] : [0.6, 0.72, 0.85], a: 0.85, life: 0.7 + r * 0.7, kind: 1, solid: 1, drag: 0.93, vr: r - 0.5 }));
    this.sparks(x, y + 0.3, z, Math.round(8 * k), C[0], 5 * k); this.ring(x, z, 0.4 * k, 2.5 * k, C[1], 0.38);
  },
  ring(x, z, r0, r1, c, life, kind = 1) { const m = new THREE.Mesh(this.ringGeo, this.ringMat.clone()); m.material.uniforms.uC.value.setRGB(...c); m.material.uniforms.uK.value = kind; m.position.set(x, 0.09, z); m.renderOrder = 3; this.scene.add(m); this.rings.push({ m, r0, r1, t: 0, life }); return m; },
  aura(c, kind = 0) { const m = new THREE.Mesh(this.ringGeo, this.ringMat.clone()); m.material.uniforms.uC.value.set(c); m.material.uniforms.uK.value = kind; m.renderOrder = 3; this.scene.add(m); return m; },
  bolt(a, b, c = 0xaee4ff, w = 0.07, life = 0.32) {
    const mk = (A, B, n, j) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, k = Math.sin(Math.PI * t) * j; p.push(new THREE.Vector3(lerp(A[0], B[0], t) + (Math.random() - 0.5) * k, lerp(A[1], B[1], t) + (Math.random() - 0.5) * k * 0.6, lerp(A[2], B[2], t) + (Math.random() - 0.5) * k)); } return p; };
    const path = p => { const c3 = new THREE.CurvePath(); for (let i = 0; i < p.length - 1; i++) c3.add(new THREE.LineCurve3(p[i], p[i + 1])); return c3; }, L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), G = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4), transparent: true, depthWrite: false, toneMapped: true });
    const main = mk(a, b, Math.max(4, Math.round(L * 1.3)), Math.min(2.2, L * 0.24)); G.add(new THREE.Mesh(new THREE.TubeGeometry(path(main), main.length * 2, w, 5), mat)); for (let i = 0; i < Math.min(4, L / 3); i++) { const s = main[Math.floor(Math.random() * main.length)], e = [s.x + (Math.random() - 0.5) * 4, Math.max(0, s.y - Math.random() * 3), s.z + (Math.random() - 0.5) * 4], q = mk([s.x, s.y, s.z], e, 4, 0.8); G.add(new THREE.Mesh(new THREE.TubeGeometry(path(q), 8, w * 0.45, 4), mat)); }
    G.renderOrder = 7; this.scene.add(G); this.bolts.push({ G, mat, t: 0, life });
  },
  shake(n) { this.shakeAmt = Math.max(this.shakeAmt, n); },
  text(x, y, z, str, cls = '') { if (this.floats.length > 46) return; const el = document.createElement('div'); el.className = 'float-text ' + cls; el.innerHTML = str; this.layer.appendChild(el); this.floats.push({ el, x, y, z, t: 0 }); },
  hpBegin() { this.hn = 0; }, hp(x, y, z, w, ratio, team = 0, ghost = 0) { if (this.hn >= 420) return; const i = this.hn++; this.ha.setXYZW(i, x, y, z, w); this.hb.setXYZW(i, clamp(ratio, 0, 1), team, ghost, 0); }, hpEnd() { this.hm.geometry.instanceCount = this.hn; this.hm.visible = this.hn > 0; this.ha.needsUpdate = this.hb.needsUpdate = true; },
  pjBegin() { for (const k in this.proj) this.proj[k].count = 0; }, pj(kind, x, y, z, dx, dy, dz, s = 1) { const m = this.proj[kind]; if (!m || m.count >= 90) return; const o = this.o3; o.position.set(x, y, z); o.scale.setScalar(s); this.v.set(x + dx, y + dy, z + dz); o.lookAt(this.v); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); }, pjEnd() { for (const k in this.proj) if (this.proj[k].count) this.proj[k].instanceMatrix.needsUpdate = true; },
  clear() { this.P.length = 0; this.D.length = 0; for (const r of this.rings) { this.scene.remove(r.m); r.m.material.dispose(); } this.rings = []; for (const f of this.floats) f.el.remove(); this.floats = []; },
  update(dt, W, H) {
    let n = 0; const P = this.P;
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.life) P.splice(i, 1); }
    for (const p of P) { const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vz *= d; p.vy = p.vy * (p.g ? 1 : d) - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.04 && p.g) { p.y = 0.04; p.vy *= -0.35; } p.rot += p.vr * dt; const t = p.t / p.life, s = lerp(p.s0, p.s1, p.kind === 1 ? Math.sqrt(t) : t), a = p.a * (p.kind === 1 ? Math.min(1, t * 8) * (1 - t) : 1 - t * t), c = p.c, e = p.c1 || c; this.pa.setXYZW(n, p.x, p.y, p.z, s); this.pc.setXYZW(n, lerp(c[0], e[0], t), lerp(c[1], e[1], t), lerp(c[2], e[2], t), a); this.pk.setXYZW(n, p.rot, p.kind, p.solid, p.st); n++; }
    this.pm.geometry.instanceCount = n; this.pm.visible = n > 0; this.pa.needsUpdate = this.pc.needsUpdate = this.pk.needsUpdate = true;
    const D = this.D, o = this.o3; for (let i = D.length - 1; i >= 0; i--) { D[i].t += dt; if (D[i].t > D[i].life) D.splice(i, 1); }
    D.forEach((p, i) => { p.vy -= 15 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.s * 0.4 && Math.max(Math.abs(p.x), Math.abs(p.z)) < 24) { p.y = p.s * 0.4; p.vy *= -0.32; p.vx *= 0.6; p.vz *= 0.6; p.wx *= 0.5; p.wy *= 0.5; } p.rx += p.wx * dt; p.ry += p.wy * dt; const s = p.s * Math.min(1, (p.life - p.t) * 3); o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx, p.ry, 0); o.scale.set(s, s * p.sy, s); o.updateMatrix(); this.dm.setMatrixAt(i, o.matrix); this.dm.setColorAt(i, this.c3.set(p.c)); }); this.dm.count = D.length; if (D.length) { this.dm.instanceMatrix.needsUpdate = true; this.dm.instanceColor.needsUpdate = true; }
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.t += dt; const t = r.t / r.life; if (t >= 1) { this.scene.remove(r.m); r.m.material.dispose(); this.rings.splice(i, 1); continue; } const s = lerp(r.r0, r.r1, 1 - (1 - t) * (1 - t)); r.m.scale.set(s, 1, s); r.m.material.uniforms.uA.value = 1 - t; }
    for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t += dt; if (b.t > b.life) { this.scene.remove(b.G); b.G.children.forEach(m => m.geometry.dispose()); b.mat.dispose(); this.bolts.splice(i, 1); } else { b.mat.opacity = Math.random() < 0.25 ? 0.25 : 1 - b.t / b.life; } }
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.t += dt; if (f.t > 1.25) { f.el.remove(); this.floats.splice(i, 1); continue; } this.v.set(f.x, f.y + f.t * 1.3, f.z).project(this.cam); f.el.style.transform = `translate(${((this.v.x * 0.5 + 0.5) * W).toFixed(1)}px,${((-this.v.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%,-50%) scale(${f.t < 0.12 ? 0.6 + f.t * 5 : f.t > 0.95 ? Math.max(0, 1 - (f.t - 0.95) * 2) : 1.1})`; f.el.style.opacity = f.t > 0.9 ? 1 - (f.t - 0.9) / 0.35 : 1; }
    this.shakeAmt *= Math.pow(0.0025, dt); if (this.shakeAmt < 0.02) this.shakeAmt = 0;
  },
};
