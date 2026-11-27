'use client';

import React, { useState } from 'react';
import { Orbit } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#111111] via-[#1C1612] to-[#2A180D] text-white/80 p-4 ${className}`}
      >
        <Orbit className="w-8 h-8 text-[#F47732] mb-2" aria-hidden="true" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-white/75 text-center max-w-[20ch]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
