/**
 * 空态默认动效引擎：商业利润星图（60fps Retina Canvas）
 * 无 ?id 时展示，加载具体版图后自动 stop() 释放 CPU。
 */
const SAMPLE_PERCENTS = ["34%", "26%", "22%", "19%", "15%", "14%", "12%", "9%", "8%", "6%"];
const TIER_PALETTE = [
  { fill: "#047857", soft: "rgba(5, 150, 105, 0.18)", ring: "rgba(4, 120, 87, 0.82)" },
  { fill: "#1E293B", soft: "rgba(30, 41, 59, 0.12)", ring: "rgba(51, 65, 85, 0.62)" },
  { fill: "#BE123C", soft: "rgba(190, 18, 60, 0.16)", ring: "rgba(190, 18, 60, 0.72)" }
];

export class IdleConstellationStage {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext("2d");
    this.running = false;
    this.rafId = null;
    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.time = 0;
    this.pointer = { x: -9999, y: -9999, active: false };
    // On Windows (RDP / performance mode / animation-off), prefers-reduced-motion is frequently true;
    // keep a calm gentle motion factor instead of freezing the landing constellation dead.
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false;
    this.motionScale = prefersReduced ? 0.65 : 1;

    this.nodes = [];
    this.pulses = [];

    this._onResize = () => this._resize();
    this._onMove = (e) => {
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.pointer.active = true;
    };
    this._onLeave = () => {
      this.pointer.active = false;
    };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._resize();
    this._initScene();

    window.addEventListener("resize", this._onResize);
    window.addEventListener("mousemove", this._onMove);
    window.addEventListener("mouseleave", this._onLeave);

