'use client';

import React, { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface SphereNode {
  base: Vec3;
  layer: 0 | 1; // 0 = outer surface network, 1 = inner depth network
  phase: number;
  weight: number; // 0..1 determines hub importance & warm tint
}

interface NetworkEdge {
  a: number;
  b: number;
  layer: 0 | 1;
  midBase: Vec3;
}

interface TravelingPulse {
  edgeIdx: number;
  t: number;
  speed: number;
  reverse: boolean;
}

interface OrbitalRing {
  rxFactor: number;
  tiltX: number;
  tiltZ: number;
  speed: number;
  phase: number;
  satellites: Array<{ offset: number; size: number }>;
  alpha: number;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  z: number; // normalized -1..1 depth (positive = facing viewer)
  nx: number;
  ny: number;
  nz: number;
}

function buildSphereGeometry() {
  const nodes: SphereNode[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // Layer 0: Outer dense interconnected sphere (148 points)
  const outerCount = 148;
  for (let i = 0; i < outerCount; i++) {
    const y = 1 - (i / (outerCount - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const radialJitter = 0.985 + ((i * 37) % 11) * 0.004;
    nodes.push({
      base: {
        x: Math.cos(theta) * r * radialJitter,
        y: y * radialJitter,
        z: Math.sin(theta) * r * radialJitter,
      },
      layer: 0,
      phase: (i * 0.618) % (Math.PI * 2),
      weight: ((i * 19) % 10) / 9,
    });
  }

  // Layer 1: Inner recessed network layer for volumetric depth (64 points)
  const innerCount = 64;
  for (let i = 0; i < innerCount; i++) {
    const y = 1 - (i / (innerCount - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * (i + 17) + 0.4;
    const scale = 0.77 + ((i * 13) % 7) * 0.01;
    nodes.push({
      base: {
        x: Math.cos(theta) * r * scale,
        y: y * scale,
        z: Math.sin(theta) * r * scale,
      },
      layer: 1,
      phase: (i * 0.91) % (Math.PI * 2),
      weight: ((i * 11) % 8) / 8,
    });
  }

  const edges: NetworkEdge[] = [];
  const edgeSet = new Set<string>();

  const addConnections = (startIdx: number, count: number, maxNeighbors: number, maxDist: number, layer: 0 | 1) => {
    for (let i = startIdx; i < startIdx + count; i++) {
      const candidates: Array<{ j: number; d: number }> = [];
      const a = nodes[i].base;
      for (let j = startIdx; j < startIdx + count; j++) {
        if (i === j) continue;
        const b = nodes[j].base;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d <= maxDist) {
          candidates.push({ j, d });
        }
      }
      candidates.sort((u, v) => u.d - v.d);
      const limit = Math.min(maxNeighbors, candidates.length);
      for (let k = 0; k < limit; k++) {
        const j = candidates[k].j;
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (edgeSet.has(key)) continue;
        edgeSet.add(key);

        // Compute outward-curved midpoint along sphere surface
        const b = nodes[j].base;
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        const mLen = Math.sqrt(mx * mx + my * my + mz * mz) || 1;
        const targetRadius = layer === 0 ? 1.015 : 0.795;
        edges.push({
          a: i,
          b: j,
          layer,
          midBase: {
            x: (mx / mLen) * targetRadius,
            y: (my / mLen) * targetRadius,
            z: (mz / mLen) * targetRadius,
          },
        });
      }
    }
  };

  addConnections(0, outerCount, 4, 0.48, 0);
  addConnections(outerCount, innerCount, 3, 0.54, 1);

  // Add subtle cross-layer struts between selected hubs and inner anchors
  for (let i = 0; i < 24; i++) {
    const outerIdx = (i * 6) % outerCount;
    let bestInner = outerCount;
    let bestDist = Infinity;
    const oa = nodes[outerIdx].base;
    for (let j = outerCount; j < nodes.length; j++) {
      const ib = nodes[j].base;
      const d = Math.hypot(oa.x - ib.x, oa.y - ib.y, oa.z - ib.z);
      if (d < bestDist) {
        bestDist = d;
        bestInner = j;
      }
    }
    const ob = nodes[bestInner].base;
    edges.push({
      a: outerIdx,
      b: bestInner,
      layer: 1,
      midBase: {
        x: (oa.x + ob.x) * 0.5,
        y: (oa.y + ob.y) * 0.5,
        z: (oa.z + ob.z) * 0.5,
      },
    });
  }

  // Traveling light pulses along outer layer chords
  const outerEdges = edges
    .map((e, idx) => ({ e, idx }))
    .filter((item) => item.e.layer === 0);

  const pulses: TravelingPulse[] = [];
  const pulseCount = Math.min(24, outerEdges.length);
  for (let i = 0; i < pulseCount; i++) {
    const pick = outerEdges[Math.floor((i * outerEdges.length) / pulseCount)];
    pulses.push({
      edgeIdx: pick.idx,
      t: (i * 0.17) % 1,
      speed: 0.22 + (i % 5) * 0.045,
      reverse: i % 2 === 1,
    });
  }

  return { nodes, edges, pulses };
}

const ORBITAL_RINGS: OrbitalRing[] = [
  {
    rxFactor: 1.24,
    tiltX: 1.18,
    tiltZ: -0.38,
    speed: 0.18,
    phase: 0.2,
    alpha: 0.34,
    satellites: [
      { offset: 0.3, size: 3.1 },
      { offset: 3.45, size: 2.3 },
    ],
  },
  {
    rxFactor: 1.38,
    tiltX: 1.02,
    tiltZ: 0.44,
    speed: -0.13,
    phase: 1.7,
    alpha: 0.24,
    satellites: [
      { offset: 1.4, size: 2.7 },
      { offset: 4.5, size: 2.0 },
    ],
  },
  {
    rxFactor: 1.5,
    tiltX: 1.32,
    tiltZ: -0.14,
    speed: 0.085,
    phase: 3.1,
    alpha: 0.16,
    satellites: [{ offset: 2.5, size: 2.4 }],
  },
];

function rotatePoint(
  p: Vec3,
  rotY: number,
  rotX: number,
  cosY: number,
  sinY: number,
  cosX: number,
  sinX: number
): Vec3 {
  // Yaw around Y
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;
  const y1 = p.y;
  // Pitch around X
  const y2 = y1 * cosX - z1 * sinX;
  const z2 = y1 * sinX + z1 * cosX;
  void rotY;
  void rotX;
  return { x: x1, y: y2, z: z2 };
}

export const OrbitalNetworkGlobe: React.FC<{ className?: string }> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { nodes, edges, pulses } = buildSphereGeometry();
    const projectedNodes: ProjectedPoint[] = new Array(nodes.length);
    const projectedMids: ProjectedPoint[] = new Array(edges.length);

    let width = container.clientWidth || 440;
    let height = container.clientHeight || 440;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || 440;
      height = container.clientHeight || 440;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = reducedMotionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      if (prefersReduced) {
        drawFrame(0, 0);
      }
    };
    reducedMotionQuery.addEventListener('change', onMotionChange);

    // Desktop pointer parallax state (smoothly damped inside rAF)
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || prefersReduced) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointerTargetX = Math.max(-1, Math.min(1, nx));
      pointerTargetY = Math.max(-1, Math.min(1, ny));
    };
    const onPointerLeave = () => {
      pointerTargetX = 0;
      pointerTargetY = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let isVisible = true;
    let isTabVisible = !document.hidden;

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (prefersReduced) {
        drawFrame(0, 0);
      }
    });
    resizeObserver.observe(container);

    // Perspective projection helper
    const focal = 3.2;

    const project = (v: Vec3, cx: number, cy: number, radius: number): ProjectedPoint => {
      const scale = focal / (focal - v.z * 0.62);
      return {
        sx: cx + v.x * radius * scale,
        sy: cy - v.y * radius * scale,
        z: v.z,
        nx: v.x,
        ny: v.y,
        nz: v.z,
      };
    };

    const drawRingPass = (
      ring: OrbitalRing,
      timeSec: number,
      cx: number,
      cy: number,
      radius: number,
      frontPass: boolean
    ) => {
      const steps = 96;
      const ringRadius = radius * ring.rxFactor;
      const cosTX = Math.cos(ring.tiltX + pointerY * 0.08);
      const sinTX = Math.sin(ring.tiltX + pointerY * 0.08);
      const cosTZ = Math.cos(ring.tiltZ + pointerX * 0.08);
      const sinTZ = Math.sin(ring.tiltZ + pointerX * 0.08);

      const getRingPoint = (theta: number): Vec3 => {
        const x0 = Math.cos(theta) * ring.rxFactor;
        const y0 = 0;
        const z0 = Math.sin(theta) * ring.rxFactor;

        // Tilt X
        const y1 = y0 * cosTX - z0 * sinTX;
        const z1 = y0 * sinTX + z0 * cosTX;
        // Tilt Z
        const x2 = x0 * cosTZ - y1 * sinTZ;
        const y2 = x0 * sinTZ + y1 * cosTZ;
        return { x: x2, y: y2, z: z1 };
      };

      ctx.lineWidth = 1.1;
      for (let i = 0; i < steps; i++) {
        const a0 = (i / steps) * Math.PI * 2;
        const a1 = ((i + 1) / steps) * Math.PI * 2;
        const p0 = getRingPoint(a0);
        const p1 = getRingPoint(a1);
        const midZ = (p0.z + p1.z) * 0.5;
        if ((midZ >= 0) !== frontPass) continue;

        const pr0 = project(p0, cx, cy, radius);
        const pr1 = project(p1, cx, cy, radius);
        const depthAlpha = frontPass
          ? ring.alpha * (0.65 + Math.min(1, Math.max(0, midZ)) * 0.45)
          : ring.alpha * 0.25;

        ctx.strokeStyle =
          i % 3 === 0
            ? `rgba(255, 138, 0, ${depthAlpha})`
            : `rgba(244, 183, 64, ${depthAlpha * 0.8})`;
        ctx.beginPath();
        ctx.moveTo(pr0.sx, pr0.sy);
        ctx.lineTo(pr1.sx, pr1.sy);
        ctx.stroke();
      }

      // Draw satellites on this orbital ring
      for (const sat of ring.satellites) {
        const satAngle = ring.phase + sat.offset + timeSec * ring.speed;
        const sp = getRingPoint(satAngle);
        if ((sp.z >= 0) !== frontPass) continue;

        const projSat = project(sp, cx, cy, radius);
        const satAlpha = frontPass ? 0.95 : 0.35;

        // Short trailing arc behind satellite
        const trailDir = ring.speed >= 0 ? -1 : 1;
        const trailStart = getRingPoint(satAngle + trailDir * 0.28);
        const projTrail = project(trailStart, cx, cy, radius);
        const trailGrad = ctx.createLinearGradient(
          projTrail.sx,
          projTrail.sy,
          projSat.sx,
          projSat.sy
        );
        trailGrad.addColorStop(0, 'rgba(255, 138, 0, 0)');
        trailGrad.addColorStop(1, `rgba(255, 180, 90, ${0.65 * satAlpha})`);
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(projTrail.sx, projTrail.sy);
        ctx.lineTo(projSat.sx, projSat.sy);
        ctx.stroke();

        // Satellite halo
        const halo = ctx.createRadialGradient(
          projSat.sx,
          projSat.sy,
          0,
          projSat.sx,
          projSat.sy,
          sat.size * 4.2
        );
        halo.addColorStop(0, `rgba(255, 247, 237, ${satAlpha})`);
        halo.addColorStop(0.35, `rgba(255, 138, 0, ${0.75 * satAlpha})`);
        halo.addColorStop(1, 'rgba(255, 138, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(projSat.sx, projSat.sy, sat.size * 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Satellite solid core
        ctx.fillStyle = `rgba(255, 247, 237, ${satAlpha})`;
        ctx.beginPath();
        ctx.arc(projSat.sx, projSat.sy, sat.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      void ringRadius;
    };

    const drawFrame = (timeSec: number, dtSec: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Smooth pointer parallax easing
      const ease = Math.min(1, dtSec * 4.5 || 0.1);
      pointerX += (pointerTargetX - pointerX) * ease;
      pointerY += (pointerTargetY - pointerY) * ease;

      const minDim = Math.min(width, height);
      const cx = width * 0.5 + pointerX * 6;
      const cy = height * 0.5 + pointerY * 6;
      const radius = minDim * 0.295;

      // 1. Soft breathing volumetric orange-gold atmospheric aura
      const breath = 0.92 + Math.sin(timeSec * 0.75) * 0.08;
      const outerGlow = ctx.createRadialGradient(
        cx - radius * 0.14,
        cy - radius * 0.16,
        radius * 0.18,
        cx,
        cy,
        radius * 1.65 * breath
      );
      outerGlow.addColorStop(0, 'rgba(255, 138, 0, 0.20)');
      outerGlow.addColorStop(0.42, 'rgba(244, 183, 64, 0.10)');
      outerGlow.addColorStop(0.74, 'rgba(255, 180, 90, 0.03)');
      outerGlow.addColorStop(1, 'rgba(8, 10, 13, 0)');
      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.68 * breath, 0, Math.PI * 2);
      ctx.fill();

      // 2. Back orbital ring passes (occluded behind sphere core)
      for (const ring of ORBITAL_RINGS) {
        drawRingPass(ring, timeSec, cx, cy, radius, false);
      }

      // Compute sphere rotation
      const rotY = timeSec * 0.15 + pointerX * 0.18;
      const rotX = 0.24 + Math.sin(timeSec * 0.22) * 0.05 - pointerY * 0.16;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      for (let i = 0; i < nodes.length; i++) {
        const rotated = rotatePoint(nodes[i].base, rotY, rotX, cosY, sinY, cosX, sinX);
        projectedNodes[i] = project(rotated, cx, cy, radius);
      }
      for (let i = 0; i < edges.length; i++) {
        const rotatedMid = rotatePoint(edges[i].midBase, rotY, rotX, cosY, sinY, cosX, sinX);
        projectedMids[i] = project(rotatedMid, cx, cy, radius);
      }

      // Periodic spherical light-wave sweep (-1.15 .. +1.15 along rotated Y)
      const waveCycle = (timeSec * 0.24) % 1;
      const waveY = 1.25 - waveCycle * 2.5;

      // 3. Back hemisphere network (behind charcoal core)
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const pa = projectedNodes[e.a];
        const pb = projectedNodes[e.b];
        const pm = projectedMids[i];
        const avgZ = (pa.z + pb.z) * 0.5;
        if (avgZ >= 0) continue;

        const backAlpha = e.layer === 1 ? 0.06 : 0.11 * (1 + avgZ * 0.5);
        ctx.strokeStyle = `rgba(255, 138, 0, ${Math.max(0.025, backAlpha)})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.quadraticCurveTo(pm.sx, pm.sy, pb.sx, pb.sy);
        ctx.stroke();
      }

      // 4. Shaded Dark Charcoal & Near-Black Sphere Core
      const coreGrad = ctx.createRadialGradient(
        cx - radius * 0.36,
        cy - radius * 0.34,
        radius * 0.08,
        cx + radius * 0.12,
        cy + radius * 0.14,
        radius * 1.06
      );
      coreGrad.addColorStop(0, 'rgba(36, 32, 28, 0.94)');
      coreGrad.addColorStop(0.45, 'rgba(21, 24, 29, 0.95)');
      coreGrad.addColorStop(0.84, 'rgba(11, 13, 16, 0.96)');
      coreGrad.addColorStop(1, 'rgba(8, 10, 13, 0.98)');

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.01, 0, Math.PI * 2);
      ctx.fill();

      // Subtle golden rim edge around sphere limb
      const rimGrad = ctx.createLinearGradient(
        cx - radius,
        cy - radius,
        cx + radius,
        cy + radius
      );
      rimGrad.addColorStop(0, 'rgba(255, 180, 90, 0.45)');
      rimGrad.addColorStop(0.45, 'rgba(255, 138, 0, 0.18)');
      rimGrad.addColorStop(1, 'rgba(21, 24, 29, 0.05)');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.01, 0, Math.PI * 2);
      ctx.stroke();

      // 5. Inner recessed network inside sphere (subtle parallax depth)
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.layer !== 1) continue;
        const pa = projectedNodes[e.a];
        const pb = projectedNodes[e.b];
        const pm = projectedMids[i];
        const avgZ = (pa.z + pb.z) * 0.5;
        if (avgZ < -0.15) continue;

        const alpha = 0.08 + Math.max(0, avgZ) * 0.18;
        ctx.strokeStyle = `rgba(244, 183, 64, ${alpha})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.quadraticCurveTo(pm.sx, pm.sy, pb.sx, pb.sy);
        ctx.stroke();
      }

      // 6. Front hemisphere curved network lines + light-wave boost
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.layer !== 0) continue;
        const pa = projectedNodes[e.a];
        const pb = projectedNodes[e.b];
        const pm = projectedMids[i];
        const avgZ = (pa.z + pb.z) * 0.5;
        if (avgZ < -0.08) continue;

        const depthFactor = Math.min(1, Math.max(0, (avgZ + 0.08) / 1.08));
        const midY = (pa.ny + pb.ny) * 0.5;
        const waveBoost = Math.exp(-Math.pow((midY - waveY) / 0.24, 2)) * 0.36;

        const alpha = 0.14 + depthFactor * 0.42 + waveBoost * depthFactor;
        ctx.strokeStyle =
          waveBoost > 0.14
            ? `rgba(255, 180, 90, ${Math.min(0.85, alpha)})`
            : `rgba(255, 138, 0, ${Math.min(0.7, alpha)})`;
        ctx.lineWidth = 0.65 + depthFactor * 0.6 + waveBoost * 0.55;
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.quadraticCurveTo(pm.sx, pm.sy, pb.sx, pb.sy);
        ctx.stroke();
      }

      // 7. Animated light packets traveling along curved front chords
      for (let pIdx = 0; pIdx < pulses.length; pIdx++) {
        const pulse = pulses[pIdx];
        if (!prefersReduced) {
          pulse.t = (pulse.t + dtSec * pulse.speed) % 1;
        }
        const edge = edges[pulse.edgeIdx];
        const pa = projectedNodes[edge.a];
        const pb = projectedNodes[edge.b];
        const pm = projectedMids[pulse.edgeIdx];
        if ((pa.z + pb.z) * 0.5 < 0.05) continue;

        const t = pulse.reverse ? 1 - pulse.t : pulse.t;
        const omt = 1 - t;
        const px = omt * omt * pa.sx + 2 * omt * t * pm.sx + t * t * pb.sx;
        const py = omt * omt * pa.sy + 2 * omt * t * pm.sy + t * t * pb.sy;

        const tTail = Math.max(0, Math.min(1, pulse.reverse ? t + 0.14 : t - 0.14));
        const omtTail = 1 - tTail;
        const tx = omtTail * omtTail * pa.sx + 2 * omtTail * tTail * pm.sx + tTail * tTail * pb.sx;
        const ty = omtTail * omtTail * pa.sy + 2 * omtTail * tTail * pm.sy + tTail * tTail * pb.sy;

        const pktGrad = ctx.createLinearGradient(tx, ty, px, py);
        pktGrad.addColorStop(0, 'rgba(255, 138, 0, 0)');
        pktGrad.addColorStop(1, 'rgba(255, 247, 237, 0.92)');
        ctx.strokeStyle = pktGrad;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = '#FFF7ED';
        ctx.beginPath();
        ctx.arc(px, py, 1.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Front & inner glowing sphere nodes
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const p = projectedNodes[i];
        if (p.z < -0.1) continue;

        const depthFactor = Math.min(1, Math.max(0, (p.z + 0.1) / 1.1));
        const pulse = 0.72 + 0.28 * Math.sin(timeSec * 1.8 + node.phase);
        const waveBoost = Math.exp(-Math.pow((p.ny - waveY) / 0.22, 2)) * 0.55;

        if (node.layer === 1) {
          ctx.fillStyle = `rgba(244, 183, 64, ${(0.22 + depthFactor * 0.35) * pulse})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 1.15 + depthFactor * 0.65, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const isHub = node.weight > 0.76;
        const nodeRadius = (isHub ? 2.6 : 1.55) * (0.72 + depthFactor * 0.45) + waveBoost * 1.1;
        const alpha = Math.min(1, (0.38 + depthFactor * 0.62) * pulse + waveBoost * 0.45);

        if (isHub || waveBoost > 0.22) {
          const glowR = nodeRadius * 3.8;
          const ng = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, glowR);
          ng.addColorStop(0, `rgba(255, 247, 237, ${alpha * 0.85})`);
          ng.addColorStop(0.35, `rgba(255, 138, 0, ${alpha * 0.65})`);
          ng.addColorStop(1, 'rgba(255, 138, 0, 0)');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle =
          isHub && depthFactor > 0.55
            ? `rgba(255, 247, 237, ${alpha})`
            : node.weight > 0.42
            ? `rgba(244, 183, 64, ${alpha})`
            : `rgba(255, 180, 90, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, nodeRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 9. Front orbital ring passes & satellites (in front of sphere)
      for (const ring of ORBITAL_RINGS) {
        drawRingPass(ring, timeSec, cx, cy, radius, true);
      }

      ctx.restore();
    };

    // Draw initial crisp frame immediately
    drawFrame(0, 0);

    let frameId = 0;
    let lastTimestamp = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.06, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      if (!prefersReduced && isVisible && isTabVisible) {
        elapsed += dt;
        drawFrame(elapsed, dt);
      }
      frameId = requestAnimationFrame(tick);
    };

    if (!prefersReduced) {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      reducedMotionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative w-full h-full select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};
