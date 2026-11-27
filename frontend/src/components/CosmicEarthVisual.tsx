import React, { useEffect, useState } from 'react';
import { prefersReducedMotion } from './MotionPrimitives';

const STARS = [
  { top: '8%', left: '12%', size: 2, delay: '0s', duration: '3.8s' },
  { top: '14%', left: '42%', size: 1.5, delay: '1.1s', duration: '4.4s' },
  { top: '10%', left: '78%', size: 2.5, delay: '0.6s', duration: '3.4s' },
  { top: '24%', left: '22%', size: 1.5, delay: '1.8s', duration: '4.9s' },
  { top: '28%', left: '88%', size: 2, delay: '0.3s', duration: '4.1s' },
  { top: '36%', left: '6%', size: 2, delay: '2.2s', duration: '3.7s' },
  { top: '44%', left: '64%', size: 1.5, delay: '0.9s', duration: '4.6s' },
  { top: '58%', left: '18%', size: 2, delay: '1.4s', duration: '4.2s' },
  { top: '66%', left: '92%', size: 2, delay: '2.5s', duration: '3.9s' },
  { top: '74%', left: '34%', size: 1.5, delay: '0.7s', duration: '4.7s' },
  { top: '82%', left: '72%', size: 2.5, delay: '1.9s', duration: '3.6s' },
  { top: '88%', left: '14%', size: 1.5, delay: '2.8s', duration: '4.3s' },
  { top: '19%', left: '61%', size: 1.5, delay: '1.3s', duration: '4.0s' },
  { top: '52%', left: '47%', size: 2, delay: '0.4s', duration: '4.5s' },
  { top: '91%', left: '53%', size: 1.5, delay: '2.1s', duration: '3.8s' },
];

const PARTICLES = [
  { top: '22%', left: '54%', size: 3, delay: '0s', duration: '12s' },
  { top: '38%', left: '78%', size: 2.5, delay: '2.5s', duration: '14s' },
  { top: '64%', left: '62%', size: 3, delay: '1.2s', duration: '11s' },
  { top: '72%', left: '84%', size: 2, delay: '4.1s', duration: '13s' },
  { top: '48%', left: '38%', size: 2.5, delay: '3.2s', duration: '15s' },
  { top: '82%', left: '48%', size: 2, delay: '1.8s', duration: '12s' },
];

/**
 * Lightweight, GPU-composited cosmic Earth + orbital ring visualization.
 * Includes twinkling stars, drifting space particles, subtle nebula movement,
 * multi-speed satellites, atmospheric glow pulse, and restrained desktop-only parallax.
 */
