'use client';

import React, { useEffect, useState } from 'react';
import { sanitizeAvatarUrl } from '../utils/datasetAdapter';

interface StudentAvatarProps {
  src?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'full' | 'xl' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StudentAvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-10 h-10 text-xs',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

const ROUNDED_CLASSES: Record<NonNullable<StudentAvatarProps['rounded']>, string> = {
  full: 'rounded-full',
  xl: 'rounded-xl',
  lg: 'rounded-lg',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  src,
  name = 'Riya Sharma',
  size = 'md',
  rounded = 'full',
  className = '',
}) => {
  const resolvedSrc = sanitizeAvatarUrl(src);
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(name);

  useEffect(() => {
    setImgError(false);
  }, [resolvedSrc]);

  if (imgError) {
    return (
      <div
        role="img"
        aria-label={`${name} avatar initials ${initials}`}
        className={`${ROUNDED_CLASSES[rounded]} bg-[#15181D] border border-[#FF8A00]/60 text-[#F4B740] font-display font-semibold flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      className={`relative ${ROUNDED_CLASSES[rounded]} overflow-hidden border border-[#FF8A00]/55 bg-[#15181D] shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={resolvedSrc}
        alt={`${name} — Computer Science student profile portrait`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
};
