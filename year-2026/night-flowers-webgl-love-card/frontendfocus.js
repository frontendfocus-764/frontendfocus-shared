const $ = (s) => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3); 
const MESSAGE = "I LOVE U";

[..."I Have Something"].forEach((c) => {
  const s = document.createElement("span");
  s.textContent = c === " " ? "\u00a0" : c;
  s.style.animationDelay = Math.random() * 2.5 + "s";
  $("#intro-title").appendChild(s);
});

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas: $("#gl"),
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
} catch (e) {
  $("#fail").style.display = "grid";
  throw e;
} 
renderer.setClearColor(0, 0); 
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x03060a, 0.045); 
const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
scene.add(new THREE.AmbientLight(0x6688aa, 0.7));
const key = new THREE.PointLight(0xa7ffee, 1.4, 30);
key.position.set(0, 4, 5);
scene.add(key);

const glowTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.9)");
  g.addColorStop(0.3, "rgba(167,255,238,.35)");
  g.addColorStop(1, "rgba(167,255,238,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const stemMat = new THREE.MeshStandardMaterial({
  color: 0x1aaa15,
  roughness: 0.7,
  emissive: 0x0a3a08
});
const leafGeo = new THREE.SphereGeometry(1, 12, 8).scale(0.32, 0.1, 0.12);
const petalGeo = new THREE.SphereGeometry(1, 16, 12);
function addRim(mat) {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
   float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);
   totalEmissiveRadiance+=vec3(.65,1.,.93)*rim*.9;`
    );
  };
  return mat;
}
const petalMats = [
  addRim(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff0a0,
      emissiveIntensity: 0.35,
      roughness: 0.6,
      side: THREE.DoubleSide
    })
  ), 
  addRim(
    new THREE.MeshStandardMaterial({
      color: 0xf2fffb,
      emissive: 0xa7ffee,
      emissiveIntensity: 0.3,
      roughness: 0.6,
      side: THREE.DoubleSide
    })
  )
];
const coreMat = new THREE.MeshStandardMaterial({
  color: 0xffce00,
  emissive: 0xffeb12,
  emissiveIntensity: 0.9
});
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.92, 1, 64),
  new THREE.MeshBasicMaterial({
    color: 0xa7ffee,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  })
);
scene.add(ring);

const flowers = [];
function makeFlower(x, h, bend, delay) {
  const root = new THREE.Group();
  root.position.x = x;
  scene.add(root); 
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, 0, 0],
      [bend, h * 0.4, 0],
      [-bend * 0.5, h * 0.75, 0],
      [bend * 0.3, h, 0]
    ].map((p) => new THREE.Vector3(...p))
  );
  const stem = new THREE.Group();
  root.add(stem); 
  stem.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.04, 6), stemMat));
  [0.3, 0.55].forEach((u, k) => {
    const l = new THREE.Mesh(leafGeo, stemMat);
    l.position.copy(curve.getPoint(u));
    l.position.x += k ? 0.3 : -0.3;
    l.rotation.z = k ? 0.8 : -0.8;
    stem.add(l);
  });
  const top = curve.getPoint(1);
  const head = new THREE.Group(),
    tilt = new THREE.Group();
  tilt.rotation.x = 0.55;
  head.add(tilt);
  root.add(head); 
  const arms = [];
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 6; i++) {
      const piv = new THREE.Group(),
        arm = new THREE.Group(),
        s = 1 - r * 0.15;
      piv.rotation.y = (i / 6) * Math.PI * 2 + (r * Math.PI) / 6;
      piv.add(arm); 
      const m = new THREE.Mesh(petalGeo, petalMats[r]);
      m.scale.set(0.3 * s, 0.75 * s, 0.07);
      m.position.y = 0.75 * s;
      arm.add(m); 
      tilt.add(piv);
      arms.push({ arm, r, i });
    }
  tilt.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), coreMat));
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true
    })
  );
  halo.scale.setScalar(4);
  head.add(halo);
  const f = {
    x,
    pulse: 0,
    top,
    head, 
    update(t, dt, mx) {
      const g = reduce ? 1 : ease((t - delay) / 2.4),
        b = reduce ? 1 : ease((t - delay - 1.6) / 2.2); 
      stem.scale.y = Math.max(g, 0.001);
      head.position.set(top.x, top.y * g, 0); 
      head.scale.setScalar(Math.max(b, 0.001) * (1 + 0.12 * f.pulse)); 
      arms.forEach((a) => {
        a.arm.rotation.x =
          0.25 +
          b * 0.95 +
          a.r * 0.3 +
          f.pulse * 0.25 +
          (reduce ? 0 : Math.sin(t * 1.2 + a.i) * 0.03 * b);
      }); 
      halo.material.opacity = Math.min(1, 0.3 + 0.4 * b + 0.5 * f.pulse);
      root.rotation.z =
        (reduce ? 0 : Math.sin(t * 0.7 + x) * 0.025) - mx * 0.03;
      f.pulse = Math.max(0, f.pulse - dt * 1.2);
    }
  };
  flowers.push(f);
  return f;
}
makeFlower(-2.5, 3.3, 0.35, 0.3);
makeFlower(0.1, 4.3, -0.3, 1.2);
makeFlower(2.6, 3.0, 0.3, 2.1);

const grassU = {
  uTime: { value: 0 },
  uGrow: { value: reduce ? 1 : 0 },
  uSway: { value: reduce ? 0.2 : 1 }
};
const N = 560,
  blade = new THREE.ConeGeometry(0.035, 1, 3, 1, true).translate(0, 0.5, 0); 
const grass = new THREE.InstancedMesh(
  blade,
  new THREE.ShaderMaterial({
    uniforms: grassU,
    side: THREE.DoubleSide,
    vertexShader: `uniform float uTime,uGrow,uSway;varying float vH;
  void main(){vH=position.y;
    vec4 w=instanceMatrix*vec4(position.x,position.y*uGrow,position.z,1.); // uGrow animates blades up from the ground
    w.x+=sin(uTime*1.4+w.x*1.7+w.z)*.09*position.y*uSway;                   // sway scales with height: roots stay planted
    gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying float vH;void main(){vec3 c=mix(vec3(.02,.1,.03),vec3(.1,.67,.08),vH);c+=vec3(0.,.12,.14)*vH*vH*.3;gl_FragColor=vec4(c,1.);}`
  }),
  N
);
const d = new THREE.Object3D();
for (let i = 0; i < N; i++) {
  d.position.set((Math.random() - 0.5) * 13, 0, Math.random() * 4 - 1.5);
  d.rotation.set(0, Math.random() * 6.28, (Math.random() - 0.5) * 0.35);
  d.scale.set(1, 0.5 + Math.random() * 1.1, 1);
  d.updateMatrix();
  grass.setMatrixAt(i, d.matrix);
}
grass.frustumCulled = false;
scene.add(grass);

const FN = 170,
  fp = new Float32Array(FN * 3),
  fph = new Float32Array(FN);
for (let i = 0; i < FN; i++) {
  fp.set(
    [(Math.random() - 0.5) * 12, Math.random() * 5.5, Math.random() * 4 - 2],
    i * 3
  );
  fph[i] = Math.random() * 6.28;
} 
const fg = new THREE.BufferGeometry();
fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
fg.setAttribute("ph", new THREE.BufferAttribute(fph, 1));
const flyU = {
  uTime: { value: 0 },
  uMouse: { value: new THREE.Vector3(99, 99, 0) },
  uPx: { value: 1 },
  uAmt: { value: 0 },
  uWave: { value: new THREE.Vector3(0, 0, 99) }
};
const flies = new THREE.Points(
  fg,
  new THREE.ShaderMaterial({
    uniforms: flyU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute float ph;uniform float uTime,uPx,uAmt;uniform vec3 uMouse,uWave;varying float vA;
  void main(){vec3 p=position;
    p.x+=sin(uTime*.3+ph*3.)*.6;p.y+=sin(uTime*.4+ph*5.)*.4;                     // idle drift
    vec2 dv=p.xy-uMouse.xy;p.xy+=normalize(dv+1e-4)*smoothstep(1.6,0.,length(dv))*1.1; // pointer repel
    float ring=exp(-pow(length(p.xy-uWave.xy)-uWave.z*4.,2.)*2.)*step(uWave.z,2.2);    // travelling wavefront, ~4 units/sec
    p.xy+=normalize(p.xy-uWave.xy+1e-4)*ring*.9;                                      // fireflies get pushed outward as it passes
    vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    float tw=.5+.5*sin(uTime*1.6+ph*7.);vA=(.25+.75*tw)*uAmt+ring;                    // twinkle, plus a flash when hit
    gl_PointSize=(5.+7.*tw+ring*8.)*uPx*(8./-mv.z);}`,
    fragmentShader: `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.65,1.,.93,smoothstep(1.,0.,r)*vA);}`
  })
); 
flies.frustumCulled = false;
scene.add(flies);

