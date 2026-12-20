// Foil prints: spring-driven tilt, prismatic foil, glare, parallax photo, flip.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

class Spring {
  constructor(v) { this.v = this.t = v; this.vel = 0; }
  tick(k, d) {
    this.vel = (this.vel + (this.t - this.v) * k) * d;
    this.v += this.vel;
    return Math.abs(this.vel) > .002 || Math.abs(this.t - this.v) > .002;
  }
}

const TILT = matchMedia('(prefers-reduced-motion: reduce)').matches ? 8 : 30;

document.querySelectorAll('.card').forEach(card => {
  const s = {
    rx: new Spring(0), ry: new Spring(0), mx: new Spring(50), my: new Spring(50),
    o: new Spring(0), sc: new Spring(1), f: new Spring(0)
  };
  let raf = 0, k = .09, d = .78, flipped = false;

  const render = () => {
    const px = s.mx.v / 100 - .5, py = s.my.v / 100 - .5, st = card.style;
    st.setProperty('--rx', s.rx.v.toFixed(2) + 'deg');
    st.setProperty('--ry', s.ry.v.toFixed(2) + 'deg');
    st.setProperty('--f', s.f.v.toFixed(2) + 'deg');
    st.setProperty('--mx', s.mx.v.toFixed(2) + '%');
    st.setProperty('--my', s.my.v.toFixed(2) + '%');
    st.setProperty('--px', px.toFixed(4));
    st.setProperty('--py', py.toFixed(4));
    st.setProperty('--o', clamp(s.o.v).toFixed(3));
    st.setProperty('--s', s.sc.v.toFixed(4));
    st.setProperty('--hyp', clamp(Math.hypot(px, py) * 2).toFixed(3));
    st.setProperty('--bgx', (50 + px * 70).toFixed(2) + '%');
    st.setProperty('--bgy', (50 + py * 70).toFixed(2) + '%');
    st.setProperty('--shx', (-s.ry.v * .9).toFixed(1) + 'px');
    st.setProperty('--shy', (14 + s.rx.v * .9 + clamp(s.o.v) * 14).toFixed(1) + 'px');
  };
  const loop = () => {
    let moving = false;
    for (const key in s) {
      const flip = key === 'f';
      if (s[key].tick(flip ? .05 : k, flip ? .8 : d)) moving = true;
    }
    render();
    raf = moving ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  const track = e => {
    const r = card.getBoundingClientRect();
    const x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height);
    s.ry.t = (x - .5) * TILT; s.rx.t = (.5 - y) * TILT;
    s.mx.t = x * 100; s.my.t = y * 100;
    s.o.t = 1; s.sc.t = 1.04;
    kick();
  };

  card.addEventListener('pointerenter', e => { k = .09; d = .78; track(e); });
  card.addEventListener('pointermove', track);
  card.addEventListener('pointerleave', () => {
    k = .045; d = .9; // looser spring on release = wobble back to rest
    s.rx.t = 0; s.ry.t = 0; s.mx.t = 50; s.my.t = 50; s.o.t = 0; s.sc.t = 1;
    kick();
  });
  card.addEventListener('click', () => {
    flipped = !flipped;
    s.f.t = flipped ? 180 : 0;
    s.sc.vel += .04;
    kick();
  });

  render();
});