(() => {
  "use strict";

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const card = document.getElementById("main-card");
  const form = document.getElementById("actor-form");
  const inputWrapper = document.getElementById("input-wrapper");
  const actorInput = document.getElementById("actor-input");
  const submitBtn = document.getElementById("submit-btn");
  const btnLabel = submitBtn.querySelector(".btn-label");

  const sequencePanel = document.getElementById("sequence-panel");
  const progressFill = document.getElementById("progress-fill");
  const stepDots = Array.from(document.querySelectorAll(".step-dot"));
  const statusStage = document.getElementById("status-stage");
  const statusEmoji = document.getElementById("status-emoji");
  const statusText = document.getElementById("status-text");
  const resultBox = document.getElementById("result-box");
  const resultText = document.getElementById("result-text");

  // ---------------------------------------------------------------------------
  // 1. 3D Card Tilt & Mouse Spotlight
  // ---------------------------------------------------------------------------
  const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2, active: false };

  card.addEventListener("pointermove", (e) => {
    const rect = card.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;

    card.style.setProperty("--mouse-x", `${relX}px`);
    card.style.setProperty("--mouse-y", `${relY}px`);

    const normX = (relX / rect.width - 0.5) * 2;
    const normY = (relY / rect.height - 0.5) * 2;
    card.style.transform = `rotateY(${normX * 4.5}deg) rotateX(${-normY * 4.5}deg)`;
  });

  card.addEventListener("pointerleave", () => {
    card.style.transform = "rotateY(0deg) rotateX(0deg)";
  });

  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  });

  // ---------------------------------------------------------------------------
  // 2. Interactive Canvas Particle Constellation + Burst Engine
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let energyBoost = 1;

  const ambientParticles = [];
  const burstParticles = [];
  const PALETTE = ["#a78bfa", "#22d3ee", "#f472b6", "#60a5fa", "#fbbf24"];

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initAmbientParticles() {
    ambientParticles.length = 0;
    const count = Math.min(75, Math.max(36, Math.floor((width * height) / 22000)));
    for (let i = 0; i < count; i++) {
      ambientParticles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 1.8 + 0.8,
        color: PALETTE[i % PALETTE.length],
        alpha: Math.random() * 0.55 + 0.25,
      });
    }
  }

  function spawnBurst(originX, originY, count = 64) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = Math.random() * 6.5 + 2.2;
      burstParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        r: Math.random() * 3.2 + 1.5,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        life: 1,
        decay: Math.random() * 0.014 + 0.01,
      });
    }
  }

  function renderCanvas() {
    ctx.clearRect(0, 0, width, height);

    // Update & draw ambient constellation
    for (let i = 0; i < ambientParticles.length; i++) {
      const p = ambientParticles[i];
      p.x += p.vx * energyBoost;
      p.y += p.vy * energyBoost;

      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;
      if (p.y < -10) p.y = height + 10;
      if (p.y > height + 10) p.y = -10;

      // Subtle mouse repulsion/attraction
      if (pointer.active) {
        const dx = pointer.x - p.x;
        const dy = pointer.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 150 && dist > 1) {
          p.x -= (dx / dist) * 0.35;
          p.y -= (dy / dist) * 0.35;
        }
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.fill();

      // Connect nearby particles
      for (let j = i + 1; j < ambientParticles.length; j++) {
        const q = ambientParticles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 125) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = (1 - dist / 125) * 0.16;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    // Update & draw celebratory burst particles
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const b = burstParticles[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.97;
      b.vy = b.vy * 0.97 + 0.06;
      b.life -= b.decay;

      if (b.life <= 0) {
        burstParticles.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.globalAlpha = b.life;
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    energyBoost += (1 - energyBoost) * 0.03;
    requestAnimationFrame(renderCanvas);
  }

  resizeCanvas();
  initAmbientParticles();
  window.addEventListener("resize", () => {
    resizeCanvas();
    initAmbientParticles();
  });
  requestAnimationFrame(renderCanvas);

  // ---------------------------------------------------------------------------
  // 3. Ported Python Sequence Logic (from test.py)
  // ---------------------------------------------------------------------------
  const STAGES = [
    { emoji: "⏳", text: "Loading", delayAfter: 2000 },
    { emoji: "🔍", text: "Gathering", delayAfter: 2000 },
    { emoji: "🧠", text: "Thinking", delayAfter: 2000 },
    { emoji: "🔨", text: "Building", delayAfter: 2000 },
    { emoji: "✨", text: "Preparing", delayAfter: 2000 },
    { emoji: "🎬", text: "Here it is", delayAfter: 2000 },
  ];

  let isRunning = false;

  function triggerEmptyShake() {
    inputWrapper.classList.remove("shake");
    void inputWrapper.offsetWidth;
    inputWrapper.classList.add("shake");
    actorInput.focus();
  }

  function showStage(index, stage) {
    // Update step dots
    stepDots.forEach((dot, idx) => {
      dot.classList.toggle("is-done", idx < index);
      dot.classList.toggle("is-active", idx === index);
    });

    // Update progress bar
    const pct = ((index + 1) / STAGES.length) * 100;
    progressFill.style.width = `${pct}%`;

    // Re-trigger kinetic animations for emoji & text
    statusEmoji.style.animation = "none";
    void statusEmoji.offsetWidth;
    statusEmoji.textContent = stage.emoji;
    statusEmoji.style.animation = "";

    statusText.classList.remove("animate-in");
    void statusText.offsetWidth;
    statusText.textContent = stage.text;
    statusText.classList.add("animate-in");

    // Pulse background energy
    energyBoost = 3.2;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isRunning) return;

    const a = actorInput.value.trim();
    if (!a) {
      triggerEmptyShake();
      return;
    }

    const b = `ayithey velli ${a} MODDA guduv ☺️`;

    // Lock controls during sequence
    isRunning = true;
    actorInput.disabled = true;
    submitBtn.disabled = true;
    btnLabel.textContent = "Processing...";
    document.body.classList.add("is-processing");
    document.body.classList.remove("is-revealed");

    // Reset sequence UI
    resultBox.classList.remove("is-shown");
    resultText.textContent = "";
    statusStage.classList.remove("is-hidden");
    progressFill.style.width = "0%";
    stepDots.forEach((dot) => dot.classList.remove("is-active", "is-done"));
    sequencePanel.classList.add("is-visible");

    // Initial sleep(1) from test.py
    statusEmoji.textContent = "⚡";
    statusText.textContent = "Initializing...";
    await sleep(1000);

    // Run each stage with sleep(2)
    for (let i = 0; i < STAGES.length; i++) {
      showStage(i, STAGES[i]);
      await sleep(STAGES[i].delayAfter);
    }

    // Final reveal
    stepDots.forEach((dot) => {
      dot.classList.remove("is-active");
      dot.classList.add("is-done");
    });
    statusStage.classList.add("is-hidden");
    resultText.textContent = b;
    resultBox.classList.add("is-shown");

    document.body.classList.remove("is-processing");
    document.body.classList.add("is-revealed");

    // Burst particles from card center
    const rect = card.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 72);
    energyBoost = 4.5;

    // Re-enable the single input & single submit button
    actorInput.disabled = false;
    submitBtn.disabled = false;
    btnLabel.textContent = "Submit";
    isRunning = false;
  });
})();
