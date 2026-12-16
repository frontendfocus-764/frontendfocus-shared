const words = [
  {
    word: "Winter Sun",
    meaning: "The warmth of sunlight during winter",
    image: "./img/img-1.webp"
  },
  {
    word: "Whisper",
    meaning: "A soft, gentle, rustling sound",
    image: "./img/img-2.webp"
  },
  {
    word: "Rain Scent",
    meaning: "The fresh smell of the earth after rain",
    image: "./img/img-3.webp"
  },
  {
    word: "Forever",
    meaning: "Lasting forever, without an end",
    image: "./img/img-4.webp"
  },
  {
    word: "Fleeting",
    meaning: "Lasting for only a short time",
    image: "./img/img-5.webp"
  },
  {
    word: "Old Memories",
    meaning: "Something new that still carries traces of its past",
    image: "./img/img-6.webp"
  },
  {
    word: "Alignment",
    meaning: "The arrangement of planets and stars in a straight line",
    image: "./img/img-7.webp"
  },
  {
    word: "Longing",
    meaning: "A deep desire to return to a home or place you miss",
    image: "./img/img-8.webp"
  },
  {
    word: "Gap",
    meaning: "A missing part or an empty space",
    image: "./img/img-9.webp"
  },
  {
    word: "Sweet Melody",
    meaning: "A sound that is sweet, smooth, and musical",
    image: "./img/img-10.webp"
  },
  {
    word: "Dreamer",
    meaning: "Someone who lives in their own world of imagination",
    image: "./img/img-11.webp"
  },
  {
    word: "Peaceful Mind",
    meaning: "A calm and peaceful feeling after a pleasant dream",
    image: "./img/img-12.webp"
  },
  {
    word: "Nostalgia",
    meaning: "A deep feeling of longing for the past",
    image: "./img/img-13.webp"
  },
  {
    word: "Morning Song",
    meaning: "A love song sung at dawn",
    image: "./img/img-14.webp"
  },
  {
    word: "Shimmer",
    meaning: "A beautiful, changing shine like a cat's eye",
    image: "./img/img-15.webp"
  },
  {
    word: "Fantasy World",
    meaning: "An imaginary world created in someone's mind",
    image: "./img/img-16.webp"
  },
  {
    word: "Moonlight",
    meaning: "The reflection of moonlight on water",
    image: "./img/img-17.webp"
  },
  {
    word: "Sunbeams",
    meaning: "Sunlight shining through the branches of trees",
    image: "./img/img-18.webp"
  },
  {
    word: "Glitter",
    meaning: "Shining brightly with gold or silver",
    image: "./img/img-19.webp"
  },
  {
    word: "Fragrance",
    meaning: "A pleasant scent that lingers in the air",
    image: "./img/img-20.webp"
  },
  {
    word: "Wander",
    meaning: "To travel or move from place to place",
    image: "./img/img-21.webp"
  },
  {
    word: "True Love",
    meaning: "The feeling of loving someone who loves you back",
    image: "./img/img-22.webp"
  },
  {
    word: "Bloom",
    meaning: "The process of growing and producing flowers",
    image: "./img/img-23.webp"
  },
  {
    word: "Unspoken",
    meaning: "A feeling too powerful or beautiful to express in words",
    image: "./img/img-24.webp"
  },
  {
    word: "Thunder",
    meaning: "The deep rumbling sound of distant thunder",
    image: "./img/img-25.webp"
  },
  {
    word: "Twilight",
    meaning: "The beautiful time when daylight fades into evening",
    image: "./img/img-26.webp"
  }
];

// ------------------------------------------------------------
// CSS random() does the choosing. This script only builds
// elements: a fresh .scene is brand-new markup, so the browser
// rolls a new --pick, a new scatter and a new Ken Burns path.
// ------------------------------------------------------------
const nativeRandom = CSS.supports("order", "random(1, 2)");
const mount = document.getElementById("mount");
const drift = document.getElementById("drift");
const drawButton = document.getElementById("draw");
let lastPick = -1;

document.getElementById("count").textContent = words.length;

