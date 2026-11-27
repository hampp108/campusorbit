'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '../components/BrandLogo';
import { MOTION_EASE, prefersReducedMotion } from '../components/MotionPrimitives';
import { SafeImage } from '../components/SafeImage';
import { ASSETS } from '../data/mockData';

interface AuthLayoutProps {
  children: React.ReactNode;
  subtitle?: string;
}

const AUTH_STARS = [
  { top: '14%', left: '16%', size: 2, delay: '0s', duration: '3.8s' },
  { top: '22%', left: '72%', size: 1.5, delay: '1.1s', duration: '4.4s' },
  { top: '38%', left: '84%', size: 2.5, delay: '0.5s', duration: '3.5s' },
  { top: '52%', left: '12%', size: 1.5, delay: '1.8s', duration: '4.8s' },
  { top: '64%', left: '68%', size: 2, delay: '0.7s', duration: '4.1s' },
  { top: '78%', left: '26%', size: 1.5, delay: '2.2s', duration: '4.5s' },
];

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  subtitle = 'Your intelligent academic companion is just one login away.',
}) => {
  const router = useRouter();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    let rafId = 0;
    const handleMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 10;
        const ny = (e.clientY / window.innerHeight - 0.5) * 8;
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
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#0B0D10] text-white overflow-x-hidden">
      {/* Left Cosmic Space Showcase (50% Desktop) */}
      <div className="relative lg:col-span-6 bg-[#0B0D10] text-white flex flex-col justify-between p-8 sm:p-12 overflow-hidden min-h-[290px] lg:min-h-screen">
        <SafeImage
          src={ASSETS.authCosmic}
          alt="Cosmic horizon with warm solar corona over a dark celestial body"
          className="absolute inset-0 w-full h-full object-cover opacity-75"
          fallbackLabel="CampusOrbit Cosmic Horizon"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0D10] via-[#0B0D10]/55 to-[#0B0D10]/80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full animate-nebula-drift"
          style={{
            background:
              'radial-gradient(circle, rgba(255,138,0,0.22) 0%, rgba(244,183,64,0.08) 42%, rgba(11,13,16,0) 72%)',
          }}
        />

        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {AUTH_STARS.map((star, idx) => (
            <span
              key={idx}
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
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:flex absolute right-[-60px] top-[18%] w-[300px] h-[300px] items-center justify-center transition-transform duration-300 ease-out opacity-70"
          style={{ transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)` }}
        >
          <div className="absolute inset-0 rounded-full border border-white/12 animate-orbit-slow">
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#FF8A00] shadow-[0_0_10px_rgba(255,138,0,0.85)]" />
          </div>
          <div
            className="absolute inset-6 rounded-full border border-[#FF8A00]/25"
            style={{ transform: 'rotate(-20deg) scaleY(0.55)' }}
          >
            <div className="w-full h-full animate-orbit-medium relative">
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#F4B740]" />
            </div>
          </div>
          <div
            className="w-24 h-24 rounded-full border border-[#FF8A00]/30 shadow-[0_0_40px_rgba(255,138,0,0.22)]"
            style={{
              background:
                'radial-gradient(circle at 30% 30%, #262A34 0%, #151820 60%, #090B0E 100%)',
            }}
          />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="cursor-pointer rounded-md"
            aria-label="Back to CampusOrbit homepage"
          >
            <BrandLogo />
          </button>

          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-[#FF8A00] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: MOTION_EASE }}
          className="relative z-10 max-w-lg mt-12 lg:mt-0"
        >
          <p className="text-eyebrow text-[#F4B740] mb-3">
            CampusOrbit · Academic Companion
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.1] text-balance mb-4">
            Your Campus.{' '}
            <motion.span
              initial={{ opacity: 0.3 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.15, ease: MOTION_EASE }}
              className="italic font-semibold text-[#FF8A00]"
            >
              Your Universe.
            </motion.span>
          </h2>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-md">
            {subtitle}
          </p>
          <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-meta text-white/70">
            <span>Document Intelligence</span>
            <span aria-hidden="true">·</span>
            <span>USN Attendance Forecast</span>
            <span aria-hidden="true">·</span>
            <span>Adaptive Study Plans</span>
          </div>
        </motion.div>
      </div>

      {/* Right Dark Cosmic Authentication Surface (50% Desktop) */}
      <div className="relative lg:col-span-6 flex items-center justify-center p-5 sm:p-10 lg:p-14 bg-[#0B0D10] lg:border-l lg:border-white/[0.08] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(255, 138, 0, 0.08) 0%, rgba(21, 24, 29, 0.3) 45%, rgba(11, 13, 16, 1) 82%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[400px] h-[400px] rounded-full blur-3xl animate-ambient-glow"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 138, 0, 0.18) 0%, rgba(244, 183, 64, 0.05) 55%, rgba(11, 13, 16, 0) 75%)',
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.34, ease: MOTION_EASE }}
          className="relative z-10 w-full max-w-md"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
};