function resize() {
  const w = innerWidth,
    h = innerHeight,
    a = w / h,
    dpr = Math.min(devicePixelRatio, 2); 
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  cam.aspect = a;
  cam.userData.z = a < 1.3 ? 9.5 * Math.pow(1.3 / a, 0.7) : 9.5; 
  cam.updateProjectionMatrix();
  flyU.uPx.value = dpr;
}
addEventListener("resize", resize);
resize();

const ndc = new THREE.Vector2(0, 0),
  mouseW = new THREE.Vector3(99, 99, 0),
  ray = new THREE.Raycaster();
function toWorld() {
  ray.setFromCamera(ndc, cam);
  const o = ray.ray.origin,
    dr = ray.ray.direction,
    t = -o.z / dr.z;
  mouseW.set(o.x + dr.x * t, o.y + dr.y * t, 0);
}
let touched = false,
  waveAge = 99;
function point(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  toWorld();
  flyU.uMouse.value.copy(mouseW);
}
addEventListener("pointermove", point);
$("#gl").addEventListener("pointerdown", (e) => {
  point(e);
  let best = flowers[0];
  flowers.forEach((f) => {
    if (Math.abs(f.x - mouseW.x) < Math.abs(best.x - mouseW.x)) best = f;
  });
  best.pulse = 1;
  flowers.forEach((f) => {
    if (f !== best) f.pulse = Math.max(f.pulse, 0.35);
  }); 
  waveAge = 0;
  flyU.uWave.value.set(mouseW.x, mouseW.y, 0);
  ring.position.copy(mouseW);
  ring.position.z = 0.3;
  if (!touched) {
    touched = true;
    $("#hint").style.opacity = 0;
  }
});

