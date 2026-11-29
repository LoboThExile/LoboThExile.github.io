(() => {
  'use strict';

  const canvas = document.getElementById('sky-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const FALLBACKS = {
    accent: '#8ea2ff',
    accent2: '#ff9eb5',
    textPrimary: '#eef0ff',
  };

  const REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DESKTOP_BREAKPOINT = 768;
  const STAR_COUNT_DESKTOP = 80;
  const STAR_COUNT_MOBILE = 35;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let bridges = [];
  let shootingStar = null;
  let nextShootingStarAt = 0;

  let rafId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let resizeTimer = 0;
  let isReducedMotion = REDUCED_MOTION_QUERY.matches;

  let palette = {
    accent: { r: 142, g: 162, b: 255 },
    accent2: { r: 255, g: 158, b: 181 },
    textPrimary: { r: 238, g: 240, b: 255 },
  };

  function parseColor(value, fallbackHex) {
    const raw = (value || '').trim() || fallbackHex;

    if (raw.startsWith('#')) {
      let hex = raw.slice(1);
      if (hex.length === 3 || hex.length === 4) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      if (hex.length >= 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
          return { r, g, b };
        }
      }
    }

    const rgbMatch = raw.match(/rgba?\(\s*(\d+)\s*[,\s]\s*(\d+)\s*[,\s]\s*(\d+)/i);
    if (rgbMatch) {
      return {
        r: Number(rgbMatch[1]),
        g: Number(rgbMatch[2]),
        b: Number(rgbMatch[3]),
      };
    }

    return raw === fallbackHex ? { r: 238, g: 240, b: 255 } : parseColor(fallbackHex, fallbackHex);
  }

  function rgba(rgb, alpha) {
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  function refreshPalette() {
    const styles = getComputedStyle(document.documentElement);
    palette = {
      accent: parseColor(styles.getPropertyValue('--accent'), FALLBACKS.accent),
      accent2: parseColor(styles.getPropertyValue('--accent-2'), FALLBACKS.accent2),
      textPrimary: parseColor(styles.getPropertyValue('--text-primary'), FALLBACKS.textPrimary),
    };
  }

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildStars() {
    const count = width >= DESKTOP_BREAKPOINT ? STAR_COUNT_DESKTOP : STAR_COUNT_MOBILE;
    const next = [];

    for (let i = 0; i < count; i += 1) {
      const tintRoll = Math.random();
      const tint = tintRoll < 0.72 ? 'textPrimary' : tintRoll < 0.9 ? 'accent' : 'accent2';

      next.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: randomRange(0.65, 1.75),
        baseAlpha: randomRange(0.22, 0.72),
        twinkleAmp: randomRange(0.12, 0.34),
        twinkleSpeed: randomRange(0.45, 1.35),
        phase: Math.random() * Math.PI * 2,
        parallax: randomRange(0.015, 0.045),
        tint,
      });
    }

    stars = next;
  }

  function buildBridges() {
    const configs = [
      {
        yRatio: 0.24,
        speed: 4.5,
        parallax: 0.04,
        strokeAlpha: 0.055,
        tickAlpha: 0.04,
        lanternAlpha: 0.09,
        spacing: 54,
        lanternEvery: 4,
        tint: 'accent',
      },
      {
        yRatio: 0.56,
        speed: -6.2,
        parallax: 0.075,
        strokeAlpha: 0.08,
        tickAlpha: 0.055,
        lanternAlpha: 0.11,
        spacing: 44,
        lanternEvery: 3,
        tint: 'accent2',
      },
      {
        yRatio: 0.82,
        speed: 3.4,
        parallax: 0.11,
        strokeAlpha: 0.065,
        tickAlpha: 0.045,
        lanternAlpha: 0.1,
        spacing: 62,
        lanternEvery: 5,
        tint: 'accent',
      },
    ];

    bridges = configs.map((cfg) => ({
      ...cfg,
      offset: Math.random() * cfg.spacing * cfg.lanternEvery,
      railGap: 5,
      tickHeight: 10,
    }));
  }

  function scheduleNextShootingStar(now) {
    nextShootingStarAt = now + randomRange(12000, 20000);
  }

  function spawnShootingStar() {
    const startX = randomRange(width * 0.12, width * 0.82);
    const startY = randomRange(height * 0.06, height * 0.36);
    const angle = randomRange(0.32, 0.62); // downward-right diagonal
    const speed = randomRange(680, 960);

    shootingStar = {
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: randomRange(90, 145),
      duration: randomRange(0.65, 0.95),
      age: 0,
      useAccent: Math.random() < 0.65,
    };
  }

  function syncSize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildStars();
    if (!bridges.length) {
      buildBridges();
    }
  }

  function drawStars(timeSec, scrollY) {
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const twinkle = Math.sin(timeSec * s.twinkleSpeed + s.phase) * s.twinkleAmp;
      const alpha = Math.max(0.06, Math.min(0.92, s.baseAlpha + twinkle));
      const y = ((s.y - scrollY * s.parallax) % height + height) % height;

      ctx.fillStyle = rgba(palette[s.tint], alpha);
      ctx.beginPath();
      ctx.arc(s.x, y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBridges(timeSec, scrollY) {
    for (let i = 0; i < bridges.length; i += 1) {
      const b = bridges[i];
      const baseY = b.yRatio * height - scrollY * b.parallax;
      if (baseY < -30 || baseY > height + 30) continue;

      const span = b.spacing * b.lanternEvery;
      const drift = ((b.offset + timeSec * b.speed) % span + span) % span;
      const startX = -span + drift;

      // Upper rail & main plank line
      ctx.strokeStyle = rgba(palette.textPrimary, b.strokeAlpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(width, baseY);
      ctx.moveTo(0, baseY - b.railGap);
      ctx.lineTo(width, baseY - b.railGap);
      ctx.stroke();

      // Vertical support ticks & lantern dots
      ctx.strokeStyle = rgba(palette.textPrimary, b.tickAlpha);
      ctx.beginPath();
      let stepIndex = 0;
      for (let x = startX; x <= width + b.spacing; x += b.spacing) {
        if (x >= -12 && x <= width + 12) {
          ctx.moveTo(x, baseY - b.railGap);
          ctx.lineTo(x, baseY + b.tickHeight);
        }
        stepIndex += 1;
      }
      ctx.stroke();

      const lanternColor = palette[b.tint];
      stepIndex = 0;
      for (let x = startX; x <= width + b.spacing; x += b.spacing) {
        if (stepIndex % b.lanternEvery === 0 && x >= -16 && x <= width + 16) {
          const ly = baseY - b.railGap - 3;

          // Subtle soft halo (kept <= 0.12 total opacity)
          ctx.fillStyle = rgba(lanternColor, b.lanternAlpha * 0.35);
          ctx.beginPath();
          ctx.arc(x, ly, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Lantern core dot
          ctx.fillStyle = rgba(lanternColor, b.lanternAlpha);
          ctx.beginPath();
          ctx.arc(x, ly, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        stepIndex += 1;
      }
    }
  }

  function drawShootingStar(dt) {
    if (!shootingStar) return;

    shootingStar.age += dt;
    const progress = shootingStar.age / shootingStar.duration;
    if (progress >= 1) {
      shootingStar = null;
      return;
    }

    shootingStar.x += shootingStar.vx * dt;
    shootingStar.y += shootingStar.vy * dt;

    const fade = Math.sin(progress * Math.PI);
    const speedMag = Math.hypot(shootingStar.vx, shootingStar.vy);
    const nx = shootingStar.vx / speedMag;
    const ny = shootingStar.vy / speedMag;

    const tailX = shootingStar.x - nx * shootingStar.length;
    const tailY = shootingStar.y - ny * shootingStar.length;
    const headColor = shootingStar.useAccent ? palette.accent : palette.textPrimary;

    const grad = ctx.createLinearGradient(tailX, tailY, shootingStar.x, shootingStar.y);
    grad.addColorStop(0, rgba(headColor, 0));
    grad.addColorStop(0.7, rgba(headColor, 0.32 * fade));
    grad.addColorStop(1, rgba(palette.textPrimary, 0.85 * fade));

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(shootingStar.x, shootingStar.y);
    ctx.stroke();
  }

  function renderFrame(dt, now) {
    ctx.clearRect(0, 0, width, height);

    const scrollY = window.scrollY || 0;
    const timeSec = elapsed;

    drawBridges(timeSec, scrollY);
    drawStars(timeSec, scrollY);

    if (!isReducedMotion) {
      if (!shootingStar && now >= nextShootingStarAt) {
        spawnShootingStar();
        scheduleNextShootingStar(now);
      }
      drawShootingStar(dt);
    }
  }

  function tick(now) {
    if (document.hidden || isReducedMotion) {
      rafId = 0;
      return;
    }

    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    elapsed += dt;

    renderFrame(dt, now);
    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (isReducedMotion || document.hidden || rafId) return;
    lastTime = performance.now();
    if (!nextShootingStarAt) {
      scheduleNextShootingStar(lastTime);
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function renderStaticFrame() {
    stopLoop();
    shootingStar = null;
    renderFrame(0, performance.now());
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      stopLoop();
    } else if (!isReducedMotion) {
      startLoop();
    }
  }

  function handleResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      syncSize();
      if (isReducedMotion) {
        renderStaticFrame();
      }
    }, 150);
  }

  function handleReducedMotionChange(event) {
    isReducedMotion = event.matches;
    if (isReducedMotion) {
      renderStaticFrame();
    } else {
      startLoop();
    }
  }

  function handlePaletteReady() {
    refreshPalette();
    if (isReducedMotion) {
      renderStaticFrame();
    }
  }

  // Initialize
  refreshPalette();
  syncSize();

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('resize', handleResize, { passive: true });
  window.addEventListener('palette:ready', handlePaletteReady);
  document.addEventListener('palette:ready', handlePaletteReady);

  if (typeof REDUCED_MOTION_QUERY.addEventListener === 'function') {
    REDUCED_MOTION_QUERY.addEventListener('change', handleReducedMotionChange);
  }

  if (isReducedMotion) {
    renderStaticFrame();
  } else {
    startLoop();
  }
})();
