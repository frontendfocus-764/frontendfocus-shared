(() => {
  const $ = (s) => document.querySelector(s),
    canvas = $("canvas"),
    c = canvas.getContext("2d");
  let seed,
    t,
    inside = false,
    zones = [],
    visited = false,
    heat = 0.82,
    last,
    flight = -1,
    sparks = [],
    lit = {},
    id;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }
  function oval(x, y, w, h, color) {
    for (let j = -h; j <= h; j++) {
      let a = Math.round(w * Math.sqrt(1 - (j * j) / h / h));
      box(x - a, y + j, 2 * a + 1, 1, color);
    }
  }
  function glow(x, y, r, color) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    box(x - r, y - r, 2 * r, 2 * r, g);
  }
  function sky(a, b, h) {
    let g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    box(0, 0, 480, 270, g);
  }
  function zone(x, y, w, h, fn) {
    zones.unshift({ x, y, w, h, fn });
  }
  function hit(e) {
    let b = canvas.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 480) / b.width,
      y = ((e.clientY - b.top) * 270) / b.height;
    return zones.find(
      (a) => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h
    );
  }
  canvas.onpointermove = (e) =>
    (canvas.style.cursor = hit(e) ? "pointer" : "default");
  canvas.onclick = (e) => hit(e)?.fn();
  function scene(isRoom) {
    if (isRoom) visited = true;
    inside = isRoom;
    zones = [];
    $("label").hidden = inside;
    $("button").hidden = !inside;
    $("small").textContent = inside
      ? "Tap the basket for a log · Poke the fire for sparks · Pet the cat"
      : "Tap windows to switch the lights · Tap the center cabin to enter";
  }
  $("button").onclick = () => scene(false);
  const ink = "#151932",
    snow = "#e2edff",
    gold = "#ffda79";
  const firs = new Map();
  function pine(x, y, h) {
    h = Math.round(h);
    let key = x + ":" + h;
    if (!firs.has(key)) {
      const sprite = document.createElement("canvas");
      sprite.width = 2 * h;
      sprite.height = h + 2;
      const ctx = sprite.getContext("2d");
      function strip(u, v, len, color) {
        ctx.fillStyle = color;
        ctx.fillRect(h + u, Math.floor(v), 1, Math.ceil(len));
      }
      let spread = 0.245 + 0.043 * Math.sin(x * 5),
        tiers = h > 65 ? 7 : 5;
      for (let u = -2; u <= 2; u++) strip(u, h * 0.65, h * 0.35, "#38283e");
      for (let i = tiers - 1; i >= 0; i--) {
        let f = i / (tiers - 1),
          top = f * h * 0.6,
          w = Math.round(h * spread * (0.29 + 0.71 * f));
        for (let u = -w; u <= w; u++) {
          let d = Math.abs(u) / w;
          let edge = top + h * (0.19 + 0.13 * f) * Math.pow(d, 0.72);
          let tuft =
            h * 0.023 * (Math.cos(u * 0.84 + i) + 0.5 * Math.sin(u * 2 + x));
          let end = top + h * (0.23 + 0.085 * f + 0.04 * d) + tuft;
          let cap = Math.max(1, (end - edge) * 0.66 + tuft);
          strip(u, edge, end - edge, u < 0 ? "#19435a" : "#122d48");
          strip(u, edge, cap + 1, "#7899cf");
          strip(u, edge, cap * 0.77, u < 1 ? "#edf6ff" : "#bcd5fa");
        }
      }
      firs.set(key, sprite);
    }
    c.drawImage(firs.get(key), x - h, y - h);
  }
  function smoke(x, y) {
    for (let i = 0; i < 8; i++) {
      let p = (t * 0.19 + i / 8) % 1;
      c.globalAlpha = 0.38 * (1 - p);
      oval(
        x + p * p * 22 + 2 * Math.sin(p * 10),
        y - p * 34,
        2 + 6 * p,
        Math.ceil(2 + p * 3),
        snow
      );
    }
    c.globalAlpha = 1;
  }
  function pane(x, y, w, h) {
    let key = id++,
      on = lit[key] ?? key % 4 !== 1;
    zone(x - 2, y - 2, w + 4, h + 4, () => (lit[key] = !on));
    box(x - 2, y - 2, w + 4, h + 4, ink);
    box(x, y, w, h, on ? "#ff933e" : "#334678");
    box(x, y + 2, w, h - 3, on ? "#ffe989" : "#253257");
    box(x + w / 2, y, 1, h, "#743836");
    box(x, y + h * 0.45, w, 1, "#633037");
    box(x - 2, y + h + 1, w + 4, 2, snow);
    if (on) glow(x + w / 2, y + h / 2, w * 1.9, "#ff912a62");
  }
  function house(x, y, w, h, color, big = false, style = "gable") {
    let a = w / 2,
      b = y - h,
      r = Math.floor(w * (style === "timber" ? 0.58 : 0.38)),
      l = x - a;
    if (big) zone(l - 3, b - r, w + 6, h + r, () => scene(true));
    box(x + a * 0.54, b - r + 3, 8, r, ink);
    box(x + a * 0.54 - 1, b - r, 10, 4, snow);
    smoke(x + a * 0.54 + 4, b - r);
    box(l, b, w, h, color);
    for (let j = 0; j < h; j += 4) box(l, b + j, w, 1, "#28192e55");
    if (style === "hip") {
      for (let j = 0; j <= r; j++) {
        let width = a - 10 + Math.round((j * 15) / r);
        box(
          x - width,
          b - r + j,
          2 * width,
          1,
          j < 6 ? snow : j < 10 ? "#90ace1" : j % 4 ? "#384066" : "#242748"
        );
      }
      box(l - 5, b, w + 10, 5, ink);
      box(l - 5, b - 2, w + 10, 4, snow);
      for (let u of [l + 2, l + w - 5]) box(u, b + 5, 3, h - 5, "#40263a");
      for (let u of [x - 13, x + 13]) {
        box(u - 7, b - r + 8, 14, 14, ink);
        box(u - 8, b - r + 6, 16, 3, snow);
        pane(u - 4, b - r + 10, 8, 8);
      }
    } else
      for (let j = 0; j <= a + 5; j++) {
        let k = b - r + (j * r) / a;
        for (let s of [-1, 1]) {
          let u = x + j * s;
          if (j < a) box(u, k, 1, Math.max(1, b - k + 1), color);
          box(u, k - 5, 1, 12, ink);
          box(u, k - 7, 1, 8, "#93b1ed");
          box(u, k - 8, 1, 6, snow);
          if (big && j % 5 === 0) {
            box(u - 1, k + 5, 2, 2, j % 2 ? gold : "#ff7751");
            glow(u, k + 6, 5, "#ffaf4288");
          }
        }
      }
    let d = big ? 16 : 9;
    box(x - d / 2 - 2, y - d * 1.65 - 2, d + 4, d * 1.65 + 2, ink);
    box(x - d / 2, y - d * 1.65, d, d * 1.65, big ? "#ad4437" : "#613243");
    box(x + d / 2 - 3, y - d * 0.7, 2, 2, gold);
    if (big) {
      oval(x, y - 18, 6, 6, "#245442");
      oval(x, y - 18, 3, 3, "#9b3930");
      box(x - 2, y - 14, 5, 3, "#fa5345");
      box(x - 13, y - 1, 26, 3, snow);
    }
    let q = big ? 14 : 8;
    for (let s of [-1, 1])
      pane(x + s * w * 0.31 - q / 2, y - h * 0.65, q, q + 3);
    if (style === "timber") {
      box(l, b, w, 3, "#452232");
      for (let u of [-1, 1]) {
        box(x + u * (a - 3) - 1, b, 3, h, "#452232");
        for (let j = 0; j < 14; j++)
          box(x + u * (a - 4 - j), b - j, 3, 2, "#452232");
        box(x + u * 8 - 1, b - r * 0.65, 2, r * 0.65, "#452232");
      }
      box(x - 12, b - 3, 24, 2, snow);
    }
    if (w >= 48 && style !== "hip") pane(x - q / 2, b - r * 0.47, q, q);
  }
  function lamp(x, y) {
    oval(x, y, 13, 2, "#829ede");
    box(x - 1, y - 32, 3, 32, ink);
    box(x - 3, y - 5, 7, 5, ink);
    box(x - 5, y - 38, 11, 13, ink);
    box(x - 3, y - 36, 7, 9, "#fff2a1");
    box(x - 6, y - 39, 13, 2, snow);
    box(x - 2, y - 42, 5, 4, ink);
    glow(x, y - 31, 25, "#ffad38a0");
    glow(x, y, 18, "#ffcd6866");
  }
  function village() {
    sky("#10163c", "#8476bf", 146);
    for (let i = 0; i < 195; i++) {
      let x = rand() * 480,
        y = rand() * 120;
      c.globalAlpha = 0.65 + 0.35 * Math.sin(t * 2 + i);
      box(x, y, 1, 1, snow);
      if (i % 13 === 0) {
        box(x - 2, y, 5, 1, gold);
        box(x, y - 2, 1, 5, gold);
      }
    }
    c.globalAlpha = 1;
    glow(392, 42, 49, "#ffefb753");
    oval(392, 42, 17, 17, "#fff1c5");
    for (let i = 0; i < 6; i++)
      oval(386 + rand() * 12, 35 + rand() * 17, 3, 2, "#ffe7b0");
    for (let layer = 0; layer < 2; layer++) {
      for (let x = 0; x < 480; x++) {
        let y =
          95 +
          layer * 25 +
          17 * Math.sin(x * 0.038 + layer * 4) +
          7 * Math.cos(x * 0.105) +
          rand() * 2;
        box(x, y, 1, 160, layer ? "#35477e" : "#555b98");
        if (!layer)
          box(x, y, 1, 5 + 5 * Math.sin(x * 0.3) + rand() * 5, "#999bd5");
        else if (x % 3 === 0) {
          let h = rand() * 14;
          box(x, y - h, 2, h + 2, "#35477e");
        }
      }
    }
    for (let x = 0; x < 480; x++)
      box(x, 147 + 5 * Math.sin(x * 0.04), 1, 130, "#a4bced");
    for (let x = 0; x < 480; x += 10) pine(x, 158, 24 + rand() * 45);
    house(103, 157, 48, 31, "#964264");
    house(370, 155, 52, 31, "#5876ab", false, "hip");
    for (let x = 0; x < 480; x++)
      box(x, 162 + 6 * Math.cos(x * 0.03), 1, 120, "#bfd5fc");
    for (let x of [12, 78, 127, 178, 298, 343, 407, 471])
      pine(x, 177, 53 + rand() * 44);
    oval(240, 185, 158, 10, "#889fde");
    for (let i = 0; i < 39; i++)
      oval(240 + Math.sin(i * 0.08) * 30, 185 + i, 10 + i * 0.55, 2, "#eef5ff");
    house(42, 185, 60, 38, "#31817e", false, "hip");
    house(142, 179, 48, 38, "#c55a45", false, "timber");
    house(338, 180, 56, 30, "#8272aa", false, "hip");
    house(438, 186, 52, 43, "#d39251", false, "timber");
    house(240, 186, 94, 51, "#885045", true);
    for (let x of [3, 88, 387, 477])
      pine(x, 199, x === 88 ? 68 : x === 387 ? 58 : 87);
    for (let x of [62, 180, 300, 418]) lamp(x, 201);
    for (let i = 0; i < 100; i++)
      box(rand() * 480, 191 + rand() * 24, rand() * 8, 1, snow);
    box(0, 219, 480, 51, "#526ca8");
    box(0, 216, 480, 4, ink);
    for (let i = 0; i < 480; i += 9) box(i, 220, 5, 2, ink);
    let X = ((t * 31 + 354) % 828) - 27;
    for (let k = 1; k <= 4; k++) {
      let x = X - 48 - k * 62;
      box(x, 193, 63, 19, ink);
      box(x + 2, 195, 57, 15, "#af3641");
      box(x, 192, 60, 2, snow);
      for (let j = 0; j < 7; j++) {
        box(x + 4 + j * 8, 197, 6, 8, gold);
        box(x + 4 + j * 8, 197, 6, 2, "#ff9944");
      }
      box(x + 2, 207, 57, 1, gold);
      for (let j of [9, 49]) oval(x + j, 213, 4, 4, ink);
    }
    box(X - 49, 188, 19, 24, "#922336");
    box(X - 51, 187, 23, 3, snow);
    box(X - 45, 192, 11, 9, gold);
    box(X - 30, 196, 29, 16, ink);
    box(X - 14, 186, 7, 14, ink);
    box(X - 16, 185, 11, 4, ink);
    smoke(X - 11, 185);
    box(X - 50, 208, 51, 4, "#c64440");
    for (let j of [8, 22, 36]) {
      oval(X - j, 211, 6, 6, ink);
      oval(X - j, 211, 4, 4, "#b93c42");
    }
    box(X - 36, 211, 30, 1, snow);
    box(X - 2, 198, 4, 6, gold);
    glow(X + 3, 201, 18, "#ffbf57a0");
    for (let x = 0; x < 480; x++) {
      let y = 232 + 6 * Math.sin(x * 0.034);
      box(x, y, 1, 50, "#8eaee7");
      box(x, y, 1, 3, snow);
    }
    for (let x of [0, 29, 62, 424, 451, 479]) pine(x, 277, 38 + rand() * 28);
    for (let i = 0; i < +$("input").value * 7; i++) {
      let speed = 8 + rand() * 25,
        x = (rand() * 480 + t * 4 + 4 * Math.sin(t + i) + 480) % 480;
      c.globalAlpha = speed / 36;
      box(x, (rand() * 270 + t * speed) % 270, speed > 29 ? 2 : 1, 1, "white");
    }
    c.globalAlpha = 1;
  }
  function log(x, y) {
    box(x, y, 32, 10, "#542631");
    box(x, y + 2, 29, 3, "#99462f");
    oval(x + 29, y + 5, 5, 5, "#e99854");
    oval(x + 29, y + 5, 3, 3, "#a24e35");
  }
  function burst(n) {
    while (n--)
      sparks.push([
        240 + Math.random() * 40 - 20,
        194,
        Math.random() * 52 - 26,
        -40 - Math.random() * 85,
        t
      ]);
  }
  let petTime = -10,
    reaction = -1;
  function bouquet() {
    // Evergreen sprays, berries and winter blooms
    for (let side of [-1, 1]) {
      for (let n = 0; n < 4; n++) {
        for (let j = 0; j < 39; j++) {
          let x = 240 + side * j * (1.55 - n * 0.34),
            y = 85 - j * (0.19 + n * 0.24);
          box(x, y, 2, 2, "#507554");
          if (j % 4 === 0) {
            oval(x, y - 3, 3, 5, "#235244");
            oval(x + side * 3, y + 1, 4, 2, "#398064");
            box(x, y - 6, 2, 3, "#9bba86");
          }
        }
      }
      for (let [dx, y] of [
        [48, 68],
        [54, 71],
        [44, 73],
        [27, 51],
        [30, 56],
        [23, 56]
      ]) {
        oval(240 + side * dx, y, 2, 2, "#ea3540");
        box(239 + side * dx, y - 1, 1, 1, "#ffb298");
      }
    }
    oval(240, 83, 27, 5, "#123b39");
    for (let j = 0; j < 15; j++) box(214 + j, 83 + j, 52 - 2 * j, 1, "#347674");
    box(213, 83, 54, 2, gold);
    box(226, 96, 28, 2, gold);
    for (let [x, y, white] of [
      [240, 54, 0],
      [219, 66, 1],
      [261, 66, 1],
      [203, 75, 0],
      [277, 75, 0],
      [227, 78, 0],
      [253, 78, 0],
      [240, 70, 1]
    ]) {
      for (let i = 0; i < 6; i++)
        oval(
          x + 6 * Math.cos(i * 1.047),
          y + 6 * Math.sin(i * 1.047),
          4,
          4,
          white ? "#ffebc4" : "#c62039"
        );
      oval(x, y, 6, 6, white ? "#fff9e2" : "#ff4850");
      oval(x, y, 3, 3, "#ef982c");
      box(x - 1, y - 2, 3, 3, gold);
    }
  }
  function room() {
    sky("#231630", "#833432", 220);
    for (let x = 0; x < 480; x += 18) {
      box(x, 0, 2, 218, "#200f2266");
      box(x + 2, 0, 1, 218, "#bf674622");
    }
    box(0, 218, 480, 55, "#512632");
    for (let j = 220; j < 270; j += 11) box(0, j, 480, 2, "#321a29");
    oval(241, 246, 171, 20, "#a23539");
    oval(241, 246, 157, 17, "#e68d52");
    oval(241, 246, 150, 15, "#832637");
    for (let i = 0; i < 26; i++) box(111 + i * 10, 244, 5, 3, "#ce6944");
    box(23, 75, 95, 115, ink);
    box(28, 80, 85, 100, "#394480");
    oval(88, 103, 10, 10, snow);
    for (let i = 0; i < 60; i++)
      box(29 + rand() * 81, 82 + ((rand() * 94 + t * 14) % 94), 1, 1, snow);
    box(68, 79, 6, 104, ink);
    box(25, 126, 91, 5, ink);
    box(18, 180, 105, 6, "#a95032");
    box(151, 0, 178, 224, "#311927");
    for (let j = 0; j < 18; j++)
      for (let x = 151 - (j % 2) * 18; x < 329; x += 36) {
        let a = Math.max(151, x);
        box(
          a,
          j * 13,
          Math.min(x + 35, 329) - a,
          12,
          ["#693339", "#713939", "#5f2d36"][Math.floor(rand() * 3)]
        );
      }
    box(169, 136, 142, 88, "#291320");
    oval(240, 149, 71, 29, "#291320");
    box(178, 147, 124, 75, "#160f1c");
    oval(240, 150, 62, 24, "#160f1c");
    box(139, 217, 202, 12, "#341928");
    box(139, 217, 202, 4, "#a7563e");
    box(130, 100, 220, 15, "#351628");
    box(127, 98, 226, 8, "#b56338");
    box(127, 98, 226, 2, "#f8ab60");
    for (let x = 135; x < 350; x += 5) {
      let y = 107 + 5 * Math.sin(((x - 135) * Math.PI) / 70) ** 2;
      oval(x, y, 6, 4, "#204336");
      box(x, y - 3, 4, 2, "#407248");
      if (x % 15 === 0) {
        box(x, y, 3, 3, gold);
        glow(x, y, 8, "#ffb34182");
      }
    }
    for (let i = 0; i < 3; i++) {
      let x = 178 + i * 61;
      c.save();
      c.translate(x, 111);
      c.rotate(0.12 * Math.sin(t * 1.6 + i) - 0.12);
      box(-7, 1, 15, 25, i === 1 ? "#318076" : "#cb3540");
      oval(0, 25, 7, 6, i === 1 ? "#318076" : "#cb3540");
      oval(-7, 26, 8, 5, i === 1 ? "#318076" : "#cb3540");
      oval(-13, 26, 4, 5, "#ffe2b3");
      box(-9, 0, 19, 7, "#ffe2b3");
      box(-4, 15, 9, 2, snow);
      box(0, 12, 2, 8, snow);
      c.restore();
    }
    for (let x of [142, 154, 320, 333]) {
      let y = x % 3 ? 82 : 75;
      box(x, y, 7, 98 - y, "#ffce87");
      oval(x + 3 + Math.sin(t * 6 + x), y - 5, 2, 4, gold);
      glow(x + 3, y - 5, 19, "#ff9b39a0");
    }
    bouquet();
    // Armchair and sleeping tabby
    for (let x of [353, 437]) box(x, 211, 9, 22, ink);
    box(348, 130, 101, 87, "#541d30");
    oval(398, 132, 50, 29, "#962d40");
    box(348, 132, 101, 63, "#962d40");
    for (let x of [370, 398, 426]) oval(x, 137, 3, 3, "#681b30");
    box(349, 186, 100, 18, "#d94c41");
    for (let x of [345, 450]) {
      box(x - 12, 175, 25, 37, "#812036");
      oval(x, 175, 13, 12, "#bd3c41");
    }
    oval(400, 187, 41, 5, "#6a2330");
    zone(350, 137, 90, 57, () => {
      reaction =
        reaction < 0
          ? Math.floor(Math.random() * 4)
          : (reaction + 1 + Math.floor(Math.random() * 3)) % 4;
      petTime = t;
    });
    let age = t - petTime,
      wake = Math.max(0, Math.min(1, age * 3, (3.6 - age) * 2));
    let stretch =
      reaction === 0
        ? Math.sin(Math.PI * Math.min(1, Math.max(0, (age - 0.4) / 2.5)))
        : 0;
    let wave = reaction === 1 ? wake * (0.7 + 0.3 * Math.sin(age * 10)) : 0;
    let rub = reaction === 2 ? wake * Math.sin(age * 5) : 0;
    let yawn =
      reaction === 3 ? Math.max(0, Math.sin(Math.min(Math.PI, age * 1.35))) : 0;
    for (let j of [0, 6]) {
      oval(
        378 - 7 * stretch,
        183 + j,
        Math.round(10 + 10 * stretch),
        3,
        "#f1954b"
      );
      oval(368 - 17 * stretch, 183 + j, 5, 3, "#ffe0a2");
    }
    oval(407, 173, 27, 13 + Math.round(Math.sin(t * 2)), "#e88942");
    for (let x of [401, 410, 419]) box(x, 161, 4, 7, "#b9502c");
    c.save();
    c.translate(
      -Math.round(6 * stretch + rub * 6),
      -Math.round(11 * wake + 4 * yawn)
    );
    if (rub) c.translate(0, Math.round(4 * rub * rub));
    for (let x of [367, 388])
      for (let j = 0; j < 11; j++)
        box(x - j * 0.4, 154 + j, j + 1, 1, "#ffac58");
    oval(381, 172, 18, 14, "#ffa653");
    oval(381, 179, 11, 6, "#ffe0a2");
    for (let x of [370, 385]) {
      if (
        yawn < 0.3 &&
        reaction !== 2 &&
        wake > 0.55 &&
        Math.abs(age - 1.6) > 0.12
      ) {
        oval(x + 3, 171, 3, 4, ink);
        box(x + 2, 169, 2, 2, snow);
      } else box(x, 172, 7, 1, ink);
      box(x + 2, 173, 4, 1, ink);
    }
    box(379, 176, 4, 2, "#742735");
    if (yawn > 0.1) {
      oval(381, 182, 4, Math.ceil(yawn * 5), "#542035");
      oval(381, 182 + 3 * yawn, 2, 1, "#ff8380");
    }
    c.restore();
    if (wave) {
      let x = 359 + Math.round(Math.sin(age * 10) * 5),
        y = 181 - Math.round(27 * wave);
      for (let j = 0; j < 181 - y; j++)
        box(x - 4 + j * 0.4, y + j, 9, 2, "#ed8336");
      oval(x, y, 6, 6, "#ffe0a2");
      oval(x, y + 1, 3, 2, "#db6862");
      for (let k of [-3, 0, 3]) oval(x + k, y - 3, 1, 1, "#db6862");
    }
    if (age < 2.8) {
      c.globalAlpha = Math.min(1, 2.8 - age);
      let y = 132 - age * 12;
      oval(376, y, 4, 4, "#ff7180");
      oval(384, y, 4, 4, "#ff7180");
      for (let i = 0; i < 9; i++) box(372 + i, y + i, 17 - 2 * i, 1, "#ff7180");
      box(375, y - 2, 2, 2, snow);
      c.globalAlpha = 1;
    }
    oval(408, 183, 22, 5, "#ffae55");
    oval(389, 183, 6, 5, "#ffe2a2");
    // Basket
    for (let i = 0; i < 6; i++)
      log(61 + (i % 2) * 34, 201 - 10 * Math.floor(i / 2));
    for (let i = 0; i < 6; i++) {
      box(52 + i, 197 + i * 5, 87 - i * 2, 5, "#74302a");
      box(52 + i, 197 + i * 5, 87 - i * 2, 3, "#ce7341");
    }
    for (let x = 65; x < 138; x += 13) box(x, 198, 3, 28, "#9b492b");
    zone(48, 173, 95, 59, () => {
      if (flight < 0) flight = t;
    });
    if (flight >= 0) {
      let f = (t - flight) * 1.7;
      log(83 + 143 * f, 180 + 20 * f - 73 * Math.sin(f * Math.PI));
      if (f >= 1) {
        flight = -1;
        heat = Math.min(1, heat + 0.45);
        burst(35);
      }
    }
    zone(173, 146, 134, 73, () => {
      burst(65);
      if (heat > 0) heat = Math.min(1, heat + 0.04);
    });
    glow(240, 194, 48 + heat * 145, "#ff611376");
    for (let x of [202, 237, 221]) log(x, x === 221 ? 190 : 202);
    for (let i = 0; i < 13; i++) {
      let x = 207 + i * 5,
        h =
          (12 + heat * (46 - Math.abs(x - 240))) *
          (0.8 + 0.24 * Math.sin(t * 7 + i * 13));
      for (let j = 0; j < h; j++) {
        let p = j / h,
          w = 6 * (1 - p);
        box(
          x - w + p * 4 * Math.sin(t * 6 + i + p * 4),
          202 - j,
          2 * w + 1,
          2,
          p > 0.74 ? "#ff6021" : p > 0.36 ? "#ffad19" : "#fff097"
        );
      }
    }
    glow(240, 195, 66, "#ff9e2055");
    sparks = sparks.filter((p) => t - p[4] < 1);
    for (let [x, y, v, u, start] of sparks) {
      let a = t - start;
      box(x + v * a, y + u * a + 52 * a * a, 1, 2, gold);
    }
  }
  function draw(ms) {
    t = ms / 1000;
    seed = 51;
    id = 0;
    zones = [];
    if (last && visited) heat = Math.max(0, heat - (t - last) / 100);
    last = t;
    if (inside) room();
    else village();
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();