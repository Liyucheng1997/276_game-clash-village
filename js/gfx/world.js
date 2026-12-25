// ============ 浮岛世界：地形、草地、云海、瀑布、昼夜与地貌 ============
const HALF = GRID / 2;
const BIOMES = {
  grass:  { name: '翠风岛', a: 0x7cab45, b: 0x4c8a41, c: 0xabc25a, dirt: 0xb08050, rock: 0x9a8f88, rock2: 0x6f625f, water: 0x35b8d8, leaf: 0xffffff, fog: 0xbfe0f5, trees: ['tree1', 'tree2', 'tree2'], grass: 1 },
  autumn: { name: '枫火岛', a: 0xb39a4c, b: 0x9c7238, c: 0xccb264, dirt: 0x85593c, rock: 0x9c8878, rock2: 0x6e5548, water: 0x3a9fc0, leaf: 0xff9a4a, fog: 0xffdcb8, trees: ['tree1', 'tree1', 'tree2'], grass: 0.9 },
  snow:   { name: '霜脊岛', a: 0xa9bcd2, b: 0x86a0c0, c: 0xc3d1e0, dirt: 0x64738f, rock: 0x8898b4, rock2: 0x55647f, water: 0x7fd8ff, leaf: 0x9fc4e0, stone: 0xb9cbe6, fog: 0xd3e6f8, trees: ['tree2'], grass: 0.25 },
  ember:  { name: '焦炎岛', a: 0x6a4a48, b: 0x4a3440, c: 0x8c5c4c, dirt: 0x3a2a30, rock: 0x584650, rock2: 0x352a36, water: 0xff6a20, leaf: 0x9a5a50, stone: 0x80605e, fog: 0xf0a888, trees: ['rock', 'tree2'], grass: 0.35 },
};
const MOODS = {
  day:   { sun: 0xfff0d0, sunI: 3.5, dir: [-0.42, 1, 0.28], sky: 0xbfe2ff, gnd: 0x86a05a, hemi: 1.05, env: 0.55, night: 0, cloudHi: 0xffffff, cloudLo: 0xa9c9ec, sea: 0x8fc4ee, fogK: 1, exp: 1.0, bloom: 0.16, rim: 0.3 },
  dusk:  { sun: 0xffb070, sunI: 3.2, dir: [-0.8, 0.62, 0.3], sky: 0xffc9b0, gnd: 0x80604a, hemi: 0.85, env: 0.45, night: 0.45, cloudHi: 0xffd9b8, cloudLo: 0xb98ab8, sea: 0xe8a08c, fogK: 1, exp: 1.02, bloom: 0.3, rim: 0.45 },
  night: { sun: 0x9db8ff, sunI: 1.5, dir: [-0.35, 1, 0.45], sky: 0x5a74c8, gnd: 0x2c3a58, hemi: 0.95, env: 0.24, night: 1, cloudHi: 0x8aa0e0, cloudLo: 0x2c3a78, sea: 0x26346c, fogK: 0.3, exp: 1.08, bloom: 0.5, rim: 0.55 },
  blood: { sun: 0xff8f8a, sunI: 1.75, dir: [0.45, 0.95, -0.15], sky: 0x9a5a90, gnd: 0x40243c, hemi: 0.95, env: 0.24, night: 1, cloudHi: 0xe0788a, cloudLo: 0x4a1e4c, sea: 0x5a1f44, fogK: 0.35, exp: 1.08, bloom: 0.55, rim: 0.6 },
};

