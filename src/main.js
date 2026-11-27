/**
 * Main Application Orchestrator
 * Sets up Canvas, DPR scaling, Resize handling, Visibility pause,
 * and coordinates the rendering loop between Water, Fish, and Interaction.
 */

import { WaterSystem } from './water.js';
import { KoiFish } from './fish.js';
import { InteractionManager } from './interaction.js';

class KoiApp {
  constructor() {
    // Guard against duplicate execution
    if (window.__koiAppInitialized) return;
    window.__koiAppInitialized = true;

    this.canvas = document.getElementById('koi-canvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.instructionOverlay = document.getElementById('instruction-overlay');

    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5); // Cap DPR at 2.5 for mobile battery/perf
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.lastTime = performance.now();
    this.isPaused = false;
    this.animationFrameId = null;

    // Subsystems
    this.water = new WaterSystem();
    this.fish = new KoiFish(this.width * 0.5, this.height * 0.6);
    this.interaction = new InteractionManager(
      this.canvas,
      this.water,
      () => this.hideInstruction()
    );

    this.init();
  }

  init() {
    this.handleResize();
    this.water.init(this.width, this.height);
    this.fish.resize(this.width, this.height);

    // Event listeners
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => {
      setTimeout(() => this.handleResize(), 150);
    });

    // Handle tab visibility to conserve mobile battery / resources
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.isPaused = true;
      } else {
        this.isPaused = false;
        this.lastTime = performance.now();
        this.loop(performance.now());
      }
    });

    // Start animation loop
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    // Set display buffer size (scaled for high DPI)
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    // Set CSS display size
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Scale drawing context so all game logic uses logical CSS pixels
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Update subsystems
    if (this.water) this.water.resize(this.width, this.height);
    if (this.fish) this.fish.resize(this.width, this.height);
  }

  hideInstruction() {
    if (this.instructionOverlay) {
      this.instructionOverlay.classList.add('hidden');
      setTimeout(() => {
        if (this.instructionOverlay) {
          this.instructionOverlay.style.display = 'none';
        }
      }, 1400);
    }
  }

  loop(currentTime) {
    if (this.isPaused) return;

    // Compute delta-time (clamped to prevent physics explosion after tab switch)
    const dt = Math.min((currentTime - this.lastTime) / 1000, 0.08);
    this.lastTime = currentTime;

    // 1. Update simulation state
    this.water.update(dt);
    this.interaction.update(dt);

    const bounds = { width: this.width, height: this.height };
    this.fish.update(
      dt,
      this.interaction.target.x,
      this.interaction.target.y,
      this.interaction.isInteracting,
      bounds,
      this.water
    );

    // 2. Clear & Render
    // (A) Background water and ambient light caustics
    this.water.renderBackground(this.ctx);

    // (B) Deep floating suspended particles
    this.water.renderParticles(this.ctx);

    // (C) Interactive ripples underneath fish body
    this.water.renderRipples(this.ctx);

    // (D) Articulated Koi Fish with shadow, fins, and markings
    this.fish.render(this.ctx);

    // (E) Surface bubbles (floating above fish)
    this.water.renderBubbles(this.ctx);

    // (F) Subtle circular target indicator
    this.interaction.render(this.ctx);

    // Request next frame
    this.animationFrameId = requestAnimationFrame((t) => this.loop(t));
  }
}

// Start app once DOM is ready
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    new KoiApp();
  });
} else {
  new KoiApp();
}