    let last = performance.now();
    const frame = (now) => {
      if (!this.running) return;
      const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000)) * this.motionScale;
      last = now;
      this.time += dt;
      this._update(dt);
      this._draw();
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("mousemove", this._onMove);
    window.removeEventListener("mouseleave", this._onLeave);
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const minDim = Math.min(this.width, this.height);
    const rxScale = this.width > this.height ? 1.18 : 0.96;
    for (const n of this.nodes) {
      n.orbitRx = minDim * n.baseRatio * rxScale;
      n.orbitRy = minDim * n.baseRatio * 0.84;
    }
  }

  _initScene() {
    const count = 24;
    const minDim = Math.min(this.width, this.height);
    this.nodes = [];

    for (let i = 0; i < count; i++) {
      const band = i % 3; // 0: inner, 1: mid, 2: outer
      const baseAngle = (i / count) * Math.PI * 2 + band * 0.45;
      const baseRatio =
        band === 0
          ? 0.27 + (i % 4) * 0.025
          : band === 1
            ? 0.39 + (i % 5) * 0.03
            : 0.50 + (i % 4) * 0.04;

      const tierIdx = i % 5 === 0 ? 0 : i % 5 === 3 ? 2 : 1;
      const pctText = SAMPLE_PERCENTS[i % SAMPLE_PERCENTS.length];
      const pctNum = parseInt(pctText, 10) / 100;

      this.nodes.push({
        id: i,
        band,
        angle: baseAngle,
        speed: (band === 0 ? 0.085 : band === 1 ? -0.055 : 0.035) * (0.85 + (i % 3) * 0.14),
        baseRatio,
        orbitRx: minDim * baseRatio * (this.width > this.height ? 1.18 : 0.96),
        orbitRy: minDim * baseRatio * 0.84,
        wobbleAmp: 6 + (i % 4) * 4,
        wobblePhase: i * 1.1,
        radius: tierIdx === 0 ? 22 : tierIdx === 2 ? 15 : 17,
        palette: TIER_PALETTE[tierIdx],
        pctText,
        pctNum,
        x: 0,
        y: 0,
        offsetX: 0,
        offsetY: 0,
        glow: 0
      });
    }

    this.pulses = [];
    for (let i = 0; i < 14; i++) {
      this._spawnPulse();
    }
  }

  _spawnPulse() {
    if (this.nodes.length < 2) return;
    const aIdx = Math.floor(Math.random() * this.nodes.length);
    const bIdx = (aIdx + 1 + Math.floor(Math.random() * 5)) % this.nodes.length;
    this.pulses.push({
      from: aIdx,
      to: bIdx,
      t: Math.random(),
      speed: 0.22 + Math.random() * 0.28,
      color: Math.random() > 0.35 ? "#059669" : "#2563EB"
    });
  }

  _update(dt) {
    const cx = this.width / 2;
    const cy = this.height / 2;

    for (const n of this.nodes) {
      n.angle += n.speed * dt;
      const wobble = Math.sin(this.time * 0.9 + n.wobblePhase) * n.wobbleAmp;
      const targetX = cx + Math.cos(n.angle) * (n.orbitRx + wobble);
      const targetY = cy + Math.sin(n.angle) * (n.orbitRy + wobble * 0.7);

      // Gentle magnetic repulsion/attraction toward cursor
      let pullX = 0;
      let pullY = 0;
      let targetGlow = 0;
      if (this.pointer.active) {
        const dx = this.pointer.x - targetX;
        const dy = this.pointer.y - targetY;
        const dist = Math.hypot(dx, dy);
        if (dist < 200 && dist > 1) {
          const factor = (1 - dist / 200);
          pullX = dx * factor * 0.14;
          pullY = dy * factor * 0.14;
          targetGlow = factor;
        }
      }

      n.offsetX += (pullX - n.offsetX) * 0.1;
      n.offsetY += (pullY - n.offsetY) * 0.1;
      n.glow += (targetGlow - n.glow) * 0.12;
      n.x = targetX + n.offsetX;
      n.y = targetY + n.offsetY;
    }

    for (const p of this.pulses) {
      p.t += p.speed * dt;
      if (p.t >= 1) {
        p.t = 0;
        p.from = p.to;
        p.to = (p.from + 1 + Math.floor(Math.random() * 6)) % this.nodes.length;
      }
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cx = this.width / 2;
    const cy = this.height / 2;
    const minDim = Math.min(this.width, this.height);

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Subtle radial spotlight behind center
    const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, minDim * 0.62);
    bgGrad.addColorStop(0, "rgba(15, 23, 42, 0.035)");
    bgGrad.addColorStop(0.55, "rgba(5, 150, 105, 0.025)");
    bgGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Precision concentric rotating orbit rings
    const rxScale = this.width > this.height ? 1.18 : 0.96;
    const rings = [0.28, 0.41, 0.53];
    rings.forEach((ratio, idx) => {
      const rx = minDim * ratio * rxScale;
      const ry = minDim * ratio * 0.84;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 0 ? "rgba(100, 116, 139, 0.45)" : "rgba(148, 163, 184, 0.46)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash(idx === 1 ? [5, 7] : [3, 6]);
      ctx.lineDashOffset = (idx % 2 === 0 ? -1 : 1) * this.time * 12;
      ctx.stroke();
      ctx.restore();
    });

    // 3. Soft sweeping radar arc on inner ring
    ctx.save();
    const sweepRx = minDim * 0.28 * rxScale;
    const sweepRy = minDim * 0.28 * 0.84;
    const sweepAngle = this.time * 0.45;
    ctx.beginPath();
    ctx.ellipse(cx, cy, sweepRx, sweepRy, 0, sweepAngle, sweepAngle + 0.72);
    ctx.strokeStyle = "rgba(4, 120, 87, 0.65)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // 4. Dynamic constellation connections between nearby nodes
    const maxLinkDist = Math.min(270, minDim * 0.35);
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      for (let j = i + 1; j < this.nodes.length; j++) {
        const b = this.nodes[j];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist < maxLinkDist) {
          const strength = 1 - dist / maxLinkDist;
          const boost = Math.max(a.glow, b.glow);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle =
            boost > 0.15
              ? `rgba(4, 120, 87, ${(0.22 + strength * 0.28 + boost * 0.26).toFixed(3)})`
              : `rgba(100, 116, 139, ${(strength * 0.4).toFixed(3)})`;
          ctx.lineWidth = 1.1 + boost * 0.9;
          ctx.stroke();
        }
      }
    }

    // 5. Flowing money-pulse light beads traveling along links
    for (const p of this.pulses) {
      const a = this.nodes[p.from];
      const b = this.nodes[p.to];
      if (!a || !b) continue;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > maxLinkDist * 1.45) continue;

      const px = a.x + (b.x - a.x) * p.t;
      const py = a.y + (b.y - a.y) * p.t;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = "rgba(100, 116, 139, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const halo = ctx.createRadialGradient(px, py, 0, px, py, 11);
      halo.addColorStop(0, p.color);
      halo.addColorStop(1, "rgba(5, 150, 105, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Floating Profit-Dial Orbs
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const n of this.nodes) {
      const r = n.radius + n.glow * 5;

      // Ambient halo on cursor proximity
      if (n.glow > 0.04) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 9, 0, Math.PI * 2);
        ctx.fillStyle = n.palette.soft;
        ctx.fill();
      }

      // White orb surface
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = n.glow > 0.2 ? n.palette.fill : "rgba(148, 163, 184, 0.85)";
      ctx.stroke();

      // Profit progress arc
      const arcR = r - 3.5;
      const startA = -Math.PI / 2 + Math.sin(this.time * 0.5 + n.id) * 0.15;
      const sweep = Math.PI * 2 * Math.max(0.14, n.pctNum * 1.4);
      ctx.beginPath();
      ctx.arc(n.x, n.y, arcR, startA, startA + sweep);
      ctx.strokeStyle = n.palette.ring;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.stroke();

      // Crisp percentage inside larger or hovered orbs
      if (r >= 17 || n.glow > 0.25) {
        ctx.font = `700 ${r >= 21 ? 11.5 : 10.5}px "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", sans-serif`;
        ctx.fillStyle = n.palette.fill;
        ctx.globalAlpha = 0.72 + n.glow * 0.28;
        ctx.fillText(n.pctText, Math.round(n.x), Math.round(n.y + 0.5));
        ctx.globalAlpha = 1;
      }
    }
  }
}