let t = 0,
  started = false,
  typed = 0,
  typeTimer = null,
  last = performance.now();
function startTyping() {
  const el = $("#title");
  typed = 1;
  el.textContent = "";
  let i = 0;
  typeTimer = setInterval(
    () => {
      const s = document.createElement("span");
      s.textContent = MESSAGE[i++] === " " ? "\u00a0" : MESSAGE[i - 1];
      el.appendChild(s); 
      if (i >= MESSAGE.length) {
        clearInterval(typeTimer);
        $("#replay").classList.add("show");
      }
    },
    reduce ? 0 : 300
  );
}
function reset() {
  t = 0;
  typed = 0;
  waveAge = 99;
  clearInterval(typeTimer);
  $("#title").textContent = "";
  $("#replay").classList.remove("show");
}
$("#open").addEventListener("click", () => {
  $("#intro").classList.add("gone");
  started = true;
  reset();
});
$("#replay").addEventListener("click", reset);

const look = new THREE.Vector3(0, 2, 0);
renderer.setAnimationLoop(() => {
  const now = performance.now(),
    dt = Math.min(0.05, (now - last) / 1000);
  last = now; 
  if (started) t += dt;
  grassU.uTime.value += dt;
  grassU.uGrow.value = reduce ? 1 : ease(t / 3);
  flyU.uTime.value += dt * (reduce ? 0.3 : 1);
  flyU.uAmt.value = reduce ? 0.7 : ease((t - 2.5) / 3);
  flowers.forEach((f) => f.update(t, dt, ndc.x));
  if (started && !typed && t > (reduce ? 0.5 : 5.2)) startTyping(); 
  if (waveAge < 2.2) {
    waveAge += dt;
    flyU.uWave.value.z = waveAge;
    const k = waveAge / 2.2;
    ring.scale.setScalar(0.2 + waveAge * 4);
    ring.material.opacity = 0.5 * (1 - k) * (1 - k);
  } else {
    flyU.uWave.value.z = 99;
    ring.material.opacity = 0;
  }
  const dolly = reduce ? 0 : (1 - ease(t / 6)) * 3.5,
    px = reduce ? 0 : ndc.x * 0.7,
    py = reduce ? 0 : ndc.y * 0.3;
  cam.position.x += (px - cam.position.x) * 0.04; 
  cam.position.y +=
    (1.9 + py - (reduce ? 0 : (1 - ease(t / 6)) * 0.8) - cam.position.y) * 0.04;
  cam.position.z = cam.userData.z + dolly;
  cam.lookAt(look);
  renderer.render(scene, cam);
});