const World = {
  u: { uMask: { value: null }, uZone: { value: null }, uZoneOn: { value: 0 }, uGrid: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uD: { value: new THREE.Color() }, uGrassK: { value: 1 } },
  wu: { uTime: null, uCol: { value: new THREE.Color() }, uHot: { value: 0 }, uLight: { value: 1 } },
  cu: { uTime: null, uHi: { value: new THREE.Color() }, uLo: { value: new THREE.Color() }, uSea: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uL: { value: new THREE.Vector3(0, 1, 0) } },
  cur: null, mood: 'day', biome: 'grass',

  edge(a) { // 岛屿轮廓：圆角方形 + 起伏
    const c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = 60;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, qx = Math.abs(c * m) - 15.5, qz = Math.abs(s * m) - 15.5; const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 9.4; d > 0 ? hi = m : lo = m; }
    return lo + Math.sin(a * 5 + 1) * 0.6 + Math.sin(a * 11 + 2) * 0.4 + Math.sin(a * 23) * 0.22;
  },
  hAt(x, z) { // 可玩区域是平的，边缘有小丘
    const o = Math.max(Math.abs(x), Math.abs(z)) - 20.9; if (o <= 0) return 0;
    const e = this.edge(Math.atan2(z, x)) - Math.hypot(x, z), hill = smooth(0, 1.6, o) * smooth(0, 2.2, e);
    const inPond = 1 - smooth(1.6, 3.4, Math.hypot((x - 23.6) * 0.9, (z - 7.5) * 0.75));
    return hill * (0.35 + 0.45 * Math.sin(x * 0.7) * Math.cos(z * 0.6) + 0.2 * Math.sin(x * 1.9 + z)) * (1 - inPond) - inPond * 0.35;
  },

  init(scene, renderer, q) {
    this.scene = scene; this.q = q; this.wu.uTime = GFX.u.uTime; this.cu.uTime = GFX.u.uTime;
    this.root = new THREE.Group(); scene.add(this.root);
    // 灯光
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 5; c.far = 130;
    this.sun.shadow.mapSize.setScalar(q.shadow); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.045; this.sun.shadow.radius = 2.2; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(this.hemi);
    // 环境反射：用渐变小天空烘一张
    const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.95,.93,.88),vec3(.35,.62,1.),smoothstep(0.,.8,h));c=mix(vec3(.42,.5,.3),c,smoothstep(-.12,.06,h));c+=vec3(5.,4.4,3.4)*smoothstep(.93,.99,dot(p,normalize(vec3(-.5,.8,.4))));c+=vec3(1.6)*smoothstep(.8,.95,dot(p,normalize(vec3(.8,.3,.6))));gl_FragColor=vec4(c,1.);}' })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; scene.fog = new THREE.Fog(0xffffff, 95, 260);

    // 地面遮罩：R 泥地 G 石径 B 焦痕
    this.maskC = document.createElement('canvas'); this.maskC.width = this.maskC.height = 1024; this.maskX = this.maskC.getContext('2d'); this.maskX.fillStyle = '#000'; this.maskX.fillRect(0, 0, 1024, 1024);
    this.maskT = new THREE.CanvasTexture(this.maskC); this.maskT.flipY = false; this.maskT.colorSpace = THREE.NoColorSpace; this.u.uMask.value = this.maskT;
    this.zoneD = new Uint8Array(GRID * GRID * 4); this.zoneT = new THREE.DataTexture(this.zoneD, GRID, GRID); this.zoneT.magFilter = THREE.LinearFilter; this.zoneT.minFilter = THREE.LinearFilter; this.u.uZone.value = this.zoneT;
    this.buildGround(); this.buildCliffs(); this.buildGrass(); this.buildWater(); this.buildClouds(); this.buildFlora(); this.buildFar(); this.buildDock();
    this.setBiome('grass'); this.setMood('day', true);
  },

  groundGLSL: `
    uniform sampler2D uMask; uniform vec3 uA,uB,uC,uD;
    vec3 groundCol(vec2 p, out float dirt){
      vec2 uv=p/64.+.5; vec4 m=texture2D(uMask,uv);
      float n=fbm2(p*.16), n2=fbm2(p*.55+9.), n3=vn2(p*3.1);
      vec3 g=mix(uA,uB,smoothstep(.34,.62,n)); g=mix(g,uC,smoothstep(.5,.72,n2)*.42);
      g*=.93+.14*n3;
      vec2 t=floor(p*.5); float chk=mod(t.x+t.y,2.); if(abs(p.x)<20.&&abs(p.y)<20.) g*=1.+chk*.035;
      float d=smoothstep(.28,.62,m.r+(n3-.5)*.32+(n2-.5)*.4); dirt=max(d,m.g);
      vec3 dc=uD*(.8+.35*n3)*(.88+.3*n2); dc=mix(dc,uD*1.32,smoothstep(.62,.7,vn2(p*7.))*.35);
      g=mix(g,dc,d);
      g=mix(g,vec3(.045,.035,.04),m.b*.72*smoothstep(.1,.5,n3*.5+m.b*.6));
      return g; }`,

  buildGround() {
    const R = 46, A = 220, pos = [], idx = []; pos.push(0, 0, 0);
    for (let r = 1; r <= R; r++) for (let i = 0; i < A; i++) { const a = i / A * TAU, k = Math.pow(r / R, 0.85), d = this.edge(a) * k, x = Math.cos(a) * d, z = Math.sin(a) * d; pos.push(x, this.hAt(x, z), z); }
    for (let i = 0; i < A; i++) idx.push(0, 1 + (i + 1) % A, 1 + i); for (let r = 0; r < R - 1; r++) for (let i = 0; i < A; i++) { const a = 1 + r * A + i, b = 1 + r * A + (i + 1) % A, c = a + A, d = b + A; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.35 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, GFX.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime,uZoneOn,uGrid; uniform sampler2D uZone;' + GFX.noiseGLSL + this.groundGLSL)
        .replace('#include <color_fragment>', 'float dirt; vec3 gc=groundCol(vW.xz,dirt); diffuseColor.rgb=gc;')
        .replace('#include <opaque_fragment>', `
          vec2 gp=vW.xz+20.; bool inside=gp.x>0.&&gp.y>0.&&gp.x<40.&&gp.y<40.;
          if(inside&&uGrid>0.){ vec2 f=abs(fract(gp)-.5); float l=smoothstep(.455,.49,max(f.x,f.y)); outgoingLight=mix(outgoingLight,vec3(1.),l*uGrid*.32); }
          if(inside&&uZoneOn>0.){ float z=texture2D(uZone,gp/40.).r; float body=smoothstep(.45,.55,z), rim=smoothstep(.3,.48,z)*(1.-smoothstep(.52,.72,z));
            float st=smoothstep(.42,.5,abs(fract((gp.x+gp.y)*.5-uTime*.15)-.5)); outgoingLight=mix(outgoingLight,vec3(1.,.16,.1),(body*(.13+st*.09)+rim*.75)*uZoneOn); }
          #include <opaque_fragment>`);
    };
    this.ground = new THREE.Mesh(g, m); this.ground.receiveShadow = true; this.root.add(this.ground);
  },

  buildCliffs() {
    const lv = [[0, 1], [-0.35, 1.012], [-1.0, 0.985], [-2.2, 0.965], [-3.6, 0.9], [-5.4, 0.86], [-7.5, 0.74], [-10, 0.6], [-13, 0.4], [-17, 0.12]], A = 220, pos = [], col = [], mat = [], idx = [], q = rng(5);
    const c1 = new THREE.Color(0x8a6442), c2 = new THREE.Color(0x8f8580), c3 = new THREE.Color(0x635866);
    lv.forEach(([y, k], r) => { for (let i = 0; i < A; i++) { const a = i / A * TAU, n = r > 1 ? (Math.sin(a * 17 + r * 2) * 0.5 + Math.sin(a * 41 + r) * 0.35 + (q() - 0.5) * 0.7) : 0, d = this.edge(a) * k + n * 0.85, hy = r === 0 ? this.hAt(Math.cos(a) * d, Math.sin(a) * d) : 0; pos.push(Math.cos(a) * d, y + hy + (r > 1 ? n * 0.4 : 0), Math.sin(a) * d); const c = (r < 2 ? c1.clone() : c2.clone().lerp(c3, clamp((r - 2) / 6, 0, 1))).multiplyScalar(0.85 + q() * 0.3 - (r % 2) * 0.1); col.push(c.r, c.g, c.b); mat.push(0.95, 0, 0, 0); } });
    for (let r = 0; r < lv.length - 1; r++) for (let i = 0; i < A; i++) { const a = r * A + i, b = r * A + (i + 1) % A, c = a + A, d = b + A; idx.push(a, b, c, b, d, c); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 4)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
    this.cliffMat = GFX.makeMaterial({ wspace: true }); const m = new THREE.Mesh(g, this.cliffMat); m.receiveShadow = true; this.root.add(m);
    // 岩柱
    const spots = []; for (let i = 0; i < 230; i++) { const a = q() * TAU, y = -0.7 - q() * q() * 9, k = lerp(0.99, 0.62, clamp(-y / 11, 0, 1)), d = this.edge(a) * k, s = 0.6 + q() * 1.35; spots.push([Math.cos(a) * d, y - 0.7, Math.sin(a) * d, s, q() * 6, s * (0.8 + q() * 0.7)]); }
    this.crags = this.instances('crag', spots, GFX.mats.world);
  },
  instances(name, spots, mat, o = {}) {
    if (!spots.length) return null; const m = new THREE.InstancedMesh(Models.nature(name, o.seed || 1), mat || GFX.mats.solid, spots.length), d = new THREE.Object3D();
    spots.forEach(([x, y, z, s, ry, sy], i) => { d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.set(s, sy || s, s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = o.cast ?? true; m.receiveShadow = true; m.frustumCulled = false; this.root.add(m); if (o.sway) m.customDepthMaterial = GFX.mats.swayDepth; return m;
  },

  buildGrass() {
    const n = this.q.grass, bl = 5, pos = [], tip = [], idx = [], q = rng(11);
    for (let b = 0; b < bl; b++) { const a = q() * TAU, r = q() * 0.13, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.13 + q() * 0.13, w = 0.028, lx = (q() - 0.5) * 0.14, lz = (q() - 0.5) * 0.14, ca = Math.cos(a * 3), sa = Math.sin(a * 3), i = pos.length / 3; pos.push(x - ca * w, 0, z - sa * w, x + ca * w, 0, z + sa * w, x - ca * w * 0.6 + lx * 0.4, h * 0.6, z - sa * w * 0.6 + lz * 0.4, x + ca * w * 0.6 + lx * 0.4, h * 0.6, z + sa * w * 0.6 + lz * 0.4, x + lx, h, z + lz); tip.push(0, 0, 0.6, 0.6, 1); idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const off = new Float32Array(n * 4); for (let i = 0; i < n; i++) { let x, z, a, d; do { x = (q() - 0.5) * 54; z = (q() - 0.5) * 54; a = Math.atan2(z, x); d = Math.hypot(x, z); } while (d > this.edge(a) - 0.3 || (Math.hypot((x - 23.6) * 0.9, (z - 7.5) * 0.75) < 2.8 && x > 20.8)); off.set([x, this.hAt(x, z) - 0.01, z, 0.75 + q() * 0.75], i * 4); }
    g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = n;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, GFX.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tip; attribute vec4 off; varying vec3 vG; varying float vTip; uniform float uTime,uGrassK;' + GFX.noiseGLSL + this.groundGLSL)
        .replace('#include <begin_vertex>', `float dirt; vec3 gc=groundCol(off.xz,dirt); float cl=vn2(off.xz*.45+3.); float s=off.w*(1.-smoothstep(.05,.4,dirt))*uGrassK*(.55+.9*cl); vG=gc*mix(.86,1.26,tip); vTip=tip;
          float w=sin(uTime*1.7+off.x*.55+off.z*.4)+.5*sin(uTime*3.1+off.x*1.7);
          vec3 transformed=position*s+off.xyz; transformed.x+=w*.045*tip*s; transformed.z+=w*.03*tip*s;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); ');
    };
    this.grass = new THREE.Mesh(g, m); this.grass.frustumCulled = false; this.grass.receiveShadow = true; this.root.add(this.grass);
  },

  buildWater() {
    const wm = new THREE.ShaderMaterial({ transparent: true, uniforms: this.wu, vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;varying vec3 w;uniform float uTime,uHot,uLight;uniform vec3 uCol;${GFX.noiseGLSL}
      void main(){float r=length(v-.5)*2.;vec2 p=w.xz*1.3;float n=vn2(p+vec2(uTime*.5,0.))*.6+vn2(p*2.1-vec2(uTime*.7,uTime*.2))*.4;vec3 c=mix(uCol*.55,uCol,n);c=mix(c,vec3(1.)*mix(1.,1.8,uHot),smoothstep(.66,.74,n)*.7);c=mix(c,vec3(1.),smoothstep(.8,.97,r+n*.12)*.75*(1.-uHot));gl_FragColor=vec4(c*uLight*(1.+uHot*.9),1.-smoothstep(.94,1.,r));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const p = new THREE.CircleGeometry(1, 48); p.rotateX(-Math.PI / 2); p.scale(3.1, 1, 3.6); p.translate(24.0, -0.1, 7.5); this.root.add(new THREE.Mesh(p, wm));
    // 瀑布
    const N = 26, pos = [], uv = [], idx = [], ex = this.edge(Math.atan2(7.5, 25)) * Math.cos(Math.atan2(7.5, 25)); this.fallAt = [ex, 7.5];
    for (let i = 0; i <= N; i++) { const t = i / N, x = ex - 1.6 + Math.min(1.8, t * 9) + Math.sqrt(Math.max(0, t - 0.15)) * 1.5, y = -0.08 - Math.pow(Math.max(0, t - 0.13), 1.55) * 17, w = 1.25 + t * 0.5; for (let j = 0; j <= 6; j++) { const u = j / 6; pos.push(x - Math.abs(u - 0.5) * 0.5, y, 7.5 + (u - 0.5) * 2 * w); uv.push(u, t); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.root.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: this.wu, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float uTime,uHot,uLight;uniform vec3 uCol;${GFX.noiseGLSL}
      void main(){float n=vn2(vec2(v.x*13.,v.y*7.-uTime*3.2))*.6+vn2(vec2(v.x*29.,v.y*12.-uTime*4.6))*.4;vec3 c=mix(uCol*.75,mix(vec3(1.),vec3(1.8,1.3,.6),uHot),smoothstep(.35,.7,n+v.y*.25));float e=smoothstep(0.,.13,v.x+n*.08-.04)*smoothstep(1.,.87,v.x-n*.08+.04);gl_FragColor=vec4(c*uLight*(1.+uHot*.8),e*(.95-smoothstep(.55,1.,v.y)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })));
  },

  buildClouds() {
    const sea = new THREE.Mesh(new THREE.CircleGeometry(300, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.cu, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 w;uniform float uTime;uniform vec3 uHi,uLo,uSea,uFog;${GFX.noiseGLSL}
      void main(){vec2 p=w.xz*.028;vec2 q=vec2(fbm2(p+uTime*.008),fbm2(p*1.3+4.-uTime*.006));float n=fbm2(p*1.5+q*1.7+uTime*.01);float n2=fbm2(p*1.5+q*1.7+uTime*.01+vec2(.05,-.04));float l=clamp((n-n2)*7.+.5,0.,1.);
      vec3 c=mix(uSea,mix(uLo,uHi,l),smoothstep(.32,.62,n));c=mix(c,uFog,smoothstep(60.,240.,length(w.xz)));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    sea.position.y = -19; this.scene.add(sea); this.sea = sea;
    const q = rng(77), n = this.q.puffs, g = new THREE.IcosahedronGeometry(1, 3), m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.cu, vertexShader: `varying vec3 vN,vV;varying float vH;uniform float uTime;${GFX.noiseGLSL}
      void main(){vec3 c=instanceMatrix[3].xyz;c.x+=sin(uTime*.05+c.z)*1.4;vec3 p=position*(1.+.3*(vn3(position*1.8+c)-.5));vec4 w=vec4(mat3(instanceMatrix)*p+c,1.);vN=normalize(position+(vn3(position*2.4+c)-.5)*.5);vV=normalize(cameraPosition-w.xyz);vH=position.y;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 vN,vV;varying float vH;uniform vec3 uHi,uLo,uL;
      void main(){float d=dot(vN,uL)*.5+.5;vec3 c=mix(uLo,uHi,smoothstep(.25,.85,d*.75+vH*.2+.1));float a=smoothstep(.02,.62,dot(vN,vV));gl_FragColor=vec4(c,a*.8);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), n), d = new THREE.Object3D(); let i = 0;
    while (i < n) { const a = q() * TAU, near = q() < 0.62, R = near ? 25 + q() * 10 : 42 + q() * 60, x = Math.cos(a) * R, z = Math.sin(a) * R, y = near ? -9.5 - q() * 6 : -13 - q() * 5, S0 = near ? 2.4 + q() * 2 : 3.6 + q() * 4, k = 5 + Math.floor(q() * 4); for (let j = 0; j < k && i < n; j++, i++) { d.position.set(x + (q() - 0.5) * S0 * 3.2, y + q() * S0 * 0.4, z + (q() - 0.5) * S0 * 2); const s = S0 * (0.5 + q() * 0.65); d.scale.set(s * 1.25, s * 0.68, s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } }
    m.frustumCulled = false; m.renderOrder = 2; this.scene.add(m); this.puffs = m;
  },

  buildFlora() {
    this.flora = {};
    for (const [key, B] of Object.entries(BIOMES)) {
      const q = rng(key.length * 91), t = {}, grp = []; const keep = this.root; const G = new THREE.Group(); this.root = G;
      for (let i = 0; i < 900 && grp.length < 215; i++) { const a = q() * TAU, e = this.edge(a), d = e - 0.7 - q() * 7, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < 21.6) continue; if (Math.hypot(x - 23.8, z - 7.5) < 4.6 || (z > 20 && Math.abs(x + 9) < 4)) continue; const front = x + z > 12; if (front && q() < 0.5) continue; if (grp.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.15)) continue; grp.push([x, z]); const kind = front && q() < 0.62 ? 'bush' : B.trees[Math.floor(q() * B.trees.length)], sd = kind === 'bush' || kind === 'rock' ? 1 : 1 + Math.floor(q() * 3); (t[kind + ':' + sd] ||= []).push([x, this.hAt(x, z) - 0.04, z, (kind === 'bush' ? 0.9 : kind === 'rock' ? 0.9 : 0.95) + q() * 0.6, q() * 6]); }
      if (key === 'grass' || key === 'autumn') { const fl = []; for (let i = 0; i < 260; i++) { const cx = (q() - 0.5) * 46, cz = (q() - 0.5) * 46; for (let j = 0; j < 4; j++) { const x = cx + (q() - 0.5) * 1.4, z = cz + (q() - 0.5) * 1.4; if (Math.hypot(x, z) < this.edge(Math.atan2(z, x)) - 0.6) fl.push([x, this.hAt(x, z), z, 0.8 + q() * 0.5, q() * 6]); } } this.flowers ||= {}; const m = this.instances('flower', fl, null, { cast: false, sway: 1 }); const cs = [0xfff4d8, 0xffd05a, 0xff8fb0, 0xc9a2ff]; for (let i = 0; i < fl.length; i++) m.setColorAt(i, new THREE.Color(cs[Math.floor(i / 9) % 4])); this.flowers[key] = { m, fl }; }
      const pb = []; for (let i = 0; i < 110; i++) { const a = q() * TAU, d = 20 + q() * 9; if (d < this.edge(a) - 0.5) pb.push([Math.cos(a) * d, this.hAt(Math.cos(a) * d, Math.sin(a) * d), Math.sin(a) * d, 0.6 + q() * 1.5, q() * 6]); } this.instances('pebble', pb);
      for (const kk in t) { const [kind, sd] = kk.split(':'), m = this.instances(kind, t[kk], null, { seed: +sd, sway: 1 }), c = new THREE.Color(kind === 'rock' ? B.stone || 0xffffff : B.leaf); for (let i = 0; i < t[kk].length; i++) m.setColorAt(i, c.clone().multiplyScalar(0.85 + q() * 0.3)); }
      this.root = keep; G.visible = false; this.root.add(G); this.flora[key] = G;
    }
  },
  buildFar() {
    const q = rng(33); this.far = new THREE.Group();
    [[-62, -6, -50, 1.5], [-20, -3, -78, 1.15], [48, -5, -66, 1.3], [-84, -4, 4, 1.1], [80, -7, -14, 1.2], [-52, -9, 46, 0.8], [60, -11, 34, 0.75]].forEach(([x, y, z, s], i) => {
      const k = new Kit(i + 50); k.lathe([[0, -9], [1.2, -7], [2.6, -4.4], [4.4, -2.2], [5.8, -0.6], [6.1, 0], [5.6, 0.35], [0, 0.55]], S.stoneD, 0, 0, 0, { n: 14, top: S.leaf, j: 0 }); for (let j = 0; j < 12; j++) { const a = q() * TAU, r = 4 + q() * 1.8; k.rock(0.8 + q() * 0.8, S.stoneD, Math.cos(a) * r, -1.6 - q() * 2, Math.sin(a) * r, { s: [1, 1.8, 1], top: S.stone }); }
      for (let j = 0; j < 15; j++) { const a = q() * TAU, r = q() * 4.8; k.push(Math.cos(a) * r, 0.4, Math.sin(a) * r, q() * 6, 0, 0, 0.8 + q() * 0.6); NM[q() < 0.6 ? 'tree2' : 'tree1'](k); k.pop(); }
      if (i % 2 === 0) { k.push(0, 0.4, 0, 0.6); k.masonry(1.5, 2.6, 1.5, S.stone, 0, 0, 0); k.hip(2, 2, 1.6, i % 4 ? S.terra : S.royal, 0, 2.6, 0); k.window(0.4, 0.6, 0, 1.4, 0.78); k.pop(); }
      const m = new THREE.Mesh(k.geometry(), GFX.mats.solid); m.position.set(x, y, z); m.scale.setScalar(s); m.userData.y = y; m.userData.p = i; this.far.add(m);
    }); this.scene.add(this.far);
  },
  buildDock() { // 空港：码头 + 飞空艇（点击开启远征）
    const k = new Kit(8); for (let i = 0; i < 12; i++) k.box(2.3, 0.09, 0.42, S.wood, (k.r() - 0.5) * 0.12, 0.2, 21.4 + i * 0.47, { b: 0.02, j: 0.3 }); for (const x of [-1, 1]) { k.box(0.14, 0.14, 5.7, S.woodD, x, 0.08, 24); for (let i = 0; i < 4; i++) { k.cyl(0.09, 0.11, 1.0, S.woodD, x * 1.08, 0.05, 21.6 + i * 1.65, { n: 8 }); if (i < 3) k.tube([[x * 1.08, 0.95, 21.6 + i * 1.65], [x * 1.08, 0.74, 22.4 + i * 1.65], [x * 1.08, 0.95, 23.25 + i * 1.65]], 0.025, S.rope); } k.beam([x * 0.9, 0.05, 25.6], [x * 0.5, -2.6, 23.6], 0.14, S.woodD); }
    k.crate(-0.7, 0.28, 22.2, 1, 0.3).crate(-0.6, 0.7, 22.2, 0.8, 0.7).barrel(0.75, 0.28, 22.6, 1); k.push(1.9, 0, 21.4).cyl(0.07, 0.09, 1.9, S.woodD, 0, 0, 0, { n: 8 }).box(1.3, 0.42, 0.08, S.wood, 0, 1.4, 0.03, { rz: 0.05 }).slab([[0.6, 0], [0.95, 0.21], [0.6, 0.42]], 0.06, S.wood, 0, 1.42, 0.03).pop(); for (const x of [-1.08, 1.08]) k.sph(0.12, S.lamp, x, 1.18, 26.5, { n: 9 });
    this.dock = new THREE.Group(); const d = new THREE.Mesh(k.geometry(), GFX.mats.solid); d.castShadow = d.receiveShadow = true; this.dock.add(d); this.dock.position.x = -9; this.root.add(this.dock);
    this.ship = new THREE.Group(); const h = new THREE.Mesh(Models.nature('airship'), GFX.mats.solid); h.castShadow = true; this.prop = new THREE.Mesh(Models.nature('prop'), GFX.mats.solid); this.prop.position.set(0, 0.3, -2.45); this.ship.add(h, this.prop); this.ship.scale.setScalar(1.15); this.ship.position.set(-12.6, 0.1, 27.6); this.ship.rotation.y = 0.25; this.ship.userData.ship = true; this.root.add(this.ship);
  },

  setBiome(key) {
    const B = BIOMES[key] || BIOMES.grass; this.biome = key; this.u.uA.value.set(B.a); this.u.uB.value.set(B.b); this.u.uC.value.set(B.c); this.u.uD.value.set(B.dirt); this.u.uGrassK.value = B.grass; this.wu.uCol.value.set(B.water); this.wu.uHot.value = key === 'ember' ? 1 : 0; GFX.mats.nature.color.set(B.leaf); GFX.mats.stone.color.set(B.stone || 0xffffff);
    this.cliffMat.color.set(B.rock).multiplyScalar(1.7); this.crags.material = this.cragMat ||= GFX.makeMaterial({ wspace: true }); this.cragMat.color.set(B.rock).multiplyScalar(1.7); for (const k in this.flora) this.flora[k].visible = k === key; this.applyMood();
  },
  setMood(key, now) { this.mood = key; const M = MOODS[key]; const t = { sunI: M.sunI, hemi: M.hemi, env: M.env, night: M.night, exp: M.exp, bloom: M.bloom, rim: M.rim, dir: new THREE.Vector3(...M.dir).normalize() }; for (const c of ['sun', 'sky', 'gnd', 'cloudHi', 'cloudLo', 'sea']) t[c] = new THREE.Color(M[c]); t.fogMood = M.fogK; this.tgt = t; if (now || !this.cur) { this.cur = { ...t, dir: t.dir.clone() }; for (const c of ['sun', 'sky', 'gnd', 'cloudHi', 'cloudLo', 'sea']) this.cur[c] = t[c].clone(); this.applyMood(); } },
  applyMood() {
    const c = this.cur; if (!c) return; this.sun.color.copy(c.sun); this.sun.intensity = c.sunI; this.sun.position.copy(c.dir).multiplyScalar(70); this.hemi.color.copy(c.sky); this.hemi.groundColor.copy(c.gnd); this.hemi.intensity = c.hemi; this.scene.environmentIntensity = c.env / 0.55; GFX.u.uNight.value = c.night; GFX.u.uRimAmt.value = c.rim; GFX.u.uRim.value.copy(c.sky);
    this.cu.uHi.value.copy(c.cloudHi); this.cu.uLo.value.copy(c.cloudLo); this.cu.uSea.value.copy(c.sea); const f = new THREE.Color(BIOMES[this.biome].fog).lerp(c.cloudLo, 1 - c.fogMood); this.cu.uFog.value.copy(f); this.scene.fog.color.copy(f); this.scene.background = f; this.cu.uL.value.copy(c.dir); this.wu.uLight.value = lerp(1, 0.42, c.night);
  },
  update(dt, t) {
    const c = this.cur, g = this.tgt, k = 1 - Math.exp(-dt * 1.1); if (Math.abs(c.night - g.night) + Math.abs(c.sunI - g.sunI) + c.dir.distanceTo(g.dir) > 0.002) { for (const n of ['sunI', 'hemi', 'env', 'night', 'exp', 'bloom', 'rim', 'fogMood']) c[n] = lerp(c[n], g[n], k); for (const n of ['sun', 'sky', 'gnd', 'cloudHi', 'cloudLo', 'sea']) c[n].lerp(g[n], k); c.dir.lerp(g.dir, k).normalize(); this.applyMood(); }
    this.ship.position.y = 0.15 + Math.sin(t * 0.9) * 0.14; this.ship.rotation.z = Math.sin(t * 0.7) * 0.025; this.prop.rotation.z = t * 7; for (const m of this.far.children) m.position.y = m.userData.y + Math.sin(t * 0.3 + m.userData.p) * 0.5;
  },

  // 依据建筑分布重画地面（踩实的泥地、通往大本营的小路、战斗焦痕）
  paint(bs, scorch = []) {
    const x = this.maskX, S1 = 1024 / 64, P = v => (v - HALF + 32) * S1, th = bs.find(b => b.type === 'town_hall'); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.globalCompositeOperation = 'lighter';
    const blob = (cx, cy, r, col) => { const g = x.createRadialGradient(cx, cy, r * 0.45, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
    for (const b of bs) { const s = BUILDINGS[b.type].size, cx = P(b.x + s / 2), cy = P(b.y + s / 2); if (b.type === 'wall') { blob(cx, cy, S1 * 0.95, 'rgba(110,0,0,1)'); continue; } blob(cx, cy, s * S1 * 0.86, 'rgba(215,0,0,1)'); if (th && b !== th && b.type !== 'builder_hut') { const tx = P(th.x + 2), ty = P(th.y + 2); x.strokeStyle = 'rgba(62,0,0,1)'; x.lineWidth = S1 * 0.95; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); (Math.abs(cx - tx) > Math.abs(cy - ty)) ? x.lineTo(tx, cy) : x.lineTo(cx, ty); x.lineTo(tx, ty); x.stroke(); } }
    for (const s of scorch) blob(P(s.x), P(s.y), s.r * S1, 'rgba(0,0,230,1)'); this.maskT.needsUpdate = true;
  },
  scorch(gx, gy, r) { const x = this.maskX, S1 = 16, cx = (gx - HALF + 32) * S1, cy = (gy - HALF + 32) * S1, R = r * S1; x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R); g.addColorStop(0, 'rgba(0,0,190,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2); this.maskT.needsUpdate = true; },
  // 花丛避开建筑
  clearFlowers(occupied) { const F = this.flowers[this.biome]; if (!F) return; const d = new THREE.Object3D(); F.fl.forEach(([x, y, z, s, ry], i) => { const gx = Math.floor(x + HALF), gy = Math.floor(z + HALF); d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.setScalar(occupied(gx, gy) ? 0.0001 : s); d.updateMatrix(); F.m.setMatrixAt(i, d.matrix); }); F.m.instanceMatrix.needsUpdate = true; },
  setZone(grid) { for (let i = 0; i < GRID * GRID; i++) { this.zoneD[i * 4] = grid && !grid[i] ? 255 : 0; this.zoneD[i * 4 + 3] = 255; } this.zoneT.needsUpdate = true; },
};
