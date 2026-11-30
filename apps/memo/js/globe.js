/* Pookie Memo — Globe view: the live camera feed as a backdrop, every stamp
   arranged on a drag-rotatable 3D sphere in front of it. Tap a stamp to open
   it; the "POOKIE" button gives the sphere a swirl and lets it settle. */
(function (global) {
  const MAX_STAMPS = 60;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // Evenly distribute n points on a unit sphere (golden-angle spiral).
  function fibonacciSphere(n) {
    const pts = [];
    const offset = 2 / n;
    const increment = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = i * offset - 1 + offset / 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const phi = i * increment;
      pts.push({ x: Math.cos(phi) * r, y, z: Math.sin(phi) * r });
    }
    return pts;
  }

  // Rotation so a flat card sitting on this point of the sphere faces outward.
  function orientFor(v) {
    const ry = (Math.atan2(v.x, v.z) * 180) / Math.PI;
    const rx = (Math.atan2(-v.y, Math.sqrt(v.x * v.x + v.z * v.z)) * 180) / Math.PI;
    return { rx, ry };
  }

  const Globe = { open() { new Session(); } };

  function Session() {
    const root = el("section", "screen globe");
    document.body.appendChild(root);

    const video = document.createElement("video");
    video.className = "globe-cam";
    video.autoplay = true; video.playsInline = true; video.muted = true;
    let stream = null;

    const camMsg = el("div", "globe-cammsg", "Camera unavailable — enjoy the view anyway");
    camMsg.hidden = true;

    const stage = el("div", "globe-stage");
    const sphere = el("div", "globe-sphere");
    const globeEmpty = el("div", "globe-empty", "No stamps yet — punch a memory first.");
    globeEmpty.hidden = true;
    stage.append(sphere, globeEmpty);

    const top = el("div", "globe-top");
    const back = el("button", "iconbtn globe-back", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>');
    back.title = "Close"; back.setAttribute("aria-label", "Close");
    const filter = document.createElement("select"); filter.className = "globe-filter";
    top.append(back, filter);

    const swirlBtn = el("button", "globe-swirl", "✦ POOKIE");
    const handDot = el("div", "globe-handdot"); handDot.hidden = true;
    const gestureStatus = el("div", "globe-gesture-status"); gestureStatus.hidden = true;

    root.append(video, camMsg, stage, top, swirlBtn, handDot, gestureStatus);

    // ---- camera (front-facing — a mirror full of your memories) ----
    function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camMsg.hidden = false; return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 } }, audio: false })
        .then((st) => { stream = st; video.srcObject = st; video.play().catch(() => {}); startHandTracking(); })
        .catch(() => { camMsg.hidden = false; });
    }
    function stopCamera() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }

    // ---- build the sphere from stamp data ----
    async function build(collectionFilter) {
      sphere.innerHTML = "";
      let stamps = await Store.all();
      if (collectionFilter && collectionFilter !== "__all__") {
        stamps = stamps.filter((s) => (s.collection || "Uncategorized") === collectionFilter);
      }
      stamps.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      stamps = stamps.slice(0, MAX_STAMPS);

      globeEmpty.hidden = stamps.length > 0;
      if (!stamps.length) return;

      const n = stamps.length;
      const vw = window.innerWidth || 1000, vh = window.innerHeight || 700;
      sphereRadius = Math.max(150, Math.min(vw, vh) * 0.36);
      const size = Math.max(42, Math.min(88, 900 / Math.sqrt(n)));

      const pts = fibonacciSphere(n);
      stamps.forEach((s, i) => {
        const { rx, ry } = orientFor(pts[i]);
        const holder = el("div", "globe-stamp");
        holder.style.width = size + "px";
        holder._ry = ry; holder._rx = rx; holder._scatter = null;
        positionStamp(holder, 0);
        const st = Wall.stampEl(s);
        st.style.aspectRatio = s.aspectRatio || "3 / 4";
        holder.appendChild(st);
        holder._stamp = s;
        sphere.appendChild(holder);
      });
    }

    async function fillFilter() {
      const names = await Store.listCollections();
      filter.innerHTML = "";
      const allOpt = document.createElement("option"); allOpt.value = "__all__"; allOpt.textContent = "All collections";
      filter.appendChild(allOpt);
      names.sort((a, b) => a.localeCompare(b)).forEach((n) => {
        const o = document.createElement("option"); o.value = o.textContent = n; filter.appendChild(o);
      });
      filter.value = "__all__";
    }
    filter.addEventListener("change", () => build(filter.value));

    // ---- drag-to-rotate, with inertia after release ----
    let rotX = -8, rotY = 0; // slight resting tilt
    let sphereScale = 1;
    let sphereRadius = 0;
    let vX = 0, vY = 0;
    let dragging = false, moved = false, lastX = 0, lastY = 0, downX = 0, downY = 0;
    let inertiaRaf = null, autoRaf = null, swirling = false;
    let handActive = false;
    let focusedStamp = null; // a .globe-stamp locked front-and-center, or null
    let blasting = false;

    // Recomputes one stamp's placement on the sphere, optionally displaced
    // outward by its (randomly assigned, per-blast) scatter vector. Shared by
    // the initial layout, the "point to focus" resettle, and the blast.
    function positionStamp(holder, scatterProgress) {
      let extra = "";
      if (scatterProgress > 0 && holder._scatter) {
        const sc = holder._scatter;
        extra = " translate3d(" + (sc.x * scatterProgress) + "px," + (sc.y * scatterProgress) + "px," + (sc.z * scatterProgress) + "px) rotate(" + (sc.rot * scatterProgress) + "deg)";
      }
      holder.style.transform =
        "rotateY(" + holder._ry + "deg) rotateX(" + holder._rx + "deg) translateZ(" + sphereRadius + "px)" + extra + " translate(-50%,-50%)";
    }

    function applyRotation() {
      sphere.style.transform = "rotateX(" + rotX + "deg) rotateY(" + rotY + "deg) scale(" + sphereScale + ")";
    }
    applyRotation();

    function stopInertia() { if (inertiaRaf) cancelAnimationFrame(inertiaRaf); inertiaRaf = null; }
    function stepInertia() {
      rotX += vX; rotY += vY;
      vX *= 0.94; vY *= 0.94;
      applyRotation();
      if (Math.abs(vX) > 0.02 || Math.abs(vY) > 0.02) inertiaRaf = requestAnimationFrame(stepInertia);
      else inertiaRaf = null;
    }
    // gentle idle drift when nobody's touching it
    function stepAuto() {
      if (!dragging && !inertiaRaf && !swirling && !handActive && !blasting && !focusedStamp) { rotY += 0.06; applyRotation(); }
      autoRaf = requestAnimationFrame(stepAuto);
    }

    // ---- hand tracking: pinch to zoom, move your hand to spin, point to
    // focus one stamp front-and-center, a fast open-hand swipe blasts the
    // whole sphere apart (then it reforms). On-device only (bundled
    // MediaPipe model, no network). Purely additive — if the model never
    // loads or no hand is ever seen, drag still works exactly as before.
    let handTracker = null;
    let sessionClosed = false;
    const ROT_SENSITIVITY = 340; // hand moves in normalized 0..1 video space, not pixels
    let pointCandidate = null, pointCandidateSince = 0;
    const POINT_DWELL_MS = 450;
    let lastBlastAt = 0;
    const BLAST_COOLDOWN_MS = 2500;
    const BLAST_SPEED_THRESHOLD = 0.045; // normalized units/frame of hand travel

    function normalizeAngleNear(target, current) {
      let t = target;
      while (t - current > 180) t -= 360;
      while (t - current < -180) t += 360;
      return t;
    }
    function tweenRotation(targetX, targetY, dur) {
      const startX = rotX, startY = rotY, t0 = performance.now();
      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
      function tick(now) {
        if (sessionClosed) return;
        const p = Math.min(1, (now - t0) / dur);
        const e = easeOutCubic(p);
        rotX = startX + (targetX - startX) * e;
        rotY = startY + (targetY - startY) * e;
        applyRotation();
        if (p < 1 && focusedStamp) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    function lockFocus(holder) {
      if (focusedStamp === holder) return;
      if (focusedStamp) focusedStamp.classList.remove("focused");
      focusedStamp = holder;
      holder.classList.add("focused");
      stopInertia();
      const targetY = normalizeAngleNear(-holder._ry, rotY);
      const targetX = Math.max(-60, Math.min(60, -holder._rx));
      tweenRotation(targetX, targetY, 550);
    }
    function releaseFocus() {
      if (!focusedStamp) return;
      focusedStamp.classList.remove("focused");
      focusedStamp = null;
    }

    // "Blast": everything flies outward from the sphere, holds scattered a
    // moment, then eases back into formation — the orb genuinely breaks
    // apart rather than just wobbling.
    function triggerBlast() {
      if (blasting || !sphere.children.length) return;
      blasting = true;
      lastBlastAt = performance.now();
      releaseFocus();
      stopInertia();
      const holders = [...sphere.children];
      holders.forEach((h) => {
        const ang = Math.random() * Math.PI * 2;
        const dist = sphereRadius * (1.6 + Math.random() * 1.8);
        h._scatter = {
          x: Math.cos(ang) * dist,
          y: (Math.random() - 0.5) * sphereRadius * 3,
          z: Math.sin(ang) * dist,
          rot: (Math.random() - 0.5) * 720,
        };
      });
      const dur = 1700, t0 = performance.now();
      function tick(now) {
        if (sessionClosed) return;
        const t = Math.min(1, (now - t0) / dur);
        const progress = Math.sin(t * Math.PI); // 0 -> 1 (fully scattered) -> 0 (reformed)
        holders.forEach((h) => positionStamp(h, progress));
        if (t < 1) requestAnimationFrame(tick);
        else { holders.forEach((h) => { h._scatter = null; positionStamp(h, 0); }); blasting = false; }
      }
      requestAnimationFrame(tick);
    }

    function startHandTracking() {
      if (!window.Gesture || handTracker) return;
      gestureStatus.hidden = false;
      gestureStatus.textContent = "Loading gesture model…";
      window.Gesture.loadLandmarker()
        .then(() => { gestureStatus.hidden = true; })
        .catch(() => { gestureStatus.textContent = "Gesture tracking unavailable — drag still works."; setTimeout(() => { gestureStatus.hidden = true; }, 2500); });
      handTracker = window.Gesture.createTracker(video, (reading) => {
        if (!reading.present) {
          handActive = false;
          handDot.hidden = true;
          pointCandidate = null;
          releaseFocus();
          return;
        }
        handActive = true;
        gestureStatus.hidden = true;

        // The feed is mirrored on screen (scaleX(-1)) but landmarks come from
        // the raw, unmirrored frame — flip x so the dot lands where your hand
        // visually is, and so "move right on screen" spins the same way a
        // rightward pointer-drag does.
        const stageRect = stage.getBoundingClientRect();
        const screenX = (1 - reading.point.x) * stageRect.width;
        const screenY = reading.point.y * stageRect.height;
        handDot.hidden = false;
        handDot.classList.toggle("pointing", !!reading.pointing);
        handDot.style.transform = "translate(" + screenX + "px," + screenY + "px)";

        const speed = Math.hypot(reading.dx, reading.dy);
        const now = performance.now();
        if (!blasting && reading.openness > 0.6 && speed > BLAST_SPEED_THRESHOLD && now - lastBlastAt > BLAST_COOLDOWN_MS) {
          triggerBlast();
          return;
        }
        if (blasting) return; // let the blast own the sphere for a moment

        if (reading.pointing) {
          const hitEl = document.elementFromPoint(stageRect.left + screenX, stageRect.top + screenY);
          const hit = hitEl && hitEl.closest(".globe-stamp");
          if (hit) {
            if (hit !== pointCandidate) { pointCandidate = hit; pointCandidateSince = now; }
            else if (now - pointCandidateSince >= POINT_DWELL_MS) lockFocus(hit);
          } else {
            pointCandidate = null;
            releaseFocus();
          }
        } else {
          pointCandidate = null;
          releaseFocus();
        }

        if (!focusedStamp) {
          stopInertia(); // a live hand takes over from momentum
          rotY += -reading.dx * ROT_SENSITIVITY;
          rotX = Math.max(-85, Math.min(85, rotX - reading.dy * ROT_SENSITIVITY));
          // pinch closed (~0) shrinks the sphere, spread open (~1) grows it
          sphereScale = 0.7 + reading.openness * 0.6;
          applyRotation();
        }
      });
    }
    function stopHandTracking() {
      if (handTracker) { handTracker.stop(); handTracker = null; }
      handActive = false;
      handDot.hidden = true;
      gestureStatus.hidden = true;
      releaseFocus();
    }

    stage.addEventListener("pointerdown", (e) => {
      stopInertia();
      dragging = true; moved = false;
      downX = lastX = e.clientX; downY = lastY = e.clientY;
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
      rotY += dx * 0.35; rotX = Math.max(-85, Math.min(85, rotX - dy * 0.35));
      vX = -dy * 0.35; vY = dx * 0.35;
      lastX = e.clientX; lastY = e.clientY;
      applyRotation();
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      if (!moved) {
        const node = e.target.closest(".globe-stamp");
        if (node && node._stamp) openStamp(node);
        return;
      }
      inertiaRaf = requestAnimationFrame(stepInertia);
    }
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    function openStamp(node) {
      const s = node._stamp;
      node.classList.add("picked");
      setTimeout(() => { node.classList.remove("picked"); Wall.openDetail(s, s.collection); }, 160);
    }

    // ---- "POOKIE" swirl: a few extra spins, then eases to a nice resting angle ----
    swirlBtn.addEventListener("click", () => {
      if (swirling || !sphere.children.length) return;
      swirling = true; stopInertia();
      const startX = rotX, startY = rotY;
      const targetY = startY + 360 * (2 + Math.random() * 0.5);
      const targetX = -8;
      const dur = 1400, t0 = performance.now();
      const easeOutBack = (t) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
      function tick(now) {
        const p = Math.min(1, (now - t0) / dur);
        rotY = startY + (targetY - startY) * easeOutBack(p);
        rotX = startX + (targetX - startX) * Math.min(1, p / 0.7);
        applyRotation();
        if (p < 1) requestAnimationFrame(tick);
        else { rotY = ((targetY % 360) + 360) % 360; rotX = targetX; applyRotation(); swirling = false; }
      }
      requestAnimationFrame(tick);
    });

    back.addEventListener("click", close);
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);

    let _rz;
    function onResize() { clearTimeout(_rz); _rz = setTimeout(() => build(filter.value), 200); }
    window.addEventListener("resize", onResize);

    function close() {
      sessionClosed = true;
      stopHandTracking();
      stopCamera();
      stopInertia();
      if (autoRaf) cancelAnimationFrame(autoRaf);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      root.remove();
    }

    fillFilter().then(() => build("__all__"));
    startCamera();
    autoRaf = requestAnimationFrame(stepAuto);
  }

  global.Globe = Globe;
})(window);
