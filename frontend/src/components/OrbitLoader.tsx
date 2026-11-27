import React from 'react';

interface OrbitLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
  tone?: 'orange' | 'white';
}

const SIZE_MAP = {
  sm: { box: 'w-4 h-4', core: 'w-1.5 h-1.5', dot: 'w-1 h-1' },
  md: { box: 'w-5 h-5', core: 'w-2 h-2', dot: 'w-1.5 h-1.5' },
  lg: { box: 'w-8 h-8', core: 'w-3 h-3', dot: 'w-2 h-2' },
};

/**
 * Branded CampusOrbit loading indicator: a compact celestial planet with a
 * smoothly rotating orbital ring and warm orange glow.
 */
export const OrbitLoader: React.FC<OrbitLoaderProps> = ({
  size = 'md',
  label,
  className = '',
  tone = 'orange',
}) => {
  const dims = SIZE_MAP[size];
  const ringBorder =
    tone === 'white' ? 'border-white/35' : 'border-[#FF8A00]/35';
  const coreBg =
    tone === 'white'
      ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.65)]'
      : 'bg-[#FF8A00] shadow-[0_0_10px_rgba(255,138,0,0.75)]';
  const satBg =
    tone === 'white' ? 'bg-white' : 'bg-[#F4B740] shadow-[0_0_8px_rgba(244,183,64,0.85)]';

  return (
    <span
      className={`inline-flex items-center gap-2.5 ${className}`}
      role="status"
      aria-live="polite"
    >
      <span
        className={`relative inline-flex items-center justify-center shrink-0 ${dims.box}`}
        aria-hidden="true"
      >
        <span className={`rounded-full ${dims.core} ${coreBg}`} />
        <span
          className={`absolute inset-0 rounded-full border ${ringBorder} animate-[orbitRotate_1.35s_linear_infinite]`}
        >
          <span
            className={`absolute -top-0.5 left-1/2 -translate-x-1/2 rounded-full ${dims.dot} ${satBg}`}
          />
        </span>
      </span>
      {label && (
        <span className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
          {label}
        </span>
      )}
    </span>
  );
};
