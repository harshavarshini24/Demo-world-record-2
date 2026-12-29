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
  const hudObjectives = document.getElementById("hud-objectives");
  const hudTime = document.getElementById("hud-time");
  const hudScore = document.getElementById("hud-score");
  const hudStatus = document.getElementById("hud-status");
  const btnRestart = document.getElementById("btn-restart");
  const btnMute = document.getElementById("btn-mute");
  const btnStart = document.getElementById("btn-start");
  const titleOverlay = document.getElementById("title-overlay");
  const overlayKicker = document.getElementById("overlay-kicker");
  const overlayTitle = document.getElementById("title-heading");
  const overlayCopy = document.getElementById("overlay-copy");
  const tutorialBanner = document.getElementById("tutorial-banner");
  const tutorialStepEl = document.getElementById("tutorial-step");
  const tutorialTextEl = document.getElementById("tutorial-text");
  const btnSkipTutorial = document.getElementById("btn-skip-tutorial");

  const GAME_STATE = {
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
  };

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

  const LEVELS = [
    {
      number: 1,
      name: "TRAINING ROOM",
      objective: "Hit switch, cross gate, EXIT",
      spawn: { x: 144, y: 360 },
      exitZone: { x: WORLD_W - 36, y: 268, w: 36, h: 184 },
      walls: [
        // Perimeter walls
        { x: 0, y: 0, w: WORLD_W, h: 36 },
        { x: 0, y: WORLD_H - 36, w: WORLD_W, h: 36 },
        { x: 0, y: 0, w: 36, h: WORLD_H },
        { x: WORLD_W - 36, y: 0, w: 36, h: 268 },
        { x: WORLD_W - 36, y: 452, w: 36, h: WORLD_H - 452 },

        // Central static obstacle dividing the training room cleanly
        { x: 420, y: 236, w: 120, h: 248 },

        // Laser gate bulkhead walls (top & bottom of the single exit lane)
        { x: 820, y: 36, w: 36, h: 224 },
        { x: 820, y: 460, w: 36, h: 224 },
      ],
      emitters: [
        {
          id: "laser-gate-1",
          x1: 838, y1: 260, x2: 838, y2: 460,
          color: "magenta",
          alwaysOn: true,
          onDuration: 999,
          offDuration: 0,
          warningDuration: 0,
          cycleOffset: 0,
        },
      ],
      switches: [
        {
          id: "sw-gate-1",
          x: 660,
          y: 168,
          radius: 20,
          interactRadius: 68,
          targetLaserId: "laser-gate-1",
          disableDuration: 10.0,
        },
      ],
      targets: [],
    },
    {
      number: 2,
      name: "DUAL CORES",
      objective: "Collect A & B to unlock EXIT",
      spawn: { x: 120, y: 360 },
      exitZone: { x: WORLD_W - 36, y: 268, w: 36, h: 184 },
      walls: [
        // Perimeter walls
        { x: 0, y: 0, w: WORLD_W, h: 36 },
        { x: 0, y: WORLD_H - 36, w: WORLD_W, h: 36 },
        { x: 0, y: 0, w: 36, h: 720 },
        { x: WORLD_W - 36, y: 0, w: 36, h: 268 },
        { x: WORLD_W - 36, y: 452, w: 36, h: 268 },

        // Split horizontal divider creating readable upper & lower lanes
        { x: 260, y: 342, w: 540, h: 36 },

        // Guard pillars near exit
        { x: 960, y: 36, w: 32, h: 200 },
        { x: 960, y: 484, w: 32, h: 200 },
      ],
      emitters: [
        {
          id: "l2-upper",
          x1: 520, y1: 36, x2: 520, y2: 342,
          color: "cyan",
          onDuration: 2.6,
          offDuration: 1.8,
          warningDuration: 0.9,
          cycleOffset: 0.0,
          moveX: 90,
          movePeriod: 4.8,
        },
        {
          id: "l2-lower",
          x1: 520, y1: 378, x2: 520, y2: 684,
          color: "magenta",
          onDuration: 2.6,
          offDuration: 1.8,
          warningDuration: 0.9,
          cycleOffset: 2.4,
          moveX: 90,
          movePeriod: 4.8,
        },
      ],
      switches: [
        {
          id: "sw-l2-upper",
          x: 340,
          y: 180,
          radius: 18,
          interactRadius: 62,
          targetLaserId: "l2-upper",
          disableDuration: 7.0,
        },
        {
          id: "sw-l2-lower",
          x: 340,
          y: 540,
          radius: 18,
          interactRadius: 62,
          targetLaserId: "l2-lower",
          disableDuration: 7.0,
        },
      ],
      targets: [
        { id: "core-a", label: "Core A", x: 740, y: 180, radius: 18 },
        { id: "core-b", label: "Core B", x: 740, y: 540, radius: 18 },
      ],
    },
    {
      number: 3,
      name: "FINAL VAULT",
      objective: "Collect A & B, disable gate, EXIT",
      spawn: { x: 120, y: 360 },
      exitZone: { x: WORLD_W - 36, y: 268, w: 36, h: 184 },
      walls: [
        // Perimeter walls
        { x: 0, y: 0, w: WORLD_W, h: 36 },
        { x: 0, y: WORLD_H - 36, w: WORLD_W, h: 36 },
        { x: 0, y: 0, w: 36, h: 720 },
        { x: WORLD_W - 36, y: 0, w: 36, h: 268 },
        { x: WORLD_W - 36, y: 452, w: 36, h: 268 },

        // Compact central cover obstacle (safe pause spot between sweeps)
        { x: 470, y: 296, w: 96, h: 128 },

        // Extra vertical baffle near the upper/lower core alcoves
        { x: 740, y: 240, w: 32, h: 240 },

        // Final exit gate bulkheads
        { x: 960, y: 36, w: 36, h: 232 },
        { x: 960, y: 452, w: 36, h: 232 },
      ],
      emitters: [
        {
          id: "l3-sweep",
          x1: 370, y1: 36, x2: 370, y2: 684,
          color: "cyan",
          onDuration: 2.2,
          offDuration: 1.5,
          warningDuration: 0.8,
          cycleOffset: 0.0,
          moveX: 55,
          movePeriod: 4.2,
        },
        {
          id: "l3-gate",
          x1: 978, y1: 268, x2: 978, y2: 452,
          color: "magenta",
          alwaysOn: true,
          onDuration: 999,
          offDuration: 0,
          warningDuration: 0,
          cycleOffset: 0,
        },
      ],
      switches: [
        {
          id: "sw-l3-gate",
          x: 860,
          y: 360,
          radius: 18,
          interactRadius: 62,
          targetLaserId: "l3-gate",
          disableDuration: 6.0,
        },
      ],
      targets: [
        { id: "l3-core-a", label: "Core A", x: 640, y: 120, radius: 18 },
        { id: "l3-core-b", label: "Core B", x: 640, y: 600, radius: 18 },
      ],
    },
  ];

  let WALLS = [];
  let EMITTERS = [];
  let SWITCHES = [];
  let TARGETS = [];
  let EXIT_ZONE = { x: WORLD_W - 36, y: 268, w: 36, h: 184 };
  let PLAYER_SPAWN = { x: 144, y: 360 };
  let currentLevelIndex = 0;

  function loadLevel(levelIndex) {
    currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    const def = LEVELS[currentLevelIndex];
    state.level = def.number;
    state.objective = def.objective;
    PLAYER_SPAWN = { x: def.spawn.x, y: def.spawn.y };
    EXIT_ZONE = { ...def.exitZone };
    WALLS = def.walls.map((w) => ({ ...w }));
    EMITTERS = def.emitters.map((b) => ({
      ...b,
      baseX1: b.x1,
      baseY1: b.y1,
      baseX2: b.x2,
      baseY2: b.y2,
      disabled: false,
      state: "active",
      warningProgress: 0,
    }));
    SWITCHES = def.switches.map((s) => ({
      ...s,
      remainingSec: 0,
      inRange: false,
    }));
    TARGETS = (def.targets || []).map((t) => ({
      ...t,
      collected: false,
    }));
  }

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

  const TUTORIAL_STEPS = [
    "Move with WASD or Arrow Keys.",
    "Approach the glowing switch.",
    "Press E to disable the laser gate.",
    "Cross through the safe gate now.",
    "Reach the cyan EXIT!",
  ];

  /* =========================================================
     Optional Web Audio (browser-safe, user-interaction gated)
     ========================================================= */
  let audioCtx = null;
  let isMuted = false;

  function unlockAudio() {
    if (isMuted) return;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtx) {
        audioCtx = new AudioCtor();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    } catch {
      audioCtx = null;
    }
  }

  function playTone(freq, durationSec, type = "sine", gainPeak = 0.08, slideTo = null) {
    if (isMuted || !audioCtx || audioCtx.state !== "running") return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Fail silently so gameplay is never affected.
    }
  }

  function playSwitchSound() {
    playTone(440, 0.14, "triangle", 0.09, 660);
  }

  function playCollectSound() {
    playTone(587.33, 0.12, "sine", 0.09, 880);
  }

  function playUnlockSound() {
    playTone(523.25, 0.16, "triangle", 0.09, 1046.5);
  }

  function playFailSound() {
    playTone(220, 0.28, "sawtooth", 0.06, 95);
  }

  function playSuccessSound() {
    playTone(523.25, 0.15, "triangle", 0.09, 783.99);
    setTimeout(() => playTone(783.99, 0.22, "triangle", 0.09, 1046.5), 110);
  }

  function toggleMute() {
    isMuted = !isMuted;
    if (btnMute) {
      btnMute.setAttribute("aria-pressed", String(isMuted));
      btnMute.textContent = isMuted ? "Sound: OFF" : "Sound: ON";
    }
    if (!isMuted) {
      unlockAudio();
      playTone(520, 0.08, "sine", 0.05);
    }
  }

  const effects = [];

  function spawnRing(x, y, color, maxRadius, duration = 0.45) {
    effects.push({
      type: "ring",
      x,
      y,
      color,
      maxRadius,
      age: 0,
      duration,
    });
  }

  function spawnBurst(x, y, color, count = 10, speed = 110, duration = 0.45) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.6 + Math.random() * 0.6);
      effects.push({
        type: "spark",
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color,
        age: 0,
        duration,
      });
    }
  }

  function spawnFloatText(x, y, text, color = "#eaffff") {
    effects.push({
      type: "text",
      x,
      y,
      text,
      color,
      age: 0,
      duration: 0.75,
    });
  }

  function updateEffects(dtSec) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const fx = effects[i];
      fx.age += dtSec;
      if (fx.age >= fx.duration) {
        effects.splice(i, 1);
        continue;
      }
      if (fx.type === "spark") {
        fx.x += fx.vx * dtSec;
        fx.y += fx.vy * dtSec;
        fx.vx *= 0.94;
        fx.vy *= 0.94;
      } else if (fx.type === "text") {
        fx.y -= 36 * dtSec;
      }
    }
  }

  function drawEffects() {
    for (const fx of effects) {
      const t = fx.age / fx.duration;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (fx.type === "ring") {
        const radius = 8 + fx.maxRadius * t;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 3 * (1 - t);
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.type === "spark") {
        ctx.fillStyle = fx.color;
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, 2.8 * (1 - t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.type === "text") {
        ctx.fillStyle = fx.color;
        ctx.font = "700 13px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(fx.text, fx.x, fx.y);
      }
      ctx.restore();
    }
  }

  const state = {
    mode: GAME_STATE.TITLE,
    level: 1,
    objective: "Reach the EXIT",
    elapsedSec: 0,
    score: 0,
    levelStartScore: 0,
    status: "Ready",
    tutorialStep: 0,
    tutorialSkipped: false,
    moveDist: 0,
    level2Fails: 0,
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

  function areAllTargetsCollected() {
    return TARGETS.every((t) => t.collected);
  }

  function syncHud() {
    if (hudLevel) hudLevel.textContent = String(state.level).padStart(2, "0");
    if (hudObjective) {
      if (TARGETS.length > 0 && areAllTargetsCollected()) {
        hudObjective.textContent = "EXIT unlocked!";
      } else {
        hudObjective.textContent = state.objective;
      }
    }
    if (hudObjectives) {
      hudObjectives.innerHTML = TARGETS.map(
        (t) =>
          `<span class="obj-pill${t.collected ? " is-done" : ""}">${t.collected ? "✓ " : "○ "}${t.label}</span>`
      ).join("");
    }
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

  /* =========================================================
     Collision Helpers (kept strictly separate from rendering)
     ========================================================= */
  function rectIntersectsRect(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function circleIntersectsCircle(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    const sum = ar + br;
    return dx * dx + dy * dy < sum * sum;
  }

  function pointToSegmentDistanceSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
      const ex = px - x1;
      const ey = py - y1;
      return ex * ex + ey * ey;
    }
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    const ex = px - projX;
    const ey = py - projY;
    return ex * ex + ey * ey;
  }

  function circleIntersectsSegment(cx, cy, r, x1, y1, x2, y2) {
    return pointToSegmentDistanceSq(cx, cy, x1, y1, x2, y2) <= r * r;
  }

  function checkWallCollision(cx, cy, r, walls) {
    for (const wall of walls) {
      if (circleIntersectsRect(cx, cy, r, wall)) {
        return wall;
      }
    }
    return null;
  }

  function checkSwitchCollision(cx, cy, r, switches) {
    // Only switches that are not currently counting down can be activated.
    for (const sw of switches) {
      if (sw.remainingSec <= 0 && circleIntersectsCircle(cx, cy, r, sw.x, sw.y, sw.interactRadius)) {
        return sw;
      }
    }
    return null;
  }

  function updateSwitches(dtSec) {
    for (const sw of SWITCHES) {
      sw.inRange =
        sw.remainingSec <= 0 &&
        circleIntersectsCircle(player.x, player.y, player.radius, sw.x, sw.y, sw.interactRadius);

      if (sw.remainingSec > 0) {
        sw.remainingSec = Math.max(0, sw.remainingSec - dtSec);
        if (sw.remainingSec === 0) {
          const target = EMITTERS.find((b) => b.id === sw.targetLaserId);
          if (target) {
            target.disabled = false;
          }
          state.status = "Laser Online";
          syncHud();
        }
      }
    }
  }

  function activateNearbySwitch() {
    if (state.mode !== GAME_STATE.PLAYING) return;
    const sw = checkSwitchCollision(player.x, player.y, player.radius, SWITCHES);
    if (!sw) return;

    // Prevent repeated activation while timer is running
    sw.remainingSec = sw.disableDuration;
    sw.inRange = false;

    const target = EMITTERS.find((b) => b.id === sw.targetLaserId);
    if (target) {
      target.disabled = true;
      target.state = "disabled";
    }
    state.score += 50;
    state.status = `Safe (${sw.disableDuration.toFixed(0)}s)`;
    spawnRing(sw.x, sw.y, "#2ef29f", 56, 0.45);
    spawnBurst(sw.x, sw.y, "#2ef29f", 8, 95, 0.4);
    spawnFloatText(sw.x, sw.y - 26, "+50", "#2ef29f");
    playSwitchSound();
    syncHud();
    syncTutorialUi();
  }

  function updateLasers(timeSec) {
    for (const beam of EMITTERS) {
      // Smooth horizontal sweep with brief pause at each end (for dynamic hazards)
      if (beam.moveX && beam.movePeriod) {
        const phase = ((timeSec + beam.cycleOffset) / beam.movePeriod) * Math.PI * 2;
        const offset = Math.sin(phase) * beam.moveX;
        beam.x1 = beam.baseX1 + offset;
        beam.x2 = beam.baseX2 + offset;
      }

      if (beam.disabled) {
        beam.state = "disabled";
        beam.warningProgress = 0;
        continue;
      }

      if (beam.alwaysOn) {
        beam.state = "active";
        beam.warningProgress = 0;
        continue;
      }

      const cycleLen = beam.onDuration + beam.offDuration + beam.warningDuration;
      const t = (timeSec + beam.cycleOffset) % cycleLen;

      if (t < beam.onDuration) {
        beam.state = "active";
        beam.warningProgress = 0;
      } else if (t < beam.onDuration + beam.offDuration) {
        beam.state = "off";
        beam.warningProgress = 0;
      } else {
        beam.state = "warning";
        beam.warningProgress = (t - beam.onDuration - beam.offDuration) / beam.warningDuration;
      }
    }
  }

  function checkLaserCollision(cx, cy, r, lasers) {
    // Forgiving hitbox (0.72 * radius) so grazing the outer glow never causes surprise damage.
    const hitRadius = r * 0.72;
    for (const beam of lasers) {
      if (beam.state === "active" && circleIntersectsSegment(cx, cy, hitRadius, beam.x1, beam.y1, beam.x2, beam.y2)) {
        return beam;
      }
    }
    return null;
  }

  function checkExitCollision(cx, cy, r, exitZone) {
    return circleIntersectsRect(cx, cy, r, exitZone);
  }

  /* =========================================================
     Game State Management
     ========================================================= */
  function setOverlay(visible, kicker, heading, copy, buttonLabel) {
    if (!titleOverlay) return;
    titleOverlay.classList.toggle("is-hidden", !visible);
    if (visible) {
      if (overlayKicker) overlayKicker.textContent = kicker;
      if (overlayTitle) overlayTitle.textContent = heading;
      if (overlayCopy) overlayCopy.textContent = copy;
      if (btnStart) btnStart.textContent = buttonLabel;
    }
  }

  function getLevel2Hint() {
    if (state.level !== 2 || state.mode !== GAME_STATE.PLAYING) return null;
    if (areAllTargetsCollected()) {
      return "Both cores collected! Head to the cyan EXIT.";
    }
    if (state.level2Fails >= 2) {
      return "Tip: Press E at a lane switch to pause its moving laser for 7s.";
    }
    if (state.elapsedSec > 12) {
      return "Tip: Use the upper & lower switches, then grab Core A and Core B.";
    }
    return null;
  }

  function syncTutorialUi() {
    if (!tutorialBanner) return;
    if (state.level === 2) {
      const hint = getLevel2Hint();
      tutorialBanner.classList.toggle("is-hidden", !hint);
      if (hint) {
        if (tutorialStepEl) tutorialStepEl.textContent = "HINT";
        if (tutorialTextEl) tutorialTextEl.textContent = hint;
      }
      return;
    }

    const active =
      state.mode === GAME_STATE.PLAYING &&
      state.level === 1 &&
      !state.tutorialSkipped &&
      state.tutorialStep < TUTORIAL_STEPS.length;

    tutorialBanner.classList.toggle("is-hidden", !active);
    if (active) {
      if (tutorialStepEl) tutorialStepEl.textContent = `${state.tutorialStep + 1}/${TUTORIAL_STEPS.length}`;
      if (tutorialTextEl) tutorialTextEl.textContent = TUTORIAL_STEPS[state.tutorialStep];
    }
  }

  function advanceTutorial(targetStep) {
    if (state.tutorialSkipped || state.level !== 1) return;
    if (targetStep > state.tutorialStep) {
      state.tutorialStep = targetStep;
      syncTutorialUi();
    }
  }

  function skipTutorial() {
    state.tutorialSkipped = true;
    syncTutorialUi();
  }

  function resetTutorial() {
    state.tutorialStep = 0;
    state.tutorialSkipped = false;
    state.moveDist = 0;
    syncTutorialUi();
  }

  function setGameState(nextMode) {
    state.mode = nextMode;
    switch (nextMode) {
      case GAME_STATE.TITLE:
        state.status = "Ready";
        setOverlay(
          true,
          "STEALTH LAB // SECTOR 01",
          "LASER HALL",
          "Slip past the glowing emitters and reach the cyan exit.",
          "Start"
        );
        break;
      case GAME_STATE.PLAYING:
        state.status = "Active";
        setOverlay(false);
        break;
      case GAME_STATE.PAUSED:
        state.status = "Paused";
        setOverlay(
          true,
          "SYSTEM PAUSED",
          "PAUSED",
          "Take a breath. Press Resume or P to continue.",
          "Resume"
        );
        break;
      case GAME_STATE.LEVEL_COMPLETE: {
        const hasNext = currentLevelIndex + 1 < LEVELS.length;
        state.status = hasNext ? `Level ${state.level} Complete` : "All Levels Cleared";
        setOverlay(
          true,
          hasNext ? "SECTOR CLEARED" : "MISSION ACCOMPLISHED",
          hasNext ? `LEVEL ${state.level} COMPLETE` : "VICTORY",
          `Great run! Time: ${formatTime(state.elapsedSec)}  ·  Score: ${state.score}`,
          hasNext ? "Continue" : "Play Again"
        );
        break;
      }
      case GAME_STATE.GAME_OVER:
        if (state.level === 2) {
          state.level2Fails += 1;
        }
        state.status = "Laser Tripped";
        setOverlay(
          true,
          "OOPS — ALARM TRIPPED",
          "TRY AGAIN",
          state.level === 2
            ? "Watch the moving beam cycle or press E at the lane switch first."
            : "The laser gate was still active. Press E at the switch, then cross while it is off.",
          "Retry"
        );
        break;
    }
    syncHud();
    syncTutorialUi();
  }

  function resetLevelObjects() {
    for (const beam of EMITTERS) {
      beam.disabled = false;
      beam.state = "active";
      beam.warningProgress = 0;
    }
    for (const sw of SWITCHES) {
      sw.remainingSec = 0;
      sw.inRange = false;
    }
    for (const t of TARGETS) {
      t.collected = false;
    }
  }

  function startOrResume() {
    if (state.mode === GAME_STATE.PAUSED) {
      setGameState(GAME_STATE.PLAYING);
      return;
    }
    if (state.mode === GAME_STATE.LEVEL_COMPLETE) {
      if (currentLevelIndex + 1 < LEVELS.length) {
        state.levelStartScore = state.score;
        loadLevel(currentLevelIndex + 1);
      } else {
        state.score = 0;
        state.levelStartScore = 0;
        state.level2Fails = 0;
        loadLevel(0);
      }
      resetSession(true);
      setGameState(GAME_STATE.PLAYING);
      return;
    }
    if (state.mode === GAME_STATE.TITLE) {
      state.score = 0;
      state.levelStartScore = 0;
    }
    resetSession(false);
    setGameState(GAME_STATE.PLAYING);
  }

  function resetSession(keepScore = false) {
    state.elapsedSec = 0;
    if (!keepScore) {
      state.score = state.levelStartScore;
    }
    effects.length = 0;
    resetPlayer();
    resetLevelObjects();
    resetTutorial();
    keys.clear();
  }

  function restartSession() {
    resetSession(false);
    setGameState(state.mode === GAME_STATE.TITLE ? GAME_STATE.TITLE : GAME_STATE.PLAYING);
  }

  function updatePlayer(dtSec) {
    if (state.mode !== GAME_STATE.PLAYING) {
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
    } else {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;

      player.facingX = ix;
      player.facingY = iy;
      player.moving = true;

      const moveX = ix * player.speed * dtSec;
      const moveY = iy * player.speed * dtSec;

      // Axis-separated wall collision for smooth sliding
      const prevX = player.x;
      const prevY = player.y;
      const nextX = Math.max(
        player.radius,
        Math.min(WORLD_W - player.radius, player.x + moveX)
      );
      if (!checkWallCollision(nextX, player.y, player.radius, WALLS)) {
        player.x = nextX;
      }

      const nextY = Math.max(
        player.radius,
        Math.min(WORLD_H - player.radius, player.y + moveY)
      );
      if (!checkWallCollision(player.x, nextY, player.radius, WALLS)) {
        player.y = nextY;
      }

      state.moveDist += Math.hypot(player.x - prevX, player.y - prevY);
      if (state.moveDist > 48 && state.tutorialStep === 0) {
        advanceTutorial(1);
      }
    }

    // Auto-advance Level 1 guidance based on player progress
    if (state.level === 1 && !state.tutorialSkipped) {
      const sw = SWITCHES[0];
      if (sw) {
        if (sw.inRange && state.tutorialStep <= 1) {
          advanceTutorial(2);
        } else if (sw.remainingSec > 0 && state.tutorialStep <= 2) {
          advanceTutorial(3);
        }
      }
      if (state.tutorialStep === 3 && player.x > 872) {
        advanceTutorial(4);
      }
    }

    // Check collectible target nodes (Level 2+ objectives)
    for (const t of TARGETS) {
      if (!t.collected && circleIntersectsCircle(player.x, player.y, player.radius, t.x, t.y, t.radius)) {
        t.collected = true;
        state.score += 150;
        spawnRing(t.x, t.y, COLORS.cyan, 58, 0.5);
        spawnBurst(t.x, t.y, COLORS.cyan, 12, 120, 0.45);
        spawnFloatText(t.x, t.y - 24, "+150", COLORS.cyan);

        const unlockedNow = areAllTargetsCollected();
        if (unlockedNow) {
          state.score += 100;
          spawnRing(EXIT_ZONE.x, EXIT_ZONE.y + EXIT_ZONE.h / 2, COLORS.cyan, 95, 0.65);
          spawnFloatText(EXIT_ZONE.x - 60, EXIT_ZONE.y + EXIT_ZONE.h / 2 - 28, "EXIT UNLOCKED +100", COLORS.cyan);
          playUnlockSound();
        } else {
          playCollectSound();
        }
        state.status = unlockedNow ? "EXIT Unlocked" : `${t.label} Collected`;
        syncHud();
      }
    }

    // Check active laser collision
    if (checkLaserCollision(player.x, player.y, player.radius, EMITTERS)) {
      spawnBurst(player.x, player.y, COLORS.magenta, 14, 140, 0.5);
      playFailSound();
      setGameState(GAME_STATE.GAME_OVER);
      return;
    }

    // Check exit collision (only unlocks when all targets are collected)
    if (areAllTargetsCollected() && checkExitCollision(player.x, player.y, player.radius, EXIT_ZONE)) {
      const baseBonus = 300;
      const timeBonus = Math.max(0, Math.round(150 - state.elapsedSec * 3));
      state.score += baseBonus + timeBonus;
      spawnRing(player.x, player.y, "#2ef29f", 90, 0.6);
      spawnBurst(player.x, player.y, "#2ef29f", 16, 150, 0.55);
      playSuccessSound();
      setGameState(GAME_STATE.LEVEL_COMPLETE);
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

  function drawTutorialHighlights(timeSec) {
    if (state.mode !== GAME_STATE.PLAYING || state.level !== 1 || state.tutorialSkipped) {
      return;
    }

    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.0);

    // Highlight switch on steps 1 & 2 (approach / press E)
    if ((state.tutorialStep === 1 || state.tutorialStep === 2) && SWITCHES[0]) {
      const sw = SWITCHES[0];
      ctx.save();
      ctx.strokeStyle = `rgba(56, 242, 255, ${0.4 + 0.45 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius + 14 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Highlight safe route through the gate to the exit on steps 3 & 4
    if (state.tutorialStep === 3 || state.tutorialStep === 4) {
      ctx.save();
      ctx.fillStyle = `rgba(46, 242, 159, ${0.07 + 0.08 * pulse})`;
      ctx.fillRect(790, 290, 454, 140);
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = `rgba(46, 242, 159, ${0.45 + 0.35 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(790, 360);
      ctx.lineTo(1230, 360);
      ctx.stroke();
      ctx.restore();
    }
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

  function drawSwitches(timeSec) {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.2);
    for (const sw of SWITCHES) {
      const isCountingDown = sw.remainingSec > 0;
      const progress = isCountingDown ? sw.remainingSec / sw.disableDuration : 0;

      ctx.save();

      // Subtle dashed link line to its controlled laser
      const target = EMITTERS.find((b) => b.id === sw.targetLaserId);
      if (target) {
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = isCountingDown ? "rgba(46, 242, 159, 0.25)" : "rgba(56, 242, 255, 0.14)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo((target.x1 + target.x2) / 2, (target.y1 + target.y2) / 2);
        ctx.stroke();
        ctx.restore();
      }

      // Base switch pad
      const accent = isCountingDown ? "#2ef29f" : COLORS.cyan;
      ctx.fillStyle = isCountingDown ? "rgba(46, 242, 159, 0.14)" : "rgba(56, 242, 255, 0.12)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.shadowColor = accent;
      ctx.shadowBlur = isCountingDown ? 10 : 14 * pulse;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Countdown progress ring while safe timer is active
      if (isCountingDown) {
        const expiringSoon = sw.remainingSec <= 2.0;
        const ringColor = expiringSoon ? "#ffc857" : "#2ef29f";
        ctx.shadowBlur = expiringSoon ? 14 : 8;
        ctx.strokeStyle = expiringSoon ? "rgba(255, 200, 87, 0.25)" : "rgba(46, 242, 159, 0.25)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius + 7, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(
          sw.x,
          sw.y,
          sw.radius + 7,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * progress
        );
        ctx.stroke();

        // Numeric countdown
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#eafff6";
        ctx.font = "700 11px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sw.remainingSec.toFixed(1), sw.x, sw.y);
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // [E] interaction prompt when player is nearby
        if (sw.inRange && state.mode === GAME_STATE.PLAYING) {
          const py = sw.y - sw.radius - 16;
          ctx.fillStyle = "rgba(8, 16, 31, 0.9)";
          ctx.strokeStyle = COLORS.cyan;
          ctx.lineWidth = 1.25;
          ctx.fillRect(sw.x - 12, py - 10, 24, 20);
          ctx.strokeRect(sw.x - 12, py - 10, 24, 20);

          ctx.fillStyle = COLORS.text;
          ctx.font = "700 11px ui-monospace, SFMono-Regular, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("E", sw.x, py);
        }
      }

      ctx.restore();
    }
  }

  function drawLasers(timeSec) {
    for (const beam of EMITTERS) {
      const mainColor = beam.color === "cyan" ? COLORS.cyan : COLORS.magenta;
      const glowColor = beam.color === "cyan" ? COLORS.cyanSoft : COLORS.magentaSoft;

      if (beam.state === "active") {
        const pulse = 0.85 + 0.15 * Math.sin(timeSec * 6.0 + beam.cycleOffset);
        ctx.save();
        ctx.lineCap = "round";

        // Soft outer glow
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 14 * pulse;
        ctx.shadowColor = mainColor;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(beam.x1, beam.y1);
        ctx.lineTo(beam.x2, beam.y2);
        ctx.stroke();

        // Bright beam body
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 3.5;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(beam.x1, beam.y1);
        ctx.lineTo(beam.x2, beam.y2);
        ctx.stroke();

        // Hot white core
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 1.25;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(beam.x1, beam.y1);
        ctx.lineTo(beam.x2, beam.y2);
        ctx.stroke();
        ctx.restore();
      } else if (beam.state === "warning") {
        // Brief pulsing warning telegraph before beam activates (safe to cross)
        const blink = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 18.0));
        ctx.save();
        ctx.setLineDash([8, 8]);
        ctx.strokeStyle = `rgba(255, 200, 87, ${0.45 + 0.45 * beam.warningProgress * blink})`;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = "#ffc857";
        ctx.shadowBlur = 12 * blink;
        ctx.beginPath();
        ctx.moveTo(beam.x1, beam.y1);
        ctx.lineTo(beam.x2, beam.y2);
        ctx.stroke();
        ctx.restore();
      } else {
        // Inactive or disabled beam: faint track showing emitter line
        ctx.save();
        ctx.setLineDash([4, 10]);
        ctx.strokeStyle = "rgba(108, 132, 181, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(beam.x1, beam.y1);
        ctx.lineTo(beam.x2, beam.y2);
        ctx.stroke();
        ctx.restore();
      }

      const nodeColor =
        beam.state === "active"
          ? mainColor
          : beam.state === "warning"
            ? "#ffc857"
            : "#3a4b68";
      drawLaserEmitterNode(beam.x1, beam.y1, nodeColor);
      drawLaserEmitterNode(beam.x2, beam.y2, nodeColor);
    }
  }

  function drawTargets(timeSec) {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 4.2);
    for (const t of TARGETS) {
      if (t.collected) continue;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(timeSec * 1.4);

      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 18 * pulse;
      ctx.fillStyle = "rgba(56, 242, 255, 0.2)";
      ctx.strokeStyle = COLORS.cyan;
      ctx.lineWidth = 2.2;
      ctx.fillRect(-13, -13, 26, 26);
      ctx.strokeRect(-13, -13, 26, 26);

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#eaffff";
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();

      ctx.save();
      ctx.fillStyle = COLORS.text;
      ctx.font = "700 11px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(t.label, t.x, t.y - 26);
      ctx.restore();
    }
  }

  function drawExit(timeSec) {
    const unlocked = areAllTargetsCollected();
    const pulse = 0.75 + 0.25 * Math.sin(timeSec * 2.4);
    const { x, y, w, h } = EXIT_ZONE;
    const accent = unlocked ? COLORS.cyan : "#ffc857";

    ctx.save();
    const floorGlow = ctx.createLinearGradient(x - 140, 0, x, 0);
    floorGlow.addColorStop(0, "rgba(56, 242, 255, 0)");
    floorGlow.addColorStop(
      1,
      unlocked ? `rgba(56, 242, 255, ${0.18 * pulse})` : `rgba(255, 200, 87, ${0.12 * pulse})`
    );
    ctx.fillStyle = floorGlow;
    ctx.fillRect(x - 140, y, 140, h);

    ctx.shadowColor = accent;
    ctx.shadowBlur = (unlocked ? 20 : 10) * pulse;
    ctx.fillStyle = unlocked ? "rgba(56, 242, 255, 0.22)" : "rgba(255, 200, 87, 0.14)";
    ctx.fillRect(x + 4, y + 6, w - 10, h - 12);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 4, y + 6, w - 10, h - 12);

    if (unlocked) {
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
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = unlocked ? COLORS.text : "#ffc857";
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(unlocked ? "EXIT" : "LOCKED", x - (unlocked ? 86 : 16), y + h / 2);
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

    const timeSec = nowMs * 0.001;
    if (state.mode === GAME_STATE.PLAYING) {
      state.elapsedSec += dtSec;
      if (hudTime) hudTime.textContent = formatTime(state.elapsedSec);
      updateSwitches(dtSec);
      updateLasers(state.elapsedSec);
      if (state.level === 2) {
        syncTutorialUi();
      }
    }

    updatePlayer(dtSec);
    updateEffects(dtSec);

    const scale = Math.min(viewW / WORLD_W, viewH / WORLD_H);
    const offsetX = (viewW - WORLD_W * scale) / 2;
    const offsetY = (viewH - WORLD_H * scale) / 2;

    ctx.clearRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawFloor();
    drawTutorialHighlights(timeSec);
    drawExit(timeSec);
    drawTargets(timeSec);
    drawSwitches(timeSec);
    drawLasers(timeSec);
    drawWalls();
    drawPlayer(timeSec);
    drawEffects();

    ctx.restore();
    requestAnimationFrame(render);
  }

  function handleKeyDown(event) {
    if (event.code === "KeyP" || event.code === "Escape") {
      if (state.mode === GAME_STATE.PLAYING) {
        event.preventDefault();
        setGameState(GAME_STATE.PAUSED);
      } else if (state.mode === GAME_STATE.PAUSED) {
        event.preventDefault();
        setGameState(GAME_STATE.PLAYING);
      }
      return;
    }

    if (event.code === "KeyE" && !event.repeat) {
      event.preventDefault();
      activateNearbySwitch();
      return;
    }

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

  if (btnStart) {
    btnStart.addEventListener("click", () => {
      unlockAudio();
      startOrResume();
    });
  }
  if (btnRestart) {
    btnRestart.addEventListener("click", () => {
      unlockAudio();
      restartSession();
    });
  }
  if (btnMute) btnMute.addEventListener("click", toggleMute);
  if (btnSkipTutorial) btnSkipTutorial.addEventListener("click", skipTutorial);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  loadLevel(0);
  resetPlayer();
  setGameState(GAME_STATE.TITLE);
  requestAnimationFrame(render);
})();
