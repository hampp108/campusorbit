import React, { useEffect, useState } from 'react';

interface StudentAvatarProps {
  name: string;
  avatarUrl?: string;
  sizeClass?: string;
  textSizeClass?: string;
  roundedClass?: string;
  className?: string;
}

export function getInitials(name: string): string {
  const parts = (name || 'ST').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  name,
  avatarUrl,
  sizeClass = 'w-10 h-10',
  textSizeClass = 'text-xs',
  roundedClass = 'rounded-full',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const initials = getInitials(name);

  if (!avatarUrl || failed) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} ${roundedClass} flex items-center justify-center bg-gradient-to-br from-[#FF8A00] to-[#C25E00] text-white font-semibold tracking-wide select-none shrink-0 ${textSizeClass} ${className}`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={name}
      onError={() => setFailed(true)}
      className={`${sizeClass} ${roundedClass} object-cover shrink-0 ${className}`}
    />
  );
};