const between = (min, max) => min + Math.random() * (max - min);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// Legacy browsers only: hand over the same values CSS random() would roll.
function fallbackScene(scene) {
  let pick;
  do pick = Math.floor(Math.random() * words.length);
  while (pick === lastPick && words.length > 1);
  scene.style.setProperty("--pick", pick);
  scene.style.setProperty("--kx", `${between(20, 80)}%`);
  scene.style.setProperty("--ky", `${between(25, 75)}%`);
  scene.style.setProperty("--kz", between(1.08, 1.22));
}
function fallbackLetter(span) {
  span.style.setProperty("--sx", `${between(-48, 48)}vw`);
  span.style.setProperty("--sy", `${between(-44, 44)}vh`);
  span.style.setProperty("--sr", `${between(-220, 220)}deg`);
  span.style.setProperty("--sb", `${between(2, 12)}px`);
  span.style.setProperty("--sd", `${between(0, 0.8)}s`);
}

function buildScene() {
  const scene = el("section", "scene");
  scene.style.setProperty("--last", words.length - 1);
  if (!nativeRandom) fallbackScene(scene);

  const track = el("div", "track");
  const entries = el("div", "entries");

  words.forEach((item, i) => {
    const shot = el("img", "shot");
    shot.src = item.image;
    shot.alt = "";
    shot.loading = "lazy";
    shot.decoding = "async";
    shot.style.setProperty("--i", i);
    track.append(shot);

    const entry = el("article", "entry");
    entry.style.setProperty("--i", i);
    const word = el("h2", "word");
    word.setAttribute("aria-label", item.word);
    for (const letter of item.word) {
      const ch = el("span", "ch", letter);
      ch.setAttribute("aria-hidden", "true");
      if (!nativeRandom) fallbackLetter(ch);
      word.append(ch);
    }
    entry.append(word, el("p", "meaning", item.meaning.trim()));
    entries.append(entry);
  });

  const reel = el("div", "reel");
  reel.append(track);

  const again = el("button", "", "another word");
  const back = el("button", "", "back");
  again.type = back.type = "button";
  again.addEventListener("click", drawWord);
  back.addEventListener("click", goBack);
  const actions = el("nav", "actions");
  actions.append(again, back);

  scene.append(reel, el("div", "veil"), entries, actions);
  return scene;
}

// Read back what CSS chose, so only that entry is exposed to screen readers.
function settle(scene) {
  const pick = Math.round(parseFloat(getComputedStyle(scene).getPropertyValue("--pick")));
  scene.querySelectorAll(".entry").forEach((entry, i) => {
    if (i === pick) entry.setAttribute("aria-live", "polite");
    else entry.setAttribute("aria-hidden", "true");
  });
  return pick;
}

function drawWord() {
  document.body.classList.add("reading");

  // CSS can roll the same word twice in a row; if it does, just plant
  // a new scene and let it roll again.
  let scene, pick, tries = 0;
  do {
    scene = buildScene();
    mount.replaceChildren(scene);
    pick = settle(scene);
    tries += 1;
  } while (pick === lastPick && tries < 6);

  lastPick = pick;
  scene.querySelector(".actions button").focus({ preventScroll: true });
}

function goBack() {
  const scene = mount.querySelector(".scene");
  document.body.classList.remove("reading");
  if (!scene) return;
  scene.classList.add("leaving");
  scene.addEventListener("animationend", () => scene.remove(), { once: true });
  drawButton.focus({ preventScroll: true });
}

drawButton.addEventListener("click", drawWord);

// Ambient letters, drawn from the words themselves.
const alphabet = words.map((w) => w.word.toLowerCase()).join("");
for (let i = 0; i < 34; i += 1) {
  const span = el("span", "", alphabet[(i * 7) % alphabet.length]);
  if (!nativeRandom) {
    span.style.setProperty("--fx", Math.random());
    span.style.setProperty("--fs", Math.random());
    span.style.setProperty("--fd", `${between(16, 34)}s`);
    span.style.setProperty("--fo", Math.random());
  }
  drift.append(span);
}