export const CosmicEarthVisual: React.FC = () => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    let rafId = 0;
    const handleMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 14;
        const ny = (e.clientY / window.innerHeight - 0.5) * 10;
        setParallax({ x: nx, y: ny });
      });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMove);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Subtle drifting nebula aura */}
      <div
        className="absolute right-[-16%] sm:right-[-4%] top-[8%] w-[520px] h-[520px] sm:w-[760px] sm:h-[760px] rounded-full animate-nebula-drift"
        style={{
          background:
            'radial-gradient(circle at 46% 44%, rgba(255, 138, 0, 0.14) 0%, rgba(244, 183, 64, 0.06) 36%, rgba(11, 13, 16, 0) 70%)',
        }}
      />

      {/* Subtle twinkling starfield */}
      {STARS.map((star, idx) => (
        <span
          key={`star-${idx}`}
          className="absolute rounded-full bg-white/80 animate-star-twinkle"
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        />
      ))}

      {/* Subtle drifting cosmic dust particles */}
      {PARTICLES.map((p, idx) => (
        <span
          key={`particle-${idx}`}
          className="absolute rounded-full bg-[#F4B740]/60 animate-particle-drift"
          style={{
            top: p.top,
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}

      {/* Atmospheric glow behind Earth */}
      <div
        className="absolute right-[-12%] sm:right-[2%] lg:right-[6%] top-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] lg:w-[660px] lg:h-[660px] rounded-full animate-ambient-glow"
        style={{
          background:
            'radial-gradient(circle at 38% 42%, rgba(255, 138, 0, 0.3) 0%, rgba(255, 106, 42, 0.14) 40%, rgba(15, 17, 21, 0) 72%)',
        }}
      />

      {/* Orbital Assembly Container with restrained desktop mouse parallax */}
      <div
        className="absolute right-[-18%] sm:right-[4%] lg:right-[8%] top-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] lg:w-[560px] lg:h-[560px] flex items-center justify-center transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
        }}
      >
        {/* Outer Orbital Ring (Slow) with Satellite 1 */}
        <div className="absolute inset-0 rounded-full border border-white/10 animate-orbit-slow">
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1">
            <span className="w-2.5 h-1 rounded-xs bg-[#FF8A00]/80" />
            <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_10px_rgba(255,138,0,0.85)]" />
            <span className="w-2.5 h-1 rounded-xs bg-[#FF8A00]/80" />
          </div>
        </div>

        {/* Tilted Elliptical Ring 2 (Medium Reverse) with Satellite 2 */}
        <div
          className="absolute inset-[8%] rounded-full border border-[#FF8A00]/25"
          style={{ transform: 'rotate(-22deg) scaleY(0.56)' }}
        >
          <div className="w-full h-full animate-orbit-medium relative">
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#F4B740] shadow-[0_0_12px_rgba(244,183,64,0.85)]" />
          </div>
        </div>

        {/* Tilted Elliptical Ring 3 (Fast) with Satellite 3 */}
        <div
          className="absolute inset-[14%] rounded-full border border-white/15"
          style={{ transform: 'rotate(28deg) scaleY(0.46)' }}
        >
          <div className="w-full h-full animate-orbit-fast relative">
            <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full bg-[#FF6A2A] shadow-[0_0_10px_rgba(255,106,42,0.9)]" />
          </div>
        </div>

        {/* Floating orbital telemetry marker */}
        <div className="hidden md:flex absolute -top-2 left-10 w-8 h-8 rounded-lg border border-white/15 bg-[#0F1115]/80 backdrop-blur-xs items-center justify-center animate-gentle-float">
          <span className="w-2 h-2 rounded-full bg-[#FF8A00]" />
        </div>

        {/* Rotating Earth / Celestial Sphere */}
        <div
          className="relative w-[220px] h-[220px] sm:w-[300px] sm:h-[300px] lg:w-[360px] lg:h-[360px] rounded-full overflow-hidden border border-[#FF8A00]/30 shadow-[0_0_64px_rgba(255,138,0,0.24)]"
          style={{
            background:
              'radial-gradient(circle at 28% 30%, #262A34 0%, #151820 55%, #090B0E 100%)',
          }}
        >
          {/* Layer 1: Scrolling Continents + Coordinate Grid (Seamless 200% width loop) */}
          <div className="absolute inset-y-0 left-0 w-[200%] flex animate-earth-spin opacity-85">
            {[0, 1].map((panel) => (
              <svg
                key={panel}
                viewBox="0 0 400 400"
                className="w-1/2 h-full shrink-0"
                preserveAspectRatio="none"
              >
                <g stroke="rgba(255, 138, 0, 0.14)" strokeWidth="0.8" fill="none">
                  <line x1="0" y1="80" x2="400" y2="80" />
                  <line x1="0" y1="140" x2="400" y2="140" />
                  <line x1="0" y1="200" x2="400" y2="200" />
                  <line x1="0" y1="260" x2="400" y2="260" />
                  <line x1="0" y1="320" x2="400" y2="320" />
                  <line x1="80" y1="0" x2="80" y2="400" />
                  <line x1="160" y1="0" x2="160" y2="400" />
                  <line x1="240" y1="0" x2="240" y2="400" />
                  <line x1="320" y1="0" x2="320" y2="400" />
                </g>

                <g fill="rgba(255, 138, 0, 0.24)" stroke="rgba(255, 180, 80, 0.35)" strokeWidth="1">
                  <path d="M35,115 C58,92 108,88 128,118 C144,142 126,174 148,196 C162,210 142,248 118,242 C96,236 94,205 72,192 C48,178 18,140 35,115 Z" />
                  <path d="M192,98 C236,84 295,94 316,126 C332,150 318,186 286,196 C262,204 268,236 244,258 C222,278 194,264 196,232 C198,200 176,176 178,144 C180,118 176,104 192,98 Z" />
                  <path d="M294,236 C322,226 364,238 372,268 C380,294 352,318 322,310 C294,302 276,264 294,236 Z" />
                  <path d="M74,268 C94,262 118,278 116,304 C114,328 84,334 68,314 C56,298 58,274 74,268 Z" />
                </g>

                <g fill="#FF8A00">
                  <circle cx="88" cy="142" r="2.2" />
                  <circle cx="118" cy="176" r="1.8" />
                  <circle cx="238" cy="134" r="2.4" />
                  <circle cx="272" cy="162" r="2.0" />
                  <circle cx="222" cy="216" r="1.8" />
                  <circle cx="332" cy="268" r="2.2" />
                </g>
              </svg>
            ))}
          </div>

          {/* Layer 2: Faster atmospheric cloud wisps */}
          <div className="absolute inset-y-0 left-0 w-[200%] flex animate-cloud-spin opacity-30">
            {[0, 1].map((panel) => (
              <svg
                key={panel}
                viewBox="0 0 400 400"
                className="w-1/2 h-full shrink-0"
                preserveAspectRatio="none"
              >
                <g fill="rgba(255, 255, 255, 0.45)">
                  <ellipse cx="95" cy="120" rx="52" ry="8" />
                  <ellipse cx="265" cy="168" rx="64" ry="9" />
                  <ellipse cx="180" cy="245" rx="56" ry="7" />
                  <ellipse cx="325" cy="95" rx="44" ry="6" />
                </g>
              </svg>
            ))}
          </div>

          {/* Spherical 3D shadow terminator + warm sunlit crescent rim */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 26% 32%, rgba(255, 180, 90, 0.16) 0%, rgba(15, 17, 21, 0.15) 42%, rgba(6, 7, 10, 0.88) 76%, rgba(4, 5, 7, 0.97) 100%)',
              boxShadow:
                'inset 10px 6px 26px rgba(255, 138, 0, 0.38), inset -28px -18px 48px rgba(0, 0, 0, 0.92)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
