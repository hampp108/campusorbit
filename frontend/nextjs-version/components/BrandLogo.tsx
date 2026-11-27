'use client';

import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  darkText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, darkText = false }) => {
  return (
    <div className="inline-flex items-center gap-3 shrink-0 select-none group">
      <div className="relative w-[30px] h-[30px] shrink-0">
        <svg
          width="30"
          height="30"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 transition-transform duration-300 group-hover:scale-[1.04]"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="14" fill="#0B0D10" stroke="#242933" strokeWidth="2" />
          <circle cx="32" cy="32" r="14" stroke="#FF8A00" strokeWidth="3.2" />
          <ellipse
            cx="32"
            cy="32"
            rx="23"
            ry="8.5"
            transform="rotate(-24 32 32)"
            stroke="#F4B740"
            strokeWidth="2.4"
          />
          <circle cx="49" cy="24" r="3.5" fill="#FF8A00" />
          <circle cx="32" cy="32" r="4.5" fill="#FFFFFF" />
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-[16px] animate-[orbitRotate_16s_linear_infinite]"
        >
          <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FF8A00]/80 shadow-[0_0_6px_rgba(255,138,0,0.75)]" />
        </span>
      </div>
      {!compact && (
        <span
          className={`font-display text-[21px] font-semibold tracking-tight leading-none whitespace-nowrap shrink-0 ${
            darkText ? 'text-[#171717] dark:text-[#F8F6F0]' : 'text-white'
          }`}
        >
          Campus<span className="italic text-[#FF8A00]">Orbit</span>
        </span>
      )}
    </div>
  );
};
