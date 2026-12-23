/* ==========================================================================
   MERUX — FULL-PAGE 3D PERSPECTIVE DOT-WAVE CANVAS (site/wave-bg.js)
   Pure 2D Canvas | Scroll parallax | Dark/Light reactive | DPR <= 2
   Pauses automatically on hidden tab, #view-chat, or prefers-reduced-motion
   ========================================================================== */
(() => {
  "use strict";

  const canvas = document.getElementById("wave-bg-canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const landingEl = document.getElementById("view-landing");
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0;
  let height = 0;
  let rafId = 0;
  let isRunning = false;
  let phase = 0;
  let scrollY = window.scrollY || 0;

  const COLS = 40;
  const ROWS = 22;

  function isLightTheme() {
    return document.documentElement.getAttribute("data-theme") === "light";
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
    height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 800);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(t) {
    const light = isLightTheme();
    ctx.clearRect(0, 0, width, height);

    // Subtle atmospheric dome glow behind the perspective arch
    const aura = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      Math.min(width, height) * 0.04,
      width * 0.5,
      height * 0.52,
      Math.max(width, height) * 0.62
    );
    if (light) {
      aura.addColorStop(0, "rgba(16, 185, 129, 0.22)");
      aura.addColorStop(0.42, "rgba(20, 184, 166, 0.11)");
      aura.addColorStop(0.72, "rgba(14, 165, 233, 0.05)");
      aura.addColorStop(1, "rgba(246, 248, 250, 0)");
    } else {
      aura.addColorStop(0, "rgba(16, 185, 129, 0.18)");
      aura.addColorStop(0.48, "rgba(13, 148, 136, 0.08)");
      aura.addColorStop(1, "rgba(4, 9, 11, 0)");
    }
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, width, height);

    if (light) {
      const floorTint = ctx.createLinearGradient(0, height * 0.55, 0, height);
      floorTint.addColorStop(0, "rgba(5, 150, 105, 0)");
      floorTint.addColorStop(1, "rgba(5, 150, 105, 0.09)");
      ctx.fillStyle = floorTint;
      ctx.fillRect(0, height * 0.55, width, height * 0.45);
    }

    // Scroll-coupled gentle parallax offset
    const parallax = scrollY * 0.0014;
    const horizonY = height * 0.22;
    const spreadX = width * 1.18;

    for (let r = 0; r < ROWS; r++) {
      const depth = r / (ROWS - 1);
      const persp = 0.24 + depth * 0.98;
      const baseY = horizonY + Math.pow(depth, 1.32) * (height * 0.86);
      const rowWidth = spreadX * persp;
      const startX = (width - rowWidth) * 0.5;
      const radius = light ? 1.05 + depth * 2.25 : 0.85 + depth * 2.05;
      const baseAlpha = light
        ? Math.min(0.76, 0.18 + depth * 0.56)
        : Math.min(0.76, 0.09 + depth * 0.54);

      const rowPts = light ? [] : null;

      for (let c = 0; c < COLS; c++) {
        const u = c / (COLS - 1);
        const wave =
          Math.sin(u * 5.0 + t * 0.85 + depth * 2.5 + parallax) * 16 * persp +
          Math.cos(u * 3.1 - t * 0.58 + depth * 3.2 - parallax * 0.7) * 10 * persp;
        const x = startX + u * rowWidth;
        const y = baseY + wave;

        if (light) rowPts.push([x, y]);
      }

      // Delicate topographic contour line per row in Light Theme
      if (light && rowPts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(rowPts[0][0], rowPts[0][1]);
        for (let i = 1; i < rowPts.length; i++) {
          ctx.lineTo(rowPts[i][0], rowPts[i][1]);
        }
        const lineAlpha = (0.05 + depth * 0.16).toFixed(3);
        ctx.strokeStyle = `rgba(4, 120, 87, ${lineAlpha})`;
        ctx.lineWidth = 0.75 + depth * 0.55;
        ctx.stroke();
      }

      for (let c = 0; c < COLS; c++) {
        const u = c / (COLS - 1);
        let x, y;
        if (light) {
          x = rowPts[c][0];
          y = rowPts[c][1];
        } else {
          const wave =
            Math.sin(u * 5.0 + t * 0.85 + depth * 2.5 + parallax) * 16 * persp +
            Math.cos(u * 3.1 - t * 0.58 + depth * 3.2 - parallax * 0.7) * 10 * persp;
          x = startX + u * rowWidth;
          y = baseY + wave;
        }

        if (y < -12 || y > height + 12 || x < -12 || x > width + 12) continue;

        const mix = Math.sin(u * Math.PI) * 0.6 + depth * 0.4;
        if (light) {
          const g = Math.round(106 + mix * 32);
          const b = Math.round(82 + mix * 26);
          ctx.fillStyle = `rgba(4, ${g}, ${b}, ${baseAlpha.toFixed(3)})`;
        } else {
          const g = Math.round(185 + mix * 27);
          const b = Math.round(129 + mix * 62);
          ctx.fillStyle = `rgba(16, ${g}, ${b}, ${baseAlpha.toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function tick() {
    if (!isRunning) return;
    phase += 0.02;
    draw(phase);
    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (prefersReduced || isRunning || document.hidden) return;
    if (landingEl && landingEl.hidden) return;
    isRunning = true;
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    isRunning = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  resize();
  draw(0);
  start();

  window.addEventListener("resize", () => {
    resize();
    if (prefersReduced || !isRunning) draw(phase);
  }, { passive: true });

  window.addEventListener("scroll", () => {
    scrollY = window.scrollY || 0;
    if (prefersReduced || !isRunning) draw(phase);
  }, { passive: true });

  window.addEventListener("merux:theme", () => {
    draw(phase);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  if (landingEl && "MutationObserver" in window) {
    const mo = new MutationObserver(() => {
      if (landingEl.hidden) stop();
      else {
        draw(phase);
        start();
      }
    });
    mo.observe(landingEl, { attributes: true, attributeFilter: ["hidden"] });
  }
})();
