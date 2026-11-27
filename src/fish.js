/**
 * Articulated Japanese Koi Fish (Kohaku variety)
 * 
 * Implements:
 * - Multi-segment kinematic spine system (22 segments)
 * - Natural head steering with angular damping and angle wrapping
 * - Speed-adaptive swimming dynamics with tail undulation wave
 * - Dynamic banking and body curvature during turns
 * - Detailed anatomical rendering:
 *   - Depth drop shadow for realistic 3D depth in water
 *   - Pectoral fins with flapping, banking, and fine ray details
 *   - Pelvic fins with trailing drag flutter
 *   - Continuous dorsal fin with wave sway
 *   - Translucent flowing caudal (tail) fin with lagging physics
 *   - Creamy-white pearlescent body with 3D cylindrical shading
 *   - Authentic Kohaku Hi (orange-red) stepped patches that flex with spine
 *   - Eyes with specular highlights, barbels (whiskers), and gill arches
 *   - Idle peaceful wandering behavior when not guided
 */

export class KoiFish {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    // Movement & Physics
    this.heading = -Math.PI / 2; // Initial heading upwards
    this.angularVelocity = 0;
    this.turnRate = 3.8;          // Responsiveness of turning
    this.turnDamping = 0.88;      // Damping for inertia
    this.speed = 0;
    this.targetSpeed = 110;
    this.maxSpeed = 230;
    this.minSpeed = 40;
    this.acceleration = 170;
    
    // Scale and Dimensions
    this.scale = 1.0;
    this.baseLength = 230; // Standard length in pixels at scale 1.0
    this.spineCount = 22;  // High fidelity spine resolution

    // Spine segments initialization
    this.spine = [];
    this.initSpine(x, y);

    // Swimming wave animation
    this.swimPhase = 0;
    this.tailSway = 0;
    this.finFlapPhase = 0;
    this.turnSharpness = 0; // -1 (hard left) to +1 (hard right)

    // Autonomous wandering (when idle)
    this.idleTimer = 0;
    this.idleTarget = { x, y };
    this.isGuided = false;

    // Pectoral fin physics (swept back angles, resting ~ 135 deg from heading)
    this.baseFinAngle = 2.25; // radians from forward heading (swept backwards)
    this.leftFinAngle = this.baseFinAngle;
    this.rightFinAngle = -this.baseFinAngle;

