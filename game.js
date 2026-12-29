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

    // Interior lab pillars / dividers (leave clear sightlines and walkable path)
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

  let viewW = WORLD_W;
  let viewH = WORLD_H;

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

    // Subtle grid floor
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

    // Subtle start pad indicator (left side)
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
      // Soft drop shadow for wall depth
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.fillRect(wall.x + 4, wall.y + 4, wall.w, wall.h);

      // Wall base
      ctx.fillStyle = COLORS.wallFill;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

      // Inner bevel plate
      ctx.fillStyle = COLORS.wallTop;
      ctx.fillRect(wall.x + 3, wall.y + 3, Math.max(0, wall.w - 6), Math.max(0, wall.h - 6));

      // Crisp luminous edge outline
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

      // Wide outer glow
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 12 * pulse;
      ctx.shadowColor = mainColor;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Luminous inner beam
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 3.2;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Crisp hot core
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
    // Reachable corridor floor glow leading into the exit
    const floorGlow = ctx.createLinearGradient(x - 140, 0, x, 0);
    floorGlow.addColorStop(0, "rgba(56, 242, 255, 0)");
    floorGlow.addColorStop(1, `rgba(56, 242, 255, ${0.18 * pulse})`);
    ctx.fillStyle = floorGlow;
    ctx.fillRect(x - 140, y, 140, h);

    // Exit portal bar
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 20 * pulse;
    ctx.fillStyle = "rgba(56, 242, 255, 0.22)";
    ctx.fillRect(x + 4, y + 6, w - 10, h - 12);

    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 4, y + 6, w - 10, h - 12);

    // Subtle directional chevrons pointing toward exit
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

    // High-contrast label
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("EXIT", x - 86, cy);
    ctx.restore();
  }

  function drawHeaderLabel() {
    ctx.save();
    ctx.fillStyle = COLORS.text;
    ctx.font = "700 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("LASER HALL", 56, 18);

    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "500 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("STEALTH LAB // SECTOR 01", WORLD_W - 56, 18);
    ctx.restore();
  }

  function render(nowMs) {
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
    drawHeaderLabel();

    ctx.restore();
    requestAnimationFrame(render);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  requestAnimationFrame(render);
})();
