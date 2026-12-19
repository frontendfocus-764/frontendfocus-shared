let isLit = false;
let ragdollAnimId = null;

const body = document.body;
const loginCard = document.getElementById("loginCard");
const pullHint = document.getElementById("pullHint");

// ==========================================
// 1. MULTI-DIRECTIONAL SPRING PULL ROPE
// ==========================================
const ropeCanvas = document.getElementById("ropeCanvas");
const rCtx = ropeCanvas.getContext("2d");

const anchor = { x: 110, y: 6 };
const restLength = 95;
const bob = {
  x: anchor.x,
  y: anchor.y + restLength,
  vx: 0,
  vy: 0,
  radius: 10
};

let isDragging = false;
let readyToTrigger = false;

function toggleLamp() {
  isLit = !isLit;
  body.classList.toggle("lit", isLit);
  pullHint.textContent = isLit ? "Pull & release to turn off" : "Pull & release cord ↓";

  if (isLit) {
    if (ragdollAnimId) cancelAnimationFrame(ragdollAnimId);
    loginCard.style.transform = "";
    loginCard.style.opacity = "";
    void loginCard.offsetWidth;
    loginCard.classList.add("smooth-drop");
  } else {
    startRagdollFall();
  }
}

function startRagdollFall() {
  loginCard.classList.remove("smooth-drop");

  let y = 0;
  let x = 0;
  let vy = 1.5;
  let vx = (Math.random() > 0.5 ? 1 : -1) * (1.5 + Math.random() * 2);
  let angle = 0;
  let vAngle = (Math.random() > 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.04);
  const gravity = 0.65;

  function step() {
    vy += gravity;
    y += vy;
    x += vx;
    angle += vAngle;

    const opacity = Math.max(0, 1 - y / 520);
    loginCard.style.opacity = opacity;
    loginCard.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}rad)`;

    if (y < 650 && !isLit) {
      ragdollAnimId = requestAnimationFrame(step);
    }
  }

  ragdollAnimId = requestAnimationFrame(step);
}

function getPointerPos(e) {
  const rect = ropeCanvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches.clientX : e.clientX;
  const clientY = e.touches ? e.touches.clientY : e.clientY;
  return {
    x: clientX - rect.left,
    y: clientY - rect.top
  };
}

ropeCanvas.addEventListener("pointerdown", (e) => {
  const pos = getPointerPos(e);
  const dist = Math.hypot(pos.x - bob.x, pos.y - bob.y);
  if (dist <= 32) {
    isDragging = true;
    readyToTrigger = false;
    ropeCanvas.setPointerCapture(e.pointerId);
  }
});

ropeCanvas.addEventListener("pointermove", (e) => {
  if (!isDragging) return;
  const pos = getPointerPos(e);

  const dx = pos.x - anchor.x;
  const dy = pos.y - anchor.y;
  const dist = Math.hypot(dx, dy);
  const maxStretch = 165;

  if (dist > maxStretch) {
    bob.x = anchor.x + (dx / dist) * maxStretch;
    bob.y = anchor.y + (dy / dist) * maxStretch;
  } else {
    bob.x = pos.x;
    bob.y = pos.y;
  }

  bob.vx = 0;
  bob.vy = 0;

  // Ready once pulled past threshold in any direction
  readyToTrigger = dist > 130;
});

function releaseRope() {
  if (!isDragging) return;
  isDragging = false;

  if (readyToTrigger) {
    readyToTrigger = false;
    toggleLamp();
  }
}

ropeCanvas.addEventListener("pointerup", releaseRope);
ropeCanvas.addEventListener("pointercancel", releaseRope);

function updateRope() {
  rCtx.clearRect(0, 0, ropeCanvas.width, ropeCanvas.height);

  if (!isDragging) {
    const restX = anchor.x;
    const restY = anchor.y + restLength;
    const forceX = (restX - bob.x) * 0.14;
    const forceY = (restY - bob.y) * 0.14;

    bob.vx = (bob.vx + forceX) * 0.82;
    bob.vy = (bob.vy + forceY) * 0.82;
    bob.x += bob.vx;
    bob.y += bob.vy;
  }

  const midX = (anchor.x + bob.x) / 2 + bob.vx * 1.2;
  const midY = (anchor.y + bob.y) / 2;

  rCtx.beginPath();
  rCtx.moveTo(anchor.x, anchor.y);
  rCtx.quadraticCurveTo(midX, midY, bob.x, bob.y);
  rCtx.strokeStyle = readyToTrigger ? "#38bdf8" : isLit ? "#93c5fd" : "#64748b";
  rCtx.lineWidth = 2.5;
  rCtx.stroke();

  rCtx.beginPath();
  rCtx.arc(bob.x, bob.y, bob.radius, 0, Math.PI * 2);
  rCtx.fillStyle = readyToTrigger ? "#7dd3fc" : isLit ? "#38bdf8" : "#3b82f6";
  rCtx.fill();
  rCtx.lineWidth = 2;
  rCtx.strokeStyle = "#ffffff";
  rCtx.stroke();

  requestAnimationFrame(updateRope);
}
updateRope();

// ==========================================
// 2. GLOWING FIREFLIES PARTICLE SYSTEM
// ==========================================
const ffCanvas = document.getElementById("fireflyCanvas");
const fCtx = ffCanvas.getContext("2d");

function resizeFireflies() {
  ffCanvas.width = window.innerWidth;
  ffCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeFireflies);
resizeFireflies();

const fireflies = Array.from({ length: 36 }, () => ({
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  r: 1.5 + Math.random() * 2.5,
  vx: (Math.random() - 0.5) * 0.7,
  vy: (Math.random() - 0.5) * 0.7,
  phase: Math.random() * Math.PI * 2
}));

function animateFireflies() {
  fCtx.clearRect(0, 0, ffCanvas.width, ffCanvas.height);

  fireflies.forEach((f) => {
    f.x += f.vx;
    f.y += f.vy;
    f.phase += 0.03;

    if (f.x < 0) f.x = ffCanvas.width;
    if (f.x > ffCanvas.width) f.x = 0;
    if (f.y < 0) f.y = ffCanvas.height;
    if (f.y > ffCanvas.height) f.y = 0;

    const pulse = 0.4 + 0.6 * Math.sin(f.phase);
    const alpha = isLit ? pulse * 0.9 : pulse * 0.2;

    fCtx.beginPath();
    fCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    fCtx.fillStyle = isLit
      ? `rgba(125, 211, 252, ${alpha})`
      : `rgba(96, 165, 250, ${alpha})`;
    fCtx.shadowBlur = isLit ? 14 : 5;
    fCtx.shadowColor = "#38bdf8";
    fCtx.fill();
  });

  requestAnimationFrame(animateFireflies);
}
animateFireflies();