    // Caudal fin lagging angles for fluid cloth-like wave propagation
    this.tailLagAngle1 = this.heading;
    this.tailLagAngle2 = this.heading;
    this.tailLagAngle3 = this.heading;
  }

  initSpine(x, y) {
    this.spine = [];
    const segmentLength = (this.baseLength * this.scale) / (this.spineCount - 1);
    
    // Half-width profile for each spine segment (snout to tail tip)
    this.widthProfile = [
      4.2,   // 0: Snout tip
      9.8,   // 1: Forehead
      16.5,  // 2: Behind eyes
      22.5,  // 3: Gills / Pectoral girdle
      27.0,  // 4: Anterior flank
      29.0,  // 5: Widest belly
      28.0,  // 6: Mid belly
      26.0,  // 7: Torso
      23.5,  // 8: Dorsal origin
      20.5,  // 9: Dorsal mid
      17.5,  // 10: Dorsal rear
      14.5,  // 11: Posterior flank
      12.0,  // 12: Pre-caudal
      10.0,  // 13: Pre-caudal
      8.2,   // 14: Caudal peduncle
      6.8,   // 15: Caudal peduncle
      5.6,   // 16: Caudal peduncle
      4.8,   // 17: Tail base
      4.2,   // 18: Tail base
      3.8,   // 19: Tail joint
      3.2,   // 20: Fin attachment
      2.5    // 21: Fin attachment end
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

    // 1. Destination target selection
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

    // 2. Distance and desired angle to target
    const dx = destX - head.x;
    const dy = destY - head.y;
    const dist = Math.hypot(dx, dy);

    // Dynamic speed based on distance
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

    // Smooth speed change
    if (this.speed < this.targetSpeed) {
      this.speed = Math.min(this.targetSpeed, this.speed + this.acceleration * dt);
    } else {
      this.speed = Math.max(this.targetSpeed, this.speed - this.acceleration * 1.4 * dt);
    }

    // 3. Head steering with inertia & angular damping
    let desiredAngle = this.heading;
    if (dist > 16) {
      desiredAngle = Math.atan2(dy, dx);
    }

    // Soft boundary repulsion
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
    
    // Track sharpness of turn for banking
    const targetSharpness = Math.max(-1, Math.min(1, angleDiff * 1.5));
    this.turnSharpness += (targetSharpness - this.turnSharpness) * Math.min(1, dt * 7.5);

    // Apply angular torque
    const effectiveTurnRate = isUserInteracting ? this.turnRate * 1.25 : this.turnRate * 0.85;
    this.angularVelocity += angleDiff * effectiveTurnRate * dt * 10;
    this.angularVelocity *= Math.pow(this.turnDamping, dt * 60);

    const maxAngularVel = 3.8;
    this.angularVelocity = Math.max(-maxAngularVel, Math.min(maxAngularVel, this.angularVelocity));
    this.heading += this.angularVelocity * dt;
    this.heading = (this.heading + Math.PI * 2) % (Math.PI * 2);

    // 4. Move head forward
    head.x += Math.cos(this.heading) * this.speed * dt;
    head.y += Math.sin(this.heading) * this.speed * dt;
    head.angle = this.heading;

    head.x = Math.max(15, Math.min(bounds.width - 15, head.x));
    head.y = Math.max(15, Math.min(bounds.height - 15, head.y));

    // 5. Update swimming wave oscillation
    const swimFrequency = 1.7 + (this.speed / this.maxSpeed) * 3.6;
    this.swimPhase += swimFrequency * dt * Math.PI * 2;
    this.finFlapPhase += (swimFrequency * 0.85) * dt * Math.PI * 2;

    // 6. Kinematic spine propagation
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

    // 7. Update fin banking physics
    const turnTilt = this.turnSharpness * 0.35;
    const flapAmp = 0.16 + (this.speed / this.maxSpeed) * 0.22;
    const finFlutter = Math.sin(this.finFlapPhase) * flapAmp;

    // Swept-back pectoral fins bank into turns
    const targetLeft = this.baseFinAngle - turnTilt + finFlutter;
    const targetRight = -this.baseFinAngle - turnTilt - finFlutter;
    this.leftFinAngle += (targetLeft - this.leftFinAngle) * Math.min(1, dt * 10);
    this.rightFinAngle += (targetRight - this.rightFinAngle) * Math.min(1, dt * 10);

    // Multi-stage lagging tail wave
    const tailTip = this.spine[this.spineCount - 1];
    this.tailLagAngle1 += (this.angleDifference(tailTip.angle, this.tailLagAngle1)) * Math.min(1, dt * 16);
    this.tailLagAngle2 += (this.angleDifference(this.tailLagAngle1, this.tailLagAngle2)) * Math.min(1, dt * 12);
    this.tailLagAngle3 += (this.angleDifference(this.tailLagAngle2, this.tailLagAngle3)) * Math.min(1, dt * 8);

    // Subtle tail ripple in water on fast motion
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

      leftPoints.push({
        x: seg.x + normX * w,
        y: seg.y + normY * w,
      });

      rightPoints.push({
        x: seg.x - normX * w,
        y: seg.y - normY * w,
      });
    }

    return { leftPoints, rightPoints };
  }

  render(ctx) {
    const { leftPoints, rightPoints } = this.getBodyContour();

    // 1. Realistic underwater depth shadow
    this.renderDepthShadow(ctx, leftPoints, rightPoints);

    // 2. Lower fins (Pelvic and Pectoral)
    this.renderPelvicFins(ctx);
    this.renderPectoralFins(ctx);

    // 3. Caudal (Tail) Fin behind body
    this.renderCaudalFin(ctx);

    // 4. Main fleshy body with 3D cylindrical volumetric shading
    this.renderBodySkin(ctx, leftPoints, rightPoints);

    // 5. Kohaku Hi (orange-red) markings flexing with spine
    this.renderKohakuMarkings(ctx, leftPoints, rightPoints);

    // 6. Dorsal fin along spine ridge
    this.renderDorsalFin(ctx);

    // 7. Fine head details (eyes, barbel whiskers, gill accents)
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
      const mx = (curr.x + next.x) * 0.5;
      const my = (curr.y + next.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
    }

    const tail = this.spine[this.spineCount - 1];
    ctx.lineTo(tail.x, tail.y);

    for (let i = rightPoints.length - 1; i > 0; i--) {
      const curr = rightPoints[i];
      const prev = rightPoints[i - 1];
      const mx = (curr.x + prev.x) * 0.5;
      const my = (curr.y + prev.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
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
      const mx = (curr.x + next.x) * 0.5;
      const my = (curr.y + next.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
    }

    const tail = this.spine[this.spineCount - 1];
    ctx.lineTo(tail.x, tail.y);

    for (let i = rightPoints.length - 1; i > 0; i--) {
      const curr = rightPoints[i];
      const prev = rightPoints[i - 1];
      const mx = (curr.x + prev.x) * 0.5;
      const my = (curr.y + prev.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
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

    bodyGrad.addColorStop(0.0, '#E8E2D2');   // Shaded flank
    bodyGrad.addColorStop(0.2, '#FAF7EF');   // Soft white body
    bodyGrad.addColorStop(0.5, '#FFFFFF');   // Luminous spine ridge highlight
    bodyGrad.addColorStop(0.8, '#FAF7EF');   // Soft white body
    bodyGrad.addColorStop(1.0, '#E8E2D2');   // Shaded flank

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

    // Clip to exact body contour
    ctx.beginPath();
    const head = this.spine[0];
    ctx.moveTo(head.x, head.y);

    for (let i = 0; i < leftPoints.length - 1; i++) {
      const curr = leftPoints[i];
      const next = leftPoints[i + 1];
      const mx = (curr.x + next.x) * 0.5;
      const my = (curr.y + next.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
    }
    const tail = this.spine[this.spineCount - 1];
    ctx.lineTo(tail.x, tail.y);

    for (let i = rightPoints.length - 1; i > 0; i--) {
      const curr = rightPoints[i];
      const prev = rightPoints[i - 1];
      const mx = (curr.x + prev.x) * 0.5;
      const my = (curr.y + prev.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
    }
    ctx.closePath();
    ctx.clip();

    // Multi-lobed stepped markings anchored along spine joints
    // Step 1: Forehead / Menkaburi (segments 0 to 2)
    this.drawHiPatchLobe(ctx, 1, 0.0, 16, 14, '#EB4D26', '#F47735');
    this.drawHiPatchLobe(ctx, 2, 0.05, 18, 15, '#E84520', '#F67B34');

    // Step 2: Shoulder / Nidan Step (segments 4 to 8)
    this.drawHiPatchLobe(ctx, 4, -0.15, 24, 22, '#E6421E', '#F67B34');
    this.drawHiPatchLobe(ctx, 5, -0.18, 27, 24, '#E53E1B', '#F57833');
    this.drawHiPatchLobe(ctx, 6, -0.1, 26, 23, '#E6421E', '#F67B34');
    this.drawHiPatchLobe(ctx, 7, 0.05, 23, 20, '#E84520', '#F57833');

    // Step 3: Mid-body Step (segments 9 to 13)
    this.drawHiPatchLobe(ctx, 9, 0.15, 21, 18, '#EB4D26', '#F47735');
    this.drawHiPatchLobe(ctx, 10, 0.22, 22, 18, '#E6421E', '#F67B34');
    this.drawHiPatchLobe(ctx, 11, 0.18, 20, 16, '#E84520', '#F57833');
    this.drawHiPatchLobe(ctx, 12, 0.08, 17, 14, '#EB4D26', '#F47735');

    // Step 4: Caudal peduncle step (segments 14 to 17)
    this.drawHiPatchLobe(ctx, 14, -0.05, 15, 12, '#E84520', '#F57833');
    this.drawHiPatchLobe(ctx, 15, -0.08, 14, 11, '#EB4D26', '#F47735');
    this.drawHiPatchLobe(ctx, 16, 0.0, 12, 9, '#EB4D26', '#F57833');

    // Subtle scale pattern shimmer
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

    // Leading edge
    ctx.bezierCurveTo(
      length * 0.35, sign * width * 0.15,
      length * 0.75, sign * width * 0.75,
      length,        sign * width * 0.65
    );

    // Rounded fin tip and trailing edge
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

    // Delicate fin rays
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
    
    // Continuous dorsal ridge across spine segments 7 to 13
    const startIdx = 7;
    const endIdx = 13;
    const sway = Math.sin(this.swimPhase - 1.2) * (3.0 * this.scale);

    ctx.beginPath();
    ctx.moveTo(this.spine[startIdx].x, this.spine[startIdx].y);

    for (let i = startIdx + 1; i <= endIdx; i++) {
      const seg = this.spine[i];
      const t = (i - startIdx) / (endIdx - startIdx);
      const finHeight = Math.sin(t * Math.PI) * (7.5 * this.scale);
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
    ctx.rotate(tailAngle + Math.PI); // Facing backwards

    const finLen = 85 * this.scale;
    const finSpread = 42 * this.scale;

    ctx.beginPath();
    ctx.moveTo(0, 0);

    // Top lobe
    ctx.bezierCurveTo(
      finLen * 0.4, -finSpread * 0.4,
      finLen * 0.7, -finSpread * 1.15,
      finLen,       -finSpread * 0.85
    );

    // Center indentation notch
    ctx.bezierCurveTo(
      finLen * 0.85, -finSpread * 0.2,
      finLen * 0.75, 0,
      finLen * 0.7,  0
    );

    // Bottom lobe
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

    // Fin rays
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

    // 1. Gills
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

    // 2. Eyes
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

    // 3. Mouth & Barbels (whiskers)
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
