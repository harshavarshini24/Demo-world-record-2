(() => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    console.error("Game canvas element (#game-canvas) not found.");
    return;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.error("Unable to initialize 2D rendering context.");
    return;
  }

  const hudLevel = document.getElementById("hud-level");
  const hudObjective = document.getElementById("hud-objective");
  const hudTime = document.getElementById("hud-time");
  const hudScore = document.getElementById("hud-score");
  const hudStatus = document.getElementById("hud-status");
  const btnRestart = document.getElementById("btn-restart");
  const btnStart = document.getElementById("btn-start");
  const titleOverlay = document.getElementById("title-overlay");

  const WORLD_W = 1280;
  const WORLD_H = 720;

  const COLORS = {
    bgOuter: "#070c18",
    bgInner: "#0d172b",
    gridMinor: "rgba(56, 217, 255, 0.055)",
    gridMajor: "rgba(56, 217, 255, 0.12)",
    wallFill: "#131f38",
    wallTop: "#1c2c4d",
    wallEdge: "rgba(72, 235, 255, 0.55)",
    cyan: "#38f2ff",
    cyanSoft: "rgba(56, 242, 255, 0.25)",
    magenta: "#ff38b8",
    magentaSoft: "rgba(255, 56, 184, 0.25)",
    emitterBody: "#1b2740",
    emitterRim: "#6c84b5",
    text: "#dff8ff",
    textMuted: "rgba(182, 216, 240, 0.65)",
  };

  const WALLS = [
    // Perimeter walls
    { x: 0, y: 0, w: WORLD_W, h: 36 },
    { x: 0, y: WORLD_H - 36, w: WORLD_W, h: 36 },
    { x: 0, y: 0, w: 36, h: WORLD_H },
    { x: WORLD_W - 36, y: 0, w: 36, h: 268 },
    { x: WORLD_W - 36, y: 452, w: 36, h: WORLD_H - 452 },

    // Interior lab pillars / dividers
    { x: 256, y: 36, w: 32, h: 212 },
    { x: 256, y: 472, w: 32, h: 212 },
    { x: 560, y: 216, w: 32, h: 288 },
    { x: 864, y: 36, w: 32, h: 244 },
    { x: 864, y: 440, w: 32, h: 244 },
  ];

  const EMITTERS = [
    { x1: 272, y1: 248, x2: 272, y2: 472, color: "magenta", phase: 0.0 },
    { x1: 576, y1: 36, x2: 576, y2: 216, color: "cyan", phase: 1.2 },
    { x1: 576, y1: 504, x2: 576, y2: 684, color: "magenta", phase: 2.1 },
    { x1: 880, y1: 280, x2: 880, y2: 440, color: "magenta", phase: 0.7 },
  ];

  const EXIT_ZONE = {
    x: WORLD_W - 36,
    y: 268,
    w: 36,
    h: 184,
  };

  const PLAYER_SPAWN = {
    x: 144,
    y: 360,
  };

  const player = {
    x: PLAYER_SPAWN.x,
    y: PLAYER_SPAWN.y,
    radius: 16,
    speed: 260,
    facingX: 1,
    facingY: 0,
    moving: false,
  };

  const keys = new Set();

  const MOVEMENT_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
  ]);

  const state = {
    started: false,
    level: 1,
    objective: "Reach the EXIT",
    elapsedSec: 0,
    score: 0,
    status: "Ready",
  };

  let viewW = WORLD_W;
  let viewH = WORLD_H;
  let lastFrameMs = performance.now();

  function formatTime(totalSec) {
    const whole = Math.max(0, Math.floor(totalSec));
    const mins = String(Math.floor(whole / 60)).padStart(2, "0");
    const secs = String(whole % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function syncHud() {
    if (hudLevel) hudLevel.textContent = String(state.level).padStart(2, "0");
    if (hudObjective) hudObjective.textContent = state.objective;
    if (hudTime) hudTime.textContent = formatTime(state.elapsedSec);
    if (hudScore) hudScore.textContent = String(state.score);
    if (hudStatus) hudStatus.textContent = state.status;
  }

  function resetPlayer() {
    player.x = PLAYER_SPAWN.x;
    player.y = PLAYER_SPAWN.y;
    player.facingX = 1;
    player.facingY = 0;
    player.moving = false;
  }

  function startSession() {
    state.started = true;
    state.elapsedSec = 0;
    state.score = 0;
    state.status = "Active";
    resetPlayer();
    if (titleOverlay) titleOverlay.classList.add("is-hidden");
    syncHud();
  }

  function restartSession() {
    state.elapsedSec = 0;
    state.score = 0;
    resetPlayer();
    if (state.started) {
      state.status = "Restarted";
    } else {
      state.status = "Ready";
    }
    syncHud();
  }

  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function updatePlayer(dtSec) {
    if (!state.started) {
      player.moving = false;
      return;
    }

    let ix = 0;
    let iy = 0;

    if (keys.has("ArrowLeft") || keys.has("KeyA")) ix -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) ix += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) iy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) iy += 1;

    if (ix === 0 && iy === 0) {
      player.moving = false;
      return;
    }

    const len = Math.hypot(ix, iy);
    ix /= len;
    iy /= len;

    player.facingX = ix;
    player.facingY = iy;
    player.moving = true;

    const moveX = ix * player.speed * dtSec;
    const moveY = iy * player.speed * dtSec;

    // Axis-separated collision for smooth wall sliding
    const nextX = Math.max(
      player.radius,
      Math.min(WORLD_W - player.radius, player.x + moveX)
    );
    if (!WALLS.some((wall) => circleIntersectsRect(nextX, player.y, player.radius, wall))) {
      player.x = nextX;
    }

    const nextY = Math.max(
      player.radius,
      Math.min(WORLD_H - player.radius, player.y + moveY)
    );
    if (!WALLS.some((wall) => circleIntersectsRect(player.x, nextY, player.radius, wall))) {
      player.y = nextY;
    }
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    viewW = Math.max(1, rect.width);
    viewH = Math.max(1, rect.height);

    canvas.width = Math.max(1, Math.floor(viewW * dpr));
    canvas.height = Math.max(1, Math.floor(viewH * dpr));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawFloor() {
    const bgGrad = ctx.createRadialGradient(
      WORLD_W * 0.5,
      WORLD_H * 0.5,
      80,
      WORLD_W * 0.5,
      WORLD_H * 0.5,
      WORLD_W * 0.62
    );
    bgGrad.addColorStop(0, COLORS.bgInner);
    bgGrad.addColorStop(1, COLORS.bgOuter);

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    const step = 40;
    const majorEvery = 4;

    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_W; x += step) {
      ctx.strokeStyle = (x / step) % majorEvery === 0 ? COLORS.gridMajor : COLORS.gridMinor;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, WORLD_H);
      ctx.stroke();
    }

    for (let y = 0; y <= WORLD_H; y += step) {
      ctx.strokeStyle = (y / step) % majorEvery === 0 ? COLORS.gridMajor : COLORS.gridMinor;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(WORLD_W, y + 0.5);
      ctx.stroke();
    }

    ctx.save();
    ctx.strokeStyle = "rgba(56, 242, 255, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(96, 312, 96, 96);
    ctx.fillStyle = "rgba(56, 242, 255, 0.06)";
    ctx.fillRect(96, 312, 96, 96);
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ENTRY", 144, 360);
    ctx.restore();
  }

  function drawWalls() {
    for (const wall of WALLS) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.fillRect(wall.x + 4, wall.y + 4, wall.w, wall.h);

      ctx.fillStyle = COLORS.wallFill;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

      ctx.fillStyle = COLORS.wallTop;
      ctx.fillRect(wall.x + 3, wall.y + 3, Math.max(0, wall.w - 6), Math.max(0, wall.h - 6));

      ctx.strokeStyle = COLORS.wallEdge;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(wall.x + 0.5, wall.y + 0.5, wall.w - 1, wall.h - 1);
    }
  }

  function drawLaserEmitterNode(x, y, accent) {
    ctx.save();
    ctx.fillStyle = COLORS.emitterBody;
    ctx.strokeStyle = COLORS.emitterRim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLasers(timeSec) {
    for (const beam of EMITTERS) {
      const pulse = 0.8 + 0.2 * Math.sin(timeSec * 3.0 + beam.phase);
      const mainColor = beam.color === "cyan" ? COLORS.cyan : COLORS.magenta;
      const glowColor = beam.color === "cyan" ? COLORS.cyanSoft : COLORS.magentaSoft;

      ctx.save();
      ctx.lineCap = "round";

      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 12 * pulse;
      ctx.shadowColor = mainColor;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 3.2;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.1;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
      ctx.restore();

      drawLaserEmitterNode(beam.x1, beam.y1, mainColor);
      drawLaserEmitterNode(beam.x2, beam.y2, mainColor);
    }
  }

  function drawExit(timeSec) {
    const pulse = 0.75 + 0.25 * Math.sin(timeSec * 2.4);
    const { x, y, w, h } = EXIT_ZONE;

    ctx.save();
    const floorGlow = ctx.createLinearGradient(x - 140, 0, x, 0);
    floorGlow.addColorStop(0, "rgba(56, 242, 255, 0)");
    floorGlow.addColorStop(1, `rgba(56, 242, 255, ${0.18 * pulse})`);
    ctx.fillStyle = floorGlow;
    ctx.fillRect(x - 140, y, 140, h);

    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 20 * pulse;
    ctx.fillStyle = "rgba(56, 242, 255, 0.22)";
    ctx.fillRect(x + 4, y + 6, w - 10, h - 12);

    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 4, y + 6, w - 10, h - 12);

    ctx.shadowBlur = 8;
    ctx.strokeStyle = `rgba(56, 242, 255, ${0.5 + 0.35 * pulse})`;
    ctx.lineWidth = 2;
    const cy = y + h / 2;
    for (let i = 0; i < 3; i++) {
      const cx = x - 62 + i * 18;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 10);
      ctx.lineTo(cx + 4, cy);
      ctx.lineTo(cx - 6, cy + 10);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("EXIT", x - 86, cy);
    ctx.restore();
  }

  function drawPlayer(timeSec) {
    const idlePulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8);
    const bobY = player.moving ? 0 : Math.sin(timeSec * 4.2) * 2.2;
    const px = player.x;
    const py = player.y + bobY;
    const r = player.radius;

    ctx.save();
    // Soft ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + r + 2, r * 0.85, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle pulsing aura ring
    ctx.strokeStyle = `rgba(56, 242, 255, ${0.28 + 0.35 * idlePulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, r + 4 + idlePulse * 3, 0, Math.PI * 2);
    ctx.stroke();

    // Outer suit body
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#0e223d";
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner core plate
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#1c3f66";
    ctx.beginPath();
    ctx.arc(px, py, r * 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Directional visor glow
    const vx = px + player.facingX * (r * 0.52);
    const vy = py + player.facingY * (r * 0.52);
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#e6fdff";
    ctx.beginPath();
    ctx.arc(vx, vy, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(nowMs) {
    const dtSec = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;

    if (state.started) {
      state.elapsedSec += dtSec;
      if (hudTime) hudTime.textContent = formatTime(state.elapsedSec);
    }

    updatePlayer(dtSec);

    const timeSec = nowMs * 0.001;
    const scale = Math.min(viewW / WORLD_W, viewH / WORLD_H);
    const offsetX = (viewW - WORLD_W * scale) / 2;
    const offsetY = (viewH - WORLD_H * scale) / 2;

    ctx.clearRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawFloor();
    drawExit(timeSec);
    drawLasers(timeSec);
    drawWalls();
    drawPlayer(timeSec);

    ctx.restore();
    requestAnimationFrame(render);
  }

  function handleKeyDown(event) {
    if (MOVEMENT_KEYS.has(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.code);
  }

  function handleWindowBlur() {
    keys.clear();
  }

  if (btnStart) btnStart.addEventListener("click", startSession);
  if (btnRestart) btnRestart.addEventListener("click", restartSession);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  syncHud();
  requestAnimationFrame(render);
})();
