/**
 * Interaction Management System
 * Handles mouse, touch, and pointer events with unified Pointer Events API.
 * Provides target coordinate tracking, spring-smoothed cursor interpolation,
 * inactive timeout fading, and renders the subtle translucent circular indicator.
 */

export class InteractionManager {
  constructor(canvas, waterSystem, onFirstInteraction) {
    this.canvas = canvas;
    this.waterSystem = waterSystem;
    this.onFirstInteraction = onFirstInteraction;

    // Pointer target state
    this.target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.4 };
    this.smoothedIndicator = { x: this.target.x, y: this.target.y };
    this.isInteracting = false;
    this.hasInteracted = false;

    // Indicator appearance & animation
    this.indicatorRadius = 22;
    this.indicatorOpacity = 0.0;
    this.targetOpacity = 0.0;
    this.inactiveTimer = 0;
    this.fadeDelay = 2.4; // Seconds before indicator gently fades out
    this.pulsePhase = 0;

    // Ripple click burst animation
    this.indicatorRippleRadius = 0;
    this.indicatorRippleOpacity = 0;

    this.bindEvents();
  }

  bindEvents() {
    const opts = { passive: false };

    // Unified pointer events for desktop mouse, touchscreen, and stylus
    this.canvas.addEventListener('pointerdown', this.onPointerDown.bind(this), opts);
    window.addEventListener('pointermove', this.onPointerMove.bind(this), opts);
    window.addEventListener('pointerup', this.onPointerUp.bind(this), opts);
    window.addEventListener('pointercancel', this.onPointerCancel.bind(this), opts);

    // Prevent context menu on long press
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  triggerFirstInteraction() {
    if (!this.hasInteracted) {
      this.hasInteracted = true;
      if (typeof this.onFirstInteraction === 'function') {
        this.onFirstInteraction();
      }
    }
  }

  getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  onPointerDown(e) {
    e.preventDefault();
    this.triggerFirstInteraction();

    const pt = this.getCanvasPoint(e);
    this.target.x = pt.x;
    this.target.y = pt.y;
    this.isInteracting = true;
    this.inactiveTimer = 0;
    this.targetOpacity = 0.85;

    // Trigger physical water ripple at touch/click position
    if (this.waterSystem) {
      this.waterSystem.addRipple(pt.x, pt.y, 1.0, 180);
    }

    // Trigger indicator ripple effect
    this.indicatorRippleRadius = this.indicatorRadius;
    this.indicatorRippleOpacity = 0.8;
  }

  onPointerMove(e) {
    const pt = this.getCanvasPoint(e);

    // Check if pointer is within canvas bounds
    if (pt.x >= 0 && pt.x <= this.canvas.clientWidth && pt.y >= 0 && pt.y <= this.canvas.clientHeight) {
      // If pointer is mouse (hovering) or actively dragging
      if (e.pointerType === 'mouse' || this.isInteracting) {
        this.triggerFirstInteraction();
        this.target.x = pt.x;
        this.target.y = pt.y;
        this.isInteracting = true;
        this.inactiveTimer = 0;
        this.targetOpacity = 0.75;
      }
    }
  }

  onPointerUp(e) {
    // For touch devices, pointer up ends continuous dragging
    if (e.pointerType === 'touch') {
      this.isInteracting = false;
      this.inactiveTimer = 0; // Starts countdown to fade
    }
  }

  onPointerCancel() {
    this.isInteracting = false;
    this.inactiveTimer = 0;
  }

  update(dt) {
    // 1. Smoothly interpolate indicator position towards pointer target (spring/lerp)
    const lerpSpeed = Math.min(1.0, dt * 14);
    this.smoothedIndicator.x += (this.target.x - this.smoothedIndicator.x) * lerpSpeed;
    this.smoothedIndicator.y += (this.target.y - this.smoothedIndicator.y) * lerpSpeed;

    // 2. Pulse animation for indicator
    this.pulsePhase += dt * 2.2;

    // 3. Handle inactive timer and automatic fading
    if (!this.isInteracting) {
      this.inactiveTimer += dt;
      if (this.inactiveTimer > this.fadeDelay) {
        this.targetOpacity = 0.0;
      }
    } else {
      // If mouse is motionless for a while on desktop, slowly fade
      this.inactiveTimer += dt;
      if (this.inactiveTimer > this.fadeDelay * 1.5) {
        this.isInteracting = false;
        this.targetOpacity = 0.0;
      }
    }

    // Smooth opacity transition
    const fadeSpeed = Math.min(1.0, dt * 4.5);
    this.indicatorOpacity += (this.targetOpacity - this.indicatorOpacity) * fadeSpeed;

    // 4. Update click ripple effect
    if (this.indicatorRippleOpacity > 0.01) {
      this.indicatorRippleRadius += dt * 90;
      this.indicatorRippleOpacity = Math.max(0, this.indicatorRippleOpacity - dt * 1.8);
    }
  }

  render(ctx) {
    if (this.indicatorOpacity <= 0.01) return;

    ctx.save();
    const x = this.smoothedIndicator.x;
    const y = this.smoothedIndicator.y;
    const alpha = this.indicatorOpacity;

    const pulseScale = 1.0 + Math.sin(this.pulsePhase) * 0.06;
    const rad = this.indicatorRadius * pulseScale;

    // 1. Soft subtle outer glow
    const glowGrad = ctx.createRadialGradient(x, y, rad * 0.4, x, y, rad * 2.2);
    glowGrad.addColorStop(0.0, `rgba(27, 82, 96, ${0.45 * alpha})`);
    glowGrad.addColorStop(0.5, `rgba(27, 82, 96, ${0.15 * alpha})`);
    glowGrad.addColorStop(1.0, 'rgba(27, 82, 96, 0)');

    ctx.beginPath();
    ctx.arc(x, y, rad * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = glowGrad;
    ctx.fill();

    // 2. Translucent circular body
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(9, 37, 54, ${0.4 * alpha})`;
    ctx.fill();

    // 3. Thin light border
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = `rgba(245, 242, 233, ${0.5 * alpha})`;
    ctx.stroke();

    // 4. Minimal central focal dot
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(244, 119, 53, ${0.75 * alpha})`;
    ctx.fill();

    // 5. Brief ripple ring from recent click/touch
    if (this.indicatorRippleOpacity > 0.02) {
      ctx.beginPath();
      ctx.arc(x, y, this.indicatorRippleRadius, 0, Math.PI * 2);
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = `rgba(245, 242, 233, ${this.indicatorRippleOpacity * alpha * 0.6})`;
      ctx.stroke();
    }

    ctx.restore();
  }
}
