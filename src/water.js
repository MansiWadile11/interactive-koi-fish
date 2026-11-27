/**
 * Water Environment & Effects System
 * Manages the underwater background, ambient lighting, caustics shimmer,
 * floating motes/particles, rising bubbles, and multi-ring water ripples.
 */

export class WaterSystem {
  constructor() {
    this.particles = [];
    this.bubbles = [];
    this.ripples = [];
    this.time = 0;
    this.width = 1;
    this.height = 1;
    this.particleCount = 55;
    this.bubbleSpawnTimer = 0;
    this.reducedMotion = false;
  }

  init(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Initialize floating suspended motes/particles
    this.particles = [];
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push(this.createParticle(true));
    }

    // Initialize initial bubbles
    this.bubbles = [];
    for (let i = 0; i < 8; i++) {
      this.bubbles.push(this.createBubble(true));
    }

    this.ripples = [];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  createParticle(randomY = false) {
    const depth = Math.random(); // 0 = deep/slow/dim, 1 = surface/faster/brighter
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + 10,
      radius: 0.8 + depth * 1.8,
      depth,
      baseAlpha: 0.12 + depth * 0.28,
      speedY: -(0.08 + depth * 0.25),
      swayAmp: 12 + depth * 20,
      swaySpeed: 0.6 + depth * 1.2,
      phase: Math.random() * Math.PI * 2,
    };
  }

  createBubble(randomY = false, customX = null, customY = null) {
    const size = 2.5 + Math.random() * 5.5;
    return {
      x: customX !== null ? customX : Math.random() * this.width,
      y: customY !== null ? customY : (randomY ? Math.random() * this.height : this.height + 15),
      radius: size,
      maxRadius: size,
      speedY: -(0.7 + Math.random() * 1.4),
      wobbleSpeed: 2 + Math.random() * 3,
      wobbleAmp: 3 + Math.random() * 5,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.45 + Math.random() * 0.35,
      life: 1.0,
    };
  }

  addRipple(x, y, strength = 1.0, maxRadius = 160) {
    // Multi-ring concentric ripple
    this.ripples.push({
      x,
      y,
      radius: 5,
      maxRadius: Math.max(70, Math.min(maxRadius, 240)),
      speed: 65 + strength * 45, // pixels per second expansion
      strength: Math.min(1.2, strength),
      opacity: 0.75 * Math.min(1.0, strength),
      maxRings: 3,
      age: 0,
    });

    // Occasional micro-bubble on sharp ripple impact
    if (Math.random() < 0.4 && strength > 0.7) {
      this.bubbles.push(this.createBubble(false, x + (Math.random() - 0.5) * 15, y + (Math.random() - 0.5) * 15));
    }
  }

  update(dt) {
    const motionFactor = this.reducedMotion ? 0.3 : 1.0;
    this.time += dt * motionFactor;

    // 1. Update floating particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.y += p.speedY * dt * 60 * motionFactor;
      p.x += Math.sin(this.time * p.swaySpeed + p.phase) * (p.swayAmp * 0.015) * dt * 60;

      // Wrap around screen
      if (p.y < -15) {
        p.y = this.height + 10;
        p.x = Math.random() * this.width;
      }
      if (p.x < -20) p.x = this.width + 10;
      if (p.x > this.width + 20) p.x = -10;
    }

    // 2. Spawn and update rising bubbles
    this.bubbleSpawnTimer += dt * motionFactor;
    if (this.bubbleSpawnTimer > 1.8 && this.bubbles.length < 18) {
      this.bubbleSpawnTimer = 0;
      this.bubbles.push(this.createBubble(false));
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y += b.speedY * dt * 60 * motionFactor;
      b.x += Math.cos(this.time * b.wobbleSpeed + b.phase) * (b.wobbleAmp * 0.03) * dt * 60;
      
      // Slight expansion as pressure drops near surface
      b.radius = b.maxRadius * (1 + (1 - b.y / this.height) * 0.25);

      if (b.y < -20) {
        this.bubbles.splice(i, 1);
      }
    }

    // 3. Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      r.radius += r.speed * dt;
      
      // Decay opacity with easing
      const progress = r.radius / r.maxRadius;
      if (progress >= 1.0) {
        this.ripples.splice(i, 1);
      } else {
        // Natural ease-out fade
        r.opacity = (1 - progress) * 0.65 * r.strength;
      }
    }
  }

  renderBackground(ctx) {
    const w = this.width;
    const h = this.height;

    // 1. Deep underwater gradient base
    const bgGrad = ctx.createRadialGradient(
      w * 0.48, h * 0.42, w * 0.05,
      w * 0.5, h * 0.5, Math.max(w, h) * 0.85
    );
    bgGrad.addColorStop(0, '#0E3B47');   // Luminous deep teal core
    bgGrad.addColorStop(0.35, '#0B3540'); // Deep teal mid
    bgGrad.addColorStop(0.72, '#092536'); // Dark blue
    bgGrad.addColorStop(1, '#05111B');    // Deep navy abyssal edge

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle organic caustics / light ribbons overlay
    this.renderCaustics(ctx, w, h);
  }

  renderCaustics(ctx, w, h) {
    if (this.reducedMotion) return;

    ctx.save();
    // Use soft overlay/lighten blend mode
    ctx.globalCompositeOperation = 'screen';

    const t = this.time * 0.45;
    const count = 4;

    for (let i = 0; i < count; i++) {
      const wavePhase = t + i * 1.57;
      const xOffset = Math.sin(wavePhase * 0.6) * (w * 0.12);
      const yOffset = Math.cos(wavePhase * 0.8) * (h * 0.08);

      const grad = ctx.createLinearGradient(
        w * 0.2 + xOffset,
        0,
        w * 0.8 - xOffset,
        h
      );

      const alpha = 0.022 + Math.sin(t * 0.8 + i) * 0.01;
      grad.addColorStop(0, 'rgba(27, 82, 96, 0)');
      grad.addColorStop(0.45, `rgba(27, 82, 96, ${alpha})`);
      grad.addColorStop(0.55, `rgba(45, 120, 140, ${alpha * 1.3})`);
      grad.addColorStop(0.65, `rgba(27, 82, 96, ${alpha})`);
      grad.addColorStop(1, 'rgba(27, 82, 96, 0)');

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  renderParticles(ctx) {
    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = p.baseAlpha * (0.8 + Math.sin(this.time * 1.2 + p.phase) * 0.2);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245, 242, 233, ${alpha})`;
      ctx.fill();

      // Soft glow for larger particles
      if (p.radius > 1.8) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(27, 82, 96, ${alpha * 0.3})`;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  renderRipples(ctx) {
    if (this.ripples.length === 0) return;

    ctx.save();
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      if (r.opacity <= 0.005) continue;

      const progress = r.radius / r.maxRadius;

      // Draw multi-ring concentric waves
      for (let ring = 0; ring < r.maxRings; ring++) {
        const ringOffset = ring * 18;
        const ringRadius = r.radius - ringOffset;
        if (ringRadius <= 2) continue;

        const ringProgress = ringRadius / r.maxRadius;
        const ringAlpha = r.opacity * Math.max(0, 1 - ring * 0.32) * (1 - ringProgress);

        // Highlight ring crest
        ctx.beginPath();
        ctx.arc(r.x, r.y, ringRadius, 0, Math.PI * 2);
        ctx.lineWidth = 1.2 + (1 - progress) * 1.5;
        ctx.strokeStyle = `rgba(245, 242, 233, ${ringAlpha * 0.55})`;
        ctx.stroke();

        // Shaded water refraction trough (deep teal shadow ring)
        ctx.beginPath();
        ctx.arc(r.x, r.y, ringRadius + 2.5, 0, Math.PI * 2);
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = `rgba(11, 53, 64, ${ringAlpha * 0.75})`;
        ctx.stroke();

        // Inner water highlight
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(1, ringRadius - 2), 0, Math.PI * 2);
        ctx.lineWidth = 1.0;
        ctx.strokeStyle = `rgba(27, 82, 96, ${ringAlpha * 0.45})`;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  renderBubbles(ctx) {
    ctx.save();
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      if (b.y < -15 || b.y > this.height + 25) continue;

      // Bubble outer shell with soft translucency
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(27, 82, 96, ${b.opacity * 0.22})`;
      ctx.fill();

      // Delicate outer rim
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = `rgba(245, 242, 233, ${b.opacity * 0.65})`;
      ctx.stroke();

      // Specular highlight dot (upper-left reflection)
      const specDist = b.radius * 0.45;
      const specRad = Math.max(0.7, b.radius * 0.22);
      ctx.beginPath();
      ctx.arc(b.x - specDist, b.y - specDist, specRad, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${b.opacity * 0.85})`;
      ctx.fill();
    }
    ctx.restore();
  }
}
