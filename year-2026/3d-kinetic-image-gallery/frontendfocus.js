(() => {
  const viewport = document.querySelector(".viewport");
  const stage = document.querySelector(".stage");
  const world = document.getElementById("world");

  const imgWidth = window.innerWidth < 640 ? 600 : 900;
  const pexels = (id) => `img/${id}.jpg`;

  const SLIDE_SEQUENCE = [
    { type: "image", src: pexels(39913251), alt: "Organic cellular spheres macro" },
    { type: "spacer" },
    { type: "image", src: pexels(34092912), alt: "Green algae cells under microscope" },
    { type: "image", src: pexels(10448365), alt: "Microorganisms in blue medium" },
    { type: "spacer" },
    { type: "image", src: pexels(11198497), alt: "Stained plant cells under microscope" },
    { type: "image", src: pexels(11198500), alt: "Teal and crimson plant histology" },
    { type: "image", src: pexels(40393793), alt: "Warm organic lipid bubbles macro" },
    { type: "image", src: pexels(16328884), alt: "Plant stomata cellular wall" },
    { type: "image", src: pexels(8720351), alt: "Pink cellular tissue structure" },
    { type: "spacer" },
    { type: "image", src: pexels(11198494), alt: "Aqua and magenta plant cell cross-section" },
    { type: "image", src: pexels(11198508), alt: "Cellular cross-section histology" },
    { type: "image", src: pexels(8932609), alt: "Microscopic botanical structure" },
    { type: "image", src: pexels(11198495), alt: "Stained cellular matrix" },
    { type: "image", src: pexels(9007761), alt: "Microbial formations under microscope" },
    { type: "image", src: pexels(11198521), alt: "Indigo plant tissue cross-section" },
    { type: "image", src: pexels(11198503), alt: "High-contrast root cellular structure" }
  ];

  const RAD_TO_DEG = 180 / Math.PI;

  const DRAG_DAMP = 26;
  const GLIDE_DAMP = 11;
  const INERTIA_FRICTION = 2.6;
  const MAX_VELOCITY = 6500;

  const state = {
    offset: 0,
    targetOffset: 0,
    lastRenderedOffset: NaN,
    baseSpeed: 280,
    inertiaVel: 0,
    dragVel: 0,
    isDragging: false,
    activePointerId: null,
    lastX: 0,
    lastY: 0,
    lastMoveTime: 0,
    lastVw: 0,
    lastVh: 0
  };

  let track = null;
  let cardEls = [];

  function computeTrackGeometry() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;

    const perspective = Math.max(760, Math.round(vh * (isMobile ? 1.15 : 1.42)));
    stage.style.perspective = `${perspective}px`;

    const cardH = Math.round(
      isMobile ? Math.min(vh * 0.46, vw * 0.84) : Math.max(220, Math.min(500, vh * 0.5))
    );
    const cardW = Math.round(cardH * 0.92);
    const gap = Math.max(8, Math.round(cardH * 0.042));
    const pitch = cardW + gap;

    world.style.setProperty("--card-w", `${cardW}px`);
    world.style.setProperty("--card-h", `${cardH}px`);

    const farHeightRatio = isMobile ? 0.082 : 0.062;
    const exitHeightRatio = isMobile ? 0.86 : 1.08;

    const scaleFar = (farHeightRatio * vh) / cardH;
    const zFar = perspective - perspective / scaleFar;

    const scaleExit = (exitHeightRatio * vh) / cardH;
    const zExit = perspective - perspective / scaleExit;

    const cornerScreenX = (isMobile ? 0.16 : 0.235) * vw;
    const xCorner = cornerScreenX / scaleFar;
    const xExit = (-0.5 * vw) / scaleExit;

    const dx = xExit - xCorner;
    const dz = zExit - zFar;
    const distVE = Math.hypot(dx, dz);
    const alpha = Math.atan2(dz, -dx);

    const R = pitch * (isMobile ? 1.75 : 2.35);
    const tDist = R * Math.tan(alpha * 0.5);

    const xT1 = xCorner + tDist;
    const cx = xT1;
    const cz = zFar + R;

    const L2 = R * alpha;
    const xT2 = cx - R * Math.sin(alpha);
    const zT2 = cz - R * Math.cos(alpha);
    const L3 = Math.max(pitch * 2, distVE - tDist + cardW * 0.55);

    const xRightEdge = (0.5 * vw) / scaleFar;
    const L1Min = Math.max(pitch * 2, xRightEdge + pitch * 1.25 - xT1);

    const count = Math.ceil((L1Min + L2 + L3) / pitch);
    const totalLength = count * pitch;
    const L1 = totalLength - L2 - L3;
    const xStart = xT1 + L1;

    state.baseSpeed = pitch * 0.68;

    const dragGain = pitch / (isMobile ? 105 : 135);
    const wheelGain = pitch / 185;

    return {
      count,
      pitch,
      totalLength,
      L1,
      L1L2: L1 + L2,
      invR: 1 / R,
      xStart,
      zFar,
      cx,
      cz,
      R,
      xT2,
      zT2,
      cosA: Math.cos(alpha),
      sinA: Math.sin(alpha),
      alphaDeg: alpha * RAD_TO_DEG,
      dragGain,
      wheelGain
    };
  }

  function createCardEl(item) {
    const el = document.createElement("div");
    el.className = item.type === "spacer" ? "card is-spacer" : "card";

    if (item.type === "image") {
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.alt;
      img.loading = "eager";
      img.decoding = "async";
      img.draggable = false;
      el.appendChild(img);
    }

    return el;
  }

  function buildCards() {
    const prevRatio = track ? state.offset / track.totalLength : 0;
    const prevCount = cardEls.length;

    track = computeTrackGeometry();
    state.lastVw = window.innerWidth;
    state.lastVh = window.innerHeight;

    state.offset = prevRatio * track.totalLength;
    state.targetOffset = state.offset;
    state.lastRenderedOffset = NaN;

    const n = track.count;
    const seqLen = SLIDE_SEQUENCE.length;

    if (n !== prevCount) {
      world.textContent = "";
      cardEls = new Array(n);
      const fragment = document.createDocumentFragment();

      for (let i = 0; i < n; i++) {
        const slotFromFront = (n - 1 - i) % seqLen;
        const el = createCardEl(SLIDE_SEQUENCE[slotFromFront]);
        fragment.appendChild(el);
        cardEls[i] = el;
      }

      world.appendChild(fragment);
    }

    renderCards(true);
  }

  // Zero-allocation per-frame transform loop
  function renderCards(force = false) {
    if (!force && Math.abs(state.offset - state.lastRenderedOffset) < 0.02) return;
    state.lastRenderedOffset = state.offset;

    const t = track;
    const total = t.totalLength;
    const pitch = t.pitch;
    const L1 = t.L1;
    const L1L2 = t.L1L2;
    const xStart = t.xStart;
    const zFar = t.zFar;
    const cx = t.cx;
    const cz = t.cz;
    const R = t.R;
    const invR = t.invR;
    const xT2 = t.xT2;
    const zT2 = t.zT2;
    const cosA = t.cosA;
    const sinA = t.sinA;
    const alphaDeg = t.alphaDeg;
    const baseOffset = state.offset;

    for (let i = 0, len = cardEls.length; i < len; i++) {
      let s = (baseOffset + i * pitch) % total;
      if (s < 0) s += total;

      let x, z, rotY;

      if (s <= L1) {
        x = xStart - s;
        z = zFar;
        rotY = 0;
      } else if (s <= L1L2) {
        const theta = (s - L1) * invR;
        x = cx - R * Math.sin(theta);
        z = cz - R * Math.cos(theta);
        rotY = theta * RAD_TO_DEG;
      } else {
        const u = s - L1L2;
        x = xT2 - u * cosA;
        z = zT2 + u * sinA;
        rotY = alphaDeg;
      }

      const rx = Math.round(x * 100) * 0.01;
      const rz = Math.round(z * 100) * 0.01;
      const rr = Math.round(rotY * 1000) * 0.001;

      cardEls[i].style.transform = `translate3d(${rx}px,0,${rz}px) rotateY(${rr}deg)`;
    }
  }

  // Frame-rate independent GSAP ticker (60Hz / 120Hz / ProMotion smooth)
  gsap.ticker.lagSmoothing(500, 33);
  gsap.ticker.add((_, deltaTime) => {
    if (!track) return;

    const dt = Math.min(deltaTime * 0.001, 0.05);

    if (!state.isDragging) {
      state.targetOffset += (state.baseSpeed + state.inertiaVel) * dt;
      state.inertiaVel *= Math.exp(-INERTIA_FRICTION * dt);
      if (Math.abs(state.inertiaVel) < 0.5) state.inertiaVel = 0;
    }

    // Exponential damping: snappy while dragging, silky glide on wheel/release
    const damp = state.isDragging ? DRAG_DAMP : GLIDE_DAMP;
    state.offset += (state.targetOffset - state.offset) * (1 - Math.exp(-damp * dt));

    const total = track.totalLength;
    if (state.offset >= total || state.offset < 0) {
      const wrapShift = Math.floor(state.offset / total) * total;
      state.offset -= wrapShift;
      state.targetOffset -= wrapShift;
      state.lastRenderedOffset -= wrapShift;
    }

    renderCards();
  });

  viewport.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (!track) return;

      let rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (e.deltaMode === 1) rawDelta *= 32;
      else if (e.deltaMode === 2) rawDelta *= window.innerHeight;

      const impulse = rawDelta * track.wheelGain;
      state.targetOffset += impulse;
      state.inertiaVel = gsap.utils.clamp(
        -MAX_VELOCITY,
        MAX_VELOCITY,
        state.inertiaVel + impulse * 2.2
      );
    },
    { passive: false }
  );

  viewport.addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  viewport.addEventListener("pointerdown", (e) => {
    if (state.isDragging) return;

    state.isDragging = true;
    state.activePointerId = e.pointerId;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.lastMoveTime = performance.now();
    state.dragVel = 0;
    state.inertiaVel = 0;
    state.targetOffset = state.offset;

    viewport.classList.add("is-dragging");
    viewport.setPointerCapture(e.pointerId);
  });

  viewport.addEventListener("pointermove", (e) => {
    if (!state.isDragging || e.pointerId !== state.activePointerId || !track) return;

    const now = performance.now();
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;

    const primaryDelta = Math.abs(dx) >= Math.abs(dy) ? -dx : -dy;
    const shift = primaryDelta * track.dragGain;
    state.targetOffset += shift;

    const elapsed = Math.max(4, now - state.lastMoveTime) * 0.001;
    state.lastMoveTime = now;
    const instantVel = shift / elapsed;
    state.dragVel = state.dragVel * 0.55 + instantVel * 0.45;
  });

  function endDrag(e) {
    if (!state.isDragging || (e && e.pointerId !== state.activePointerId)) return;

    state.isDragging = false;
    state.activePointerId = null;
    viewport.classList.remove("is-dragging");

    const idleMs = performance.now() - state.lastMoveTime;
    const releaseVel = idleMs > 90 ? 0 : state.dragVel * 0.85;
    state.inertiaVel = gsap.utils.clamp(-MAX_VELOCITY, MAX_VELOCITY, releaseVel);
  }

  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  viewport.addEventListener("lostpointercapture", endDrag);

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const widthChanged = Math.abs(window.innerWidth - state.lastVw) > 2;
      const majorHeightChange = Math.abs(window.innerHeight - state.lastVh) > 120;
      if (widthChanged || majorHeightChange) {
        buildCards();
      }
    }, 90);
  });

  buildCards();

  gsap.from(".stage", {
    opacity: 0,
    duration: 1.0,
    ease: "power2.out"
  });

  gsap.from([".brand", ".tagline p"], {
    opacity: 0,
    y: 12,
    duration: 0.85,
    stagger: 0.1,
    ease: "power3.out",
    delay: 0.12
  });
})();