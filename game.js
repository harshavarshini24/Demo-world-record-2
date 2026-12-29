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

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderPlaceholder(rect.width, rect.height);
  }

  function renderPlaceholder(width, height) {
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#111622";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#8b98ad";
    ctx.font = "500 18px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Laser Hall 2 — Canvas Ready", width / 2, height / 2);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
})();
