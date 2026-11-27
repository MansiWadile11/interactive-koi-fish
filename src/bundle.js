/**
 * Interactive Koi Fish Experience - Standalone Distribution Bundle
 * Self-contained version combining water effects, fish kinematics, interaction manager,
 * and application orchestrator. Works directly even over file:// protocol without CORS blocks.
 */

(function () {
  'use strict';

  // Prevent double initialization if ES module already loaded
  if (window.__koiAppInitialized) return;
  window.__koiAppInitialized = true;

  /* ==========================================================================
     Water Environment & Effects System
     ========================================================================== */
  class WaterSystem {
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

      this.particles = [];
      for (let i = 0; i < this.particleCount; i++) {
        this.particles.push(this.createParticle(true));
      }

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
      const depth = Math.random();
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
      this.ripples.push({
        x,
        y,
        radius: 5,
        maxRadius: Math.max(70, Math.min(maxRadius, 240)),
        speed: 65 + strength * 45,
        strength: Math.min(1.2, strength),
        opacity: 0.75 * Math.min(1.0, strength),
        maxRings: 3,
        age: 0,
      });

      if (Math.random() < 0.4 && strength > 0.7) {
        this.bubbles.push(this.createBubble(false, x + (Math.random() - 0.5) * 15, y + (Math.random() - 0.5) * 15));
      }
    }

    update(dt) {
      const motionFactor = this.reducedMotion ? 0.3 : 1.0;
      this.time += dt * motionFactor;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.y += p.speedY * dt * 60 * motionFactor;
        p.x += Math.sin(this.time * p.swaySpeed + p.phase) * (p.swayAmp * 0.015) * dt * 60;

        if (p.y < -15) {
          p.y = this.height + 10;
          p.x = Math.random() * this.width;
        }
        if (p.x < -20) p.x = this.width + 10;
        if (p.x > this.width + 20) p.x = -10;
      }

      this.bubbleSpawnTimer += dt * motionFactor;
      if (this.bubbleSpawnTimer > 1.8 && this.bubbles.length < 18) {
        this.bubbleSpawnTimer = 0;
        this.bubbles.push(this.createBubble(false));
      }

      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.y += b.speedY * dt * 60 * motionFactor;
        b.x += Math.cos(this.time * b.wobbleSpeed + b.phase) * (b.wobbleAmp * 0.03) * dt * 60;
        b.radius = b.maxRadius * (1 + (1 - b.y / this.height) * 0.25);

        if (b.y < -20) {
          this.bubbles.splice(i, 1);
        }
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.age += dt;
        r.radius += r.speed * dt;
        
        const progress = r.radius / r.maxRadius;
        if (progress >= 1.0) {
          this.ripples.splice(i, 1);
        } else {
          r.opacity = (1 - progress) * 0.65 * r.strength;
        }
      }
    }

    renderBackground(ctx) {
      const w = this.width;
      const h = this.height;

      const bgGrad = ctx.createRadialGradient(
        w * 0.48, h * 0.42, w * 0.05,
        w * 0.5, h * 0.5, Math.max(w, h) * 0.85
      );
      bgGrad.addColorStop(0, '#0E3B47');
      bgGrad.addColorStop(0.35, '#0B3540');
      bgGrad.addColorStop(0.72, '#092536');
      bgGrad.addColorStop(1, '#05111B');

      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      this.renderCaustics(ctx, w, h);
    }

    renderCaustics(ctx, w, h) {
      if (this.reducedMotion) return;

      ctx.save();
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

        for (let ring = 0; ring < r.maxRings; ring++) {
          const ringOffset = ring * 18;
          const ringRadius = r.radius - ringOffset;
          if (ringRadius <= 2) continue;

          const ringProgress = ringRadius / r.maxRadius;
          const ringAlpha = r.opacity * Math.max(0, 1 - ring * 0.32) * (1 - ringProgress);

          ctx.beginPath();
          ctx.arc(r.x, r.y, ringRadius, 0, Math.PI * 2);
          ctx.lineWidth = 1.2 + (1 - progress) * 1.5;
          ctx.strokeStyle = `rgba(245, 242, 233, ${ringAlpha * 0.55})`;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(r.x, r.y, ringRadius + 2.5, 0, Math.PI * 2);
          ctx.lineWidth = 2.0;
          ctx.strokeStyle = `rgba(11, 53, 64, ${ringAlpha * 0.75})`;
          ctx.stroke();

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

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(27, 82, 96, ${b.opacity * 0.22})`;
        ctx.fill();

        ctx.lineWidth = 0.85;
        ctx.strokeStyle = `rgba(245, 242, 233, ${b.opacity * 0.65})`;
        ctx.stroke();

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

  /* ==========================================================================
     Articulated Japanese Koi Fish
     ========================================================================== */
  class KoiFish {
    constructor(x, y) {
      this.x = x;
      this.y = y;

      this.heading = -Math.PI / 2;
      this.angularVelocity = 0;
      this.turnRate = 3.8;
      this.turnDamping = 0.88;
      this.speed = 0;
      this.targetSpeed = 110;
      this.maxSpeed = 230;
      this.minSpeed = 40;
      this.acceleration = 170;

      this.scale = 1.0;
      this.baseLength = 230;
      this.spineCount = 22;

      this.spine = [];
      this.initSpine(x, y);

      this.swimPhase = 0;
      this.tailSway = 0;
      this.finFlapPhase = 0;
      this.turnSharpness = 0;

      this.idleTimer = 0;
      this.idleTarget = { x, y };
      this.isGuided = false;

      this.baseFinAngle = 2.25;
      this.leftFinAngle = this.baseFinAngle;
      this.rightFinAngle = -this.baseFinAngle;

      this.tailLagAngle1 = this.heading;
      this.tailLagAngle2 = this.heading;
      this.tailLagAngle3 = this.heading;
    }

    initSpine(x, y) {
      this.spine = [];
      const segmentLength = (this.baseLength * this.scale) / (this.spineCount - 1);
      
      this.widthProfile = [
        4.2, 9.8, 16.5, 22.5, 27.0, 29.0, 28.0, 26.0,
        23.5, 20.5, 17.5, 14.5, 12.0, 10.0, 8.2, 6.8,
        5.6, 4.8, 4.2, 3.8, 3.2, 2.5
      ];

      for (let i = 0; i < this.spineCount; i++) {
        this.spine.push({
          x: x - Math.cos(this.heading) * (i * segmentLength),
          y: y - Math.sin(this.heading) * (i * segmentLength),
          angle: this.heading,
          halfWidth: (this.widthProfile[i] || 4) * this.scale,
        });
      }
    }

    resize(viewportWidth, viewportHeight) {
      const minDim = Math.min(viewportWidth, viewportHeight);
      const targetLength = Math.max(160, Math.min(minDim * 0.28, 260));
      this.scale = targetLength / this.baseLength;

      for (let i = 0; i < this.spineCount; i++) {
        this.spine[i].halfWidth = (this.widthProfile[i] || 4) * this.scale;
      }
    }

    angleDifference(target, current) {
      let diff = (target - current) % (Math.PI * 2);
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (diff > Math.PI) diff -= Math.PI * 2;
      return diff;
    }

    update(dt, targetX, targetY, isUserInteracting, bounds, waterSystem) {
      this.isGuided = isUserInteracting;
      const head = this.spine[0];

      let destX = targetX;
      let destY = targetY;

      if (!isUserInteracting) {
        this.idleTimer -= dt;
        if (this.idleTimer <= 0) {
          this.idleTimer = 3.5 + Math.random() * 4.0;
          const margin = Math.min(bounds.width, bounds.height) * 0.2;
          this.idleTarget = {
            x: margin + Math.random() * (bounds.width - margin * 2),
            y: margin + Math.random() * (bounds.height - margin * 2),
          };
        }
        destX = this.idleTarget.x;
        destY = this.idleTarget.y;
      }

      const dx = destX - head.x;
      const dy = destY - head.y;
      const dist = Math.hypot(dx, dy);

      if (isUserInteracting) {
        if (dist > 260) {
          this.targetSpeed = this.maxSpeed;
        } else if (dist > 75) {
          this.targetSpeed = this.minSpeed + (this.maxSpeed - this.minSpeed) * ((dist - 75) / 185);
        } else {
          this.targetSpeed = Math.max(this.minSpeed * 0.65, this.minSpeed * (dist / 75));
        }
      } else {
        this.targetSpeed = this.minSpeed * 1.15;
      }

      if (this.speed < this.targetSpeed) {
        this.speed = Math.min(this.targetSpeed, this.speed + this.acceleration * dt);
      } else {
        this.speed = Math.max(this.targetSpeed, this.speed - this.acceleration * 1.4 * dt);
      }

      let desiredAngle = this.heading;
      if (dist > 16) {
        desiredAngle = Math.atan2(dy, dx);
      }

      const wallMargin = 65 * this.scale;
      let wallPushX = 0;
      let wallPushY = 0;
      if (head.x < wallMargin) wallPushX += (wallMargin - head.x) / wallMargin;
      if (head.x > bounds.width - wallMargin) wallPushX -= (head.x - (bounds.width - wallMargin)) / wallMargin;
      if (head.y < wallMargin) wallPushY += (wallMargin - head.y) / wallMargin;
      if (head.y > bounds.height - wallMargin) wallPushY -= (head.y - (bounds.height - wallMargin)) / wallMargin;

      if (wallPushX !== 0 || wallPushY !== 0) {
        const wallAngle = Math.atan2(wallPushY, wallPushX);
        const avoidWeight = Math.min(1.0, Math.hypot(wallPushX, wallPushY) * 0.85);
        const angleToWall = this.angleDifference(wallAngle, desiredAngle);
        desiredAngle += angleToWall * avoidWeight;
      }

      const angleDiff = this.angleDifference(desiredAngle, this.heading);
      const targetSharpness = Math.max(-1, Math.min(1, angleDiff * 1.5));
      this.turnSharpness += (targetSharpness - this.turnSharpness) * Math.min(1, dt * 7.5);

      const effectiveTurnRate = isUserInteracting ? this.turnRate * 1.25 : this.turnRate * 0.85;
      this.angularVelocity += angleDiff * effectiveTurnRate * dt * 10;
      this.angularVelocity *= Math.pow(this.turnDamping, dt * 60);

      const maxAngularVel = 3.8;
      this.angularVelocity = Math.max(-maxAngularVel, Math.min(maxAngularVel, this.angularVelocity));
      this.heading += this.angularVelocity * dt;
      this.heading = (this.heading + Math.PI * 2) % (Math.PI * 2);

      head.x += Math.cos(this.heading) * this.speed * dt;
      head.y += Math.sin(this.heading) * this.speed * dt;
      head.angle = this.heading;

      head.x = Math.max(15, Math.min(bounds.width - 15, head.x));
      head.y = Math.max(15, Math.min(bounds.height - 15, head.y));

      const swimFrequency = 1.7 + (this.speed / this.maxSpeed) * 3.6;
      this.swimPhase += swimFrequency * dt * Math.PI * 2;
      this.finFlapPhase += (swimFrequency * 0.85) * dt * Math.PI * 2;

      const segmentLength = (this.baseLength * this.scale) / (this.spineCount - 1);
      const waveLength = this.spineCount * 0.58;
      const waveAmpBase = (4.2 + (this.speed / this.maxSpeed) * 8.2) * this.scale;

      for (let i = 1; i < this.spineCount; i++) {
        const prev = this.spine[i - 1];
        const curr = this.spine[i];

        const waveT = i / (this.spineCount - 1);
        const waveAmp = Math.pow(waveT, 1.45) * waveAmpBase;
        const waveOffsetAngle = Math.sin(this.swimPhase - (i / waveLength) * Math.PI * 2) * (waveAmp / segmentLength);

        const naturalAngle = Math.atan2(prev.y - curr.y, prev.x - curr.x);
        const targetAngle = naturalAngle + waveOffsetAngle * 0.22;
        curr.angle = naturalAngle;

        curr.x = prev.x - Math.cos(targetAngle) * segmentLength;
        curr.y = prev.y - Math.sin(targetAngle) * segmentLength;
      }

      const turnTilt = this.turnSharpness * 0.35;
      const flapAmp = 0.16 + (this.speed / this.maxSpeed) * 0.22;
      const finFlutter = Math.sin(this.finFlapPhase) * flapAmp;

      const targetLeft = this.baseFinAngle - turnTilt + finFlutter;
      const targetRight = -this.baseFinAngle - turnTilt - finFlutter;
      this.leftFinAngle += (targetLeft - this.leftFinAngle) * Math.min(1, dt * 10);
      this.rightFinAngle += (targetRight - this.rightFinAngle) * Math.min(1, dt * 10);

      const tailTip = this.spine[this.spineCount - 1];
      this.tailLagAngle1 += (this.angleDifference(tailTip.angle, this.tailLagAngle1)) * Math.min(1, dt * 16);
      this.tailLagAngle2 += (this.angleDifference(this.tailLagAngle1, this.tailLagAngle2)) * Math.min(1, dt * 12);
      this.tailLagAngle3 += (this.angleDifference(this.tailLagAngle2, this.tailLagAngle3)) * Math.min(1, dt * 8);

      if (this.speed > this.maxSpeed * 0.65 && Math.random() < 0.045 && waterSystem) {
        waterSystem.addRipple(tailTip.x, tailTip.y, 0.45, 95 * this.scale);
      }
    }

    getBodyContour() {
      const leftPoints = [];
      const rightPoints = [];

      for (let i = 0; i < this.spineCount; i++) {
        const seg = this.spine[i];
        let angle = seg.angle;

        if (i === 0) {
          const next = this.spine[1];
          angle = Math.atan2(seg.y - next.y, seg.x - next.x);
        } else if (i < this.spineCount - 1) {
          const prev = this.spine[i - 1];
          const next = this.spine[i + 1];
          angle = Math.atan2(prev.y - next.y, prev.x - next.x);
        } else {
          const prev = this.spine[i - 1];
          angle = Math.atan2(prev.y - seg.y, prev.x - seg.x);
        }

        const normX = -Math.sin(angle);
        const normY = Math.cos(angle);
        const w = seg.halfWidth;

        leftPoints.push({ x: seg.x + normX * w, y: seg.y + normY * w });
        rightPoints.push({ x: seg.x - normX * w, y: seg.y - normY * w });
      }

      return { leftPoints, rightPoints };
    }

    render(ctx) {
      const { leftPoints, rightPoints } = this.getBodyContour();

      this.renderDepthShadow(ctx, leftPoints, rightPoints);
      this.renderPelvicFins(ctx);
      this.renderPectoralFins(ctx);
      this.renderCaudalFin(ctx);
      this.renderBodySkin(ctx, leftPoints, rightPoints);
      this.renderKohakuMarkings(ctx, leftPoints, rightPoints);
      this.renderDorsalFin(ctx);
      this.renderHeadDetails(ctx);
    }

    renderDepthShadow(ctx, leftPoints, rightPoints) {
      ctx.save();
      const shadowOffsetX = 22 * this.scale;
      const shadowOffsetY = 30 * this.scale;

      ctx.translate(shadowOffsetX, shadowOffsetY);

      ctx.beginPath();
      const head = this.spine[0];
      ctx.moveTo(head.x, head.y);

      for (let i = 0; i < leftPoints.length - 1; i++) {
        const curr = leftPoints[i];
        const next = leftPoints[i + 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
      }

      const tail = this.spine[this.spineCount - 1];
      ctx.lineTo(tail.x, tail.y);

      for (let i = rightPoints.length - 1; i > 0; i--) {
        const curr = rightPoints[i];
        const prev = rightPoints[i - 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + prev.x) * 0.5, (curr.y + prev.y) * 0.5);
      }

      ctx.closePath();
      ctx.fillStyle = 'rgba(4, 14, 22, 0.42)';
      ctx.shadowColor = 'rgba(3, 10, 16, 0.55)';
      ctx.shadowBlur = 18 * this.scale;
      ctx.fill();

      ctx.restore();
    }

    renderBodySkin(ctx, leftPoints, rightPoints) {
      ctx.save();

      ctx.beginPath();
      const head = this.spine[0];
      ctx.moveTo(head.x, head.y);

      for (let i = 0; i < leftPoints.length - 1; i++) {
        const curr = leftPoints[i];
        const next = leftPoints[i + 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
      }

      const tail = this.spine[this.spineCount - 1];
      ctx.lineTo(tail.x, tail.y);

      for (let i = rightPoints.length - 1; i > 0; i--) {
        const curr = rightPoints[i];
        const prev = rightPoints[i - 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + prev.x) * 0.5, (curr.y + prev.y) * 0.5);
      }

      ctx.closePath();

      const belly = this.spine[5];
      const bellyNormX = -Math.sin(belly.angle);
      const bellyNormY = Math.cos(belly.angle);
      const gradWidth = belly.halfWidth * 1.8;

      const bodyGrad = ctx.createLinearGradient(
        belly.x - bellyNormX * gradWidth,
        belly.y - bellyNormY * gradWidth,
        belly.x + bellyNormX * gradWidth,
        belly.y + bellyNormY * gradWidth
      );

      bodyGrad.addColorStop(0.0, '#E8E2D2');
      bodyGrad.addColorStop(0.2, '#FAF7EF');
      bodyGrad.addColorStop(0.5, '#FFFFFF');
      bodyGrad.addColorStop(0.8, '#FAF7EF');
      bodyGrad.addColorStop(1.0, '#E8E2D2');

      ctx.fillStyle = bodyGrad;
      ctx.shadowColor = 'rgba(11, 53, 64, 0.25)';
      ctx.shadowBlur = 8 * this.scale;
      ctx.fill();

      ctx.lineWidth = 1.0;
      ctx.strokeStyle = 'rgba(235, 230, 218, 0.7)';
      ctx.stroke();

      ctx.restore();
    }

    renderKohakuMarkings(ctx, leftPoints, rightPoints) {
      ctx.save();

      ctx.beginPath();
      const head = this.spine[0];
      ctx.moveTo(head.x, head.y);

      for (let i = 0; i < leftPoints.length - 1; i++) {
        const curr = leftPoints[i];
        const next = leftPoints[i + 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
      }
      const tail = this.spine[this.spineCount - 1];
      ctx.lineTo(tail.x, tail.y);

      for (let i = rightPoints.length - 1; i > 0; i--) {
        const curr = rightPoints[i];
        const prev = rightPoints[i - 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + prev.x) * 0.5, (curr.y + prev.y) * 0.5);
      }
      ctx.closePath();
      ctx.clip();

      this.drawHiPatchLobe(ctx, 1, 0.0, 16, 14, '#EB4D26', '#F47735');
      this.drawHiPatchLobe(ctx, 2, 0.05, 18, 15, '#E84520', '#F67B34');

      this.drawHiPatchLobe(ctx, 4, -0.15, 24, 22, '#E6421E', '#F67B34');
      this.drawHiPatchLobe(ctx, 5, -0.18, 27, 24, '#E53E1B', '#F57833');
      this.drawHiPatchLobe(ctx, 6, -0.1, 26, 23, '#E6421E', '#F67B34');
      this.drawHiPatchLobe(ctx, 7, 0.05, 23, 20, '#E84520', '#F57833');

      this.drawHiPatchLobe(ctx, 9, 0.15, 21, 18, '#EB4D26', '#F47735');
      this.drawHiPatchLobe(ctx, 10, 0.22, 22, 18, '#E6421E', '#F67B34');
      this.drawHiPatchLobe(ctx, 11, 0.18, 20, 16, '#E84520', '#F57833');
      this.drawHiPatchLobe(ctx, 12, 0.08, 17, 14, '#EB4D26', '#F47735');

      this.drawHiPatchLobe(ctx, 14, -0.05, 15, 12, '#E84520', '#F57833');
      this.drawHiPatchLobe(ctx, 15, -0.08, 14, 11, '#EB4D26', '#F47735');
      this.drawHiPatchLobe(ctx, 16, 0.0, 12, 9, '#EB4D26', '#F57833');

      this.renderScalesShimmer(ctx);

      ctx.restore();
    }

    drawHiPatchLobe(ctx, segIdx, lateralOffset, rx, ry, colCenter, colEdge) {
      const seg = this.spine[segIdx];
      if (!seg) return;

      const normX = -Math.sin(seg.angle);
      const normY = Math.cos(seg.angle);
      const px = seg.x + normX * (seg.halfWidth * lateralOffset);
      const py = seg.y + normY * (seg.halfWidth * lateralOffset);

      const radX = rx * this.scale;
      const radY = ry * this.scale;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(seg.angle);

      const pGrad = ctx.createRadialGradient(0, 0, radX * 0.15, 0, 0, Math.max(radX, radY));
      pGrad.addColorStop(0.0, colCenter);
      pGrad.addColorStop(0.72, colEdge);
      pGrad.addColorStop(0.92, '#FFA24D');
      pGrad.addColorStop(1.0, 'rgba(255, 162, 77, 0)');

      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, radX, radY, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    renderScalesShimmer(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 0.8 * this.scale;

      for (let i = 4; i < 16; i += 2) {
        const seg = this.spine[i];
        const normX = -Math.sin(seg.angle);
        const normY = Math.cos(seg.angle);
        const r = seg.halfWidth * 0.7;

        ctx.beginPath();
        ctx.arc(
          seg.x + normX * (r * 0.4),
          seg.y + normY * (r * 0.4),
          r * 0.45,
          seg.angle - 0.7,
          seg.angle + 0.7
        );
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(
          seg.x - normX * (r * 0.4),
          seg.y - normY * (r * 0.4),
          r * 0.45,
          seg.angle - 0.7,
          seg.angle + 0.7
        );
        ctx.stroke();
      }

      ctx.restore();
    }

    renderPectoralFins(ctx) {
      const shoulder = this.spine[3];
      const normX = -Math.sin(shoulder.angle);
      const normY = Math.cos(shoulder.angle);

      const leftRootX = shoulder.x + normX * (shoulder.halfWidth * 0.85);
      const leftRootY = shoulder.y + normY * (shoulder.halfWidth * 0.85);
      const rightRootX = shoulder.x - normX * (shoulder.halfWidth * 0.85);
      const rightRootY = shoulder.y - normY * (shoulder.halfWidth * 0.85);

      this.drawSingleFin(ctx, leftRootX, leftRootY, shoulder.angle + this.leftFinAngle, 58 * this.scale, 28 * this.scale, false);
      this.drawSingleFin(ctx, rightRootX, rightRootY, shoulder.angle + this.rightFinAngle, 58 * this.scale, 28 * this.scale, true);
    }

    renderPelvicFins(ctx) {
      const pelvicSeg = this.spine[9];
      const normX = -Math.sin(pelvicSeg.angle);
      const normY = Math.cos(pelvicSeg.angle);

      const leftRootX = pelvicSeg.x + normX * (pelvicSeg.halfWidth * 0.8);
      const leftRootY = pelvicSeg.y + normY * (pelvicSeg.halfWidth * 0.8);
      const rightRootX = pelvicSeg.x - normX * (pelvicSeg.halfWidth * 0.8);
      const rightRootY = pelvicSeg.y - normY * (pelvicSeg.halfWidth * 0.8);

      const pelvicFlutter = Math.sin(this.finFlapPhase * 0.8 + 1.2) * 0.08;
      const pelvicLeftAngle = pelvicSeg.angle + Math.PI - 0.35 + pelvicFlutter;
      const pelvicRightAngle = pelvicSeg.angle - Math.PI + 0.35 - pelvicFlutter;

      this.drawSingleFin(ctx, leftRootX, leftRootY, pelvicLeftAngle, 32 * this.scale, 16 * this.scale, false, 0.75);
      this.drawSingleFin(ctx, rightRootX, rightRootY, pelvicRightAngle, 32 * this.scale, 16 * this.scale, true, 0.75);
    }

    drawSingleFin(ctx, rootX, rootY, angle, length, width, isRight, opacityMult = 1.0) {
      ctx.save();
      ctx.translate(rootX, rootY);
      ctx.rotate(angle);

      const sign = isRight ? -1 : 1;

      ctx.beginPath();
      ctx.moveTo(0, 0);

      ctx.bezierCurveTo(
        length * 0.35, sign * width * 0.15,
        length * 0.75, sign * width * 0.75,
        length,        sign * width * 0.65
      );

      ctx.bezierCurveTo(
        length * 0.88, sign * width * 1.05,
        length * 0.45, sign * width * 0.95,
        0,             sign * width * 0.25
      );

      ctx.closePath();

      const finGrad = ctx.createLinearGradient(0, 0, length, sign * width * 0.8);
      finGrad.addColorStop(0.0, `rgba(244, 119, 53, ${0.75 * opacityMult})`);
      finGrad.addColorStop(0.25, `rgba(255, 175, 120, ${0.65 * opacityMult})`);
      finGrad.addColorStop(0.65, `rgba(245, 242, 233, ${0.45 * opacityMult})`);
      finGrad.addColorStop(1.0, `rgba(255, 255, 255, ${0.25 * opacityMult})`);

      ctx.fillStyle = finGrad;
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 * opacityMult})`;
      ctx.lineWidth = 0.75 * this.scale;

      const rayCount = 6;
      for (let r = 1; r <= rayCount; r++) {
        const t = r / (rayCount + 1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(
          length * 0.5, sign * width * (t * 0.7),
          length * (0.75 + t * 0.25), sign * width * (0.35 + t * 0.55)
        );
        ctx.stroke();
      }

      ctx.strokeStyle = `rgba(245, 242, 233, ${0.55 * opacityMult})`;
      ctx.lineWidth = 0.85 * this.scale;
      ctx.stroke();

      ctx.restore();
    }

    renderDorsalFin(ctx) {
      ctx.save();
      
      const startIdx = 7;
      const endIdx = 13;
      const sway = Math.sin(this.swimPhase - 1.2) * (3.0 * this.scale);

      ctx.beginPath();
      ctx.moveTo(this.spine[startIdx].x, this.spine[startIdx].y);

      for (let i = startIdx + 1; i <= endIdx; i++) {
        const seg = this.spine[i];
        const t = (i - startIdx) / (endIdx - startIdx);
        const normX = -Math.sin(seg.angle);
        const normY = Math.cos(seg.angle);

        ctx.lineTo(seg.x + normX * (sway * t), seg.y + normY * (sway * t));
      }

      for (let i = endIdx; i >= startIdx; i--) {
        ctx.lineTo(this.spine[i].x, this.spine[i].y);
      }
      ctx.closePath();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();

      ctx.strokeStyle = 'rgba(244, 119, 53, 0.65)';
      ctx.lineWidth = 1.0 * this.scale;
      ctx.stroke();

      ctx.restore();
    }

    renderCaudalFin(ctx) {
      ctx.save();

      const tailJoint = this.spine[this.spineCount - 1];
      const tailAngle = this.tailLagAngle3;

      ctx.translate(tailJoint.x, tailJoint.y);
      ctx.rotate(tailAngle + Math.PI);

      const finLen = 85 * this.scale;
      const finSpread = 42 * this.scale;

      ctx.beginPath();
      ctx.moveTo(0, 0);

      ctx.bezierCurveTo(
        finLen * 0.4, -finSpread * 0.4,
        finLen * 0.7, -finSpread * 1.15,
        finLen,       -finSpread * 0.85
      );

      ctx.bezierCurveTo(
        finLen * 0.85, -finSpread * 0.2,
        finLen * 0.75, 0,
        finLen * 0.7,  0
      );

      ctx.bezierCurveTo(
        finLen * 0.75, 0,
        finLen * 0.85, finSpread * 0.2,
        finLen,        finSpread * 0.85
      );

      ctx.bezierCurveTo(
        finLen * 0.7, finSpread * 1.15,
        finLen * 0.4, finSpread * 0.4,
        0, 0
      );

      ctx.closePath();

      const tailGrad = ctx.createLinearGradient(0, 0, finLen, 0);
      tailGrad.addColorStop(0.0, 'rgba(235, 77, 38, 0.95)');
      tailGrad.addColorStop(0.22, 'rgba(244, 119, 53, 0.85)');
      tailGrad.addColorStop(0.55, 'rgba(250, 245, 235, 0.65)');
      tailGrad.addColorStop(0.9, 'rgba(255, 255, 255, 0.35)');
      tailGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.12)');

      ctx.fillStyle = tailGrad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 0.8 * this.scale;

      const tailRays = 10;
      for (let r = 0; r <= tailRays; r++) {
        const t = (r / tailRays) * 2 - 1;
        const rayLen = finLen * (0.75 + Math.abs(t) * 0.22);
        const raySpread = finSpread * t * 0.92;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(rayLen * 0.5, raySpread * 0.6, rayLen, raySpread);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(245, 242, 233, 0.65)';
      ctx.lineWidth = 1.0 * this.scale;
      ctx.stroke();

      ctx.restore();
    }

    renderHeadDetails(ctx) {
      const head = this.spine[0];
      const forehead = this.spine[1];
      const gills = this.spine[3];

      ctx.save();

      const gillNormX = -Math.sin(gills.angle);
      const gillNormY = Math.cos(gills.angle);
      const gillW = gills.halfWidth * 0.92;

      ctx.strokeStyle = 'rgba(215, 205, 190, 0.55)';
      ctx.lineWidth = 1.2 * this.scale;

      ctx.beginPath();
      ctx.arc(
        gills.x + gillNormX * gillW,
        gills.y + gillNormY * gillW,
        7 * this.scale,
        gills.angle - 1.2,
        gills.angle + 0.3
      );
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        gills.x - gillNormX * gillW,
        gills.y - gillNormY * gillW,
        7 * this.scale,
        gills.angle - 0.3,
        gills.angle + 1.2
      );
      ctx.stroke();

      const eyeNormX = -Math.sin(forehead.angle);
      const eyeNormY = Math.cos(forehead.angle);
      const eyeDist = forehead.halfWidth * 0.88;
      const eyeRadius = 3.2 * this.scale;

      const eyes = [
        { x: forehead.x + eyeNormX * eyeDist, y: forehead.y + eyeNormY * eyeDist },
        { x: forehead.x - eyeNormX * eyeDist, y: forehead.y - eyeNormY * eyeDist }
      ];

      for (const eye of eyes) {
        ctx.beginPath();
        ctx.arc(eye.x, eye.y, eyeRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#081720';
        ctx.fill();

        ctx.strokeStyle = 'rgba(244, 119, 53, 0.5)';
        ctx.lineWidth = 0.8 * this.scale;
        ctx.stroke();

        const glintOffset = eyeRadius * 0.35;
        ctx.beginPath();
        ctx.arc(eye.x - glintOffset, eye.y - glintOffset, eyeRadius * 0.32, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }

      const snoutNormX = -Math.sin(head.angle);
      const snoutNormY = Math.cos(head.angle);
      const barbelLen = 14 * this.scale;

      ctx.strokeStyle = 'rgba(245, 242, 233, 0.7)';
      ctx.lineWidth = 0.9 * this.scale;

      const whiskerLag = Math.sin(this.swimPhase * 0.6) * 0.2;
      ctx.beginPath();
      ctx.moveTo(head.x + snoutNormX * (3 * this.scale), head.y + snoutNormY * (3 * this.scale));
      ctx.quadraticCurveTo(
        head.x + Math.cos(head.angle + 0.9 + whiskerLag) * (barbelLen * 0.6),
        head.y + Math.sin(head.angle + 0.9 + whiskerLag) * (barbelLen * 0.6),
        head.x + Math.cos(head.angle + 1.2 + whiskerLag) * barbelLen,
        head.y + Math.sin(head.angle + 1.2 + whiskerLag) * barbelLen
      );
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(head.x - snoutNormX * (3 * this.scale), head.y - snoutNormY * (3 * this.scale));
      ctx.quadraticCurveTo(
        head.x + Math.cos(head.angle - 0.9 - whiskerLag) * (barbelLen * 0.6),
        head.y + Math.sin(head.angle - 0.9 - whiskerLag) * (barbelLen * 0.6),
        head.x + Math.cos(head.angle - 1.2 - whiskerLag) * barbelLen,
        head.y + Math.sin(head.angle - 1.2 - whiskerLag) * barbelLen
      );
      ctx.stroke();

      ctx.restore();
    }
  }

  /* ==========================================================================
     Interaction Manager
     ========================================================================== */
  class InteractionManager {
    constructor(canvas, waterSystem, onFirstInteraction) {
      this.canvas = canvas;
      this.waterSystem = waterSystem;
      this.onFirstInteraction = onFirstInteraction;

      this.target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.4 };
      this.smoothedIndicator = { x: this.target.x, y: this.target.y };
      this.isInteracting = false;
      this.hasInteracted = false;

      this.indicatorRadius = 22;
      this.indicatorOpacity = 0.0;
      this.targetOpacity = 0.0;
      this.inactiveTimer = 0;
      this.fadeDelay = 2.4;
      this.pulsePhase = 0;

      this.indicatorRippleRadius = 0;
      this.indicatorRippleOpacity = 0;

      this.bindEvents();
    }

    bindEvents() {
      const opts = { passive: false };

      this.canvas.addEventListener('pointerdown', this.onPointerDown.bind(this), opts);
      window.addEventListener('pointermove', this.onPointerMove.bind(this), opts);
      window.addEventListener('pointerup', this.onPointerUp.bind(this), opts);
      window.addEventListener('pointercancel', this.onPointerCancel.bind(this), opts);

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

      if (this.waterSystem) {
        this.waterSystem.addRipple(pt.x, pt.y, 1.0, 180);
      }

      this.indicatorRippleRadius = this.indicatorRadius;
      this.indicatorRippleOpacity = 0.8;
    }

    onPointerMove(e) {
      const pt = this.getCanvasPoint(e);

      if (pt.x >= 0 && pt.x <= this.canvas.clientWidth && pt.y >= 0 && pt.y <= this.canvas.clientHeight) {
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
      if (e.pointerType === 'touch') {
        this.isInteracting = false;
        this.inactiveTimer = 0;
      }
    }

    onPointerCancel() {
      this.isInteracting = false;
      this.inactiveTimer = 0;
    }

    update(dt) {
      const lerpSpeed = Math.min(1.0, dt * 14);
      this.smoothedIndicator.x += (this.target.x - this.smoothedIndicator.x) * lerpSpeed;
      this.smoothedIndicator.y += (this.target.y - this.smoothedIndicator.y) * lerpSpeed;

      this.pulsePhase += dt * 2.2;

      if (!this.isInteracting) {
        this.inactiveTimer += dt;
        if (this.inactiveTimer > this.fadeDelay) {
          this.targetOpacity = 0.0;
        }
      } else {
        this.inactiveTimer += dt;
        if (this.inactiveTimer > this.fadeDelay * 1.5) {
          this.isInteracting = false;
          this.targetOpacity = 0.0;
        }
      }

      const fadeSpeed = Math.min(1.0, dt * 4.5);
      this.indicatorOpacity += (this.targetOpacity - this.indicatorOpacity) * fadeSpeed;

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

      const glowGrad = ctx.createRadialGradient(x, y, rad * 0.4, x, y, rad * 2.2);
      glowGrad.addColorStop(0.0, `rgba(27, 82, 96, ${0.45 * alpha})`);
      glowGrad.addColorStop(0.5, `rgba(27, 82, 96, ${0.15 * alpha})`);
      glowGrad.addColorStop(1.0, 'rgba(27, 82, 96, 0)');

      ctx.beginPath();
      ctx.arc(x, y, rad * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(9, 37, 54, ${0.4 * alpha})`;
      ctx.fill();

      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(245, 242, 233, ${0.5 * alpha})`;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 119, 53, ${0.75 * alpha})`;
      ctx.fill();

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

  /* ==========================================================================
     KoiApp Orchestrator
     ========================================================================== */
  class KoiApp {
    constructor() {
      this.canvas = document.getElementById('koi-canvas');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.instructionOverlay = document.getElementById('instruction-overlay');

      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.lastTime = performance.now();
      this.isPaused = false;
      this.animationFrameId = null;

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

      window.addEventListener('resize', () => this.handleResize());
      window.addEventListener('orientationchange', () => {
        setTimeout(() => this.handleResize(), 150);
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.isPaused = true;
        } else {
          this.isPaused = false;
          this.lastTime = performance.now();
          this.loop(performance.now());
        }
      });

      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }

    handleResize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);

      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;

      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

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

      const dt = Math.min((currentTime - this.lastTime) / 1000, 0.08);
      this.lastTime = currentTime;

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

      this.water.renderBackground(this.ctx);
      this.water.renderParticles(this.ctx);
      this.water.renderRipples(this.ctx);
      this.fish.render(this.ctx);
      this.water.renderBubbles(this.ctx);
      this.interaction.render(this.ctx);

      this.animationFrameId = requestAnimationFrame((t) => this.loop(t));
    }
  }

  // Auto-boot
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new KoiApp());
  } else {
    new KoiApp();
  }
